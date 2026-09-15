//hrRoutes.js

// HR dashboard
// notifications
// parents
// employees
// services
// provider assignments
// referrals
// schedules
// organisation/facilities
// HR-side payments


const { getConnection, oracledb } = require("../db");
const {
    cleanText, isValidAuraEmail, isValidAuraPhone, isValidAuraNid, isValidAuraGender,
    validDateText, sendWriteError, nextSequenceValue, normalizeMedicalAssessment
} = require("../utils/common");
const {
    getHrContext, hrLevel, isHighHr, canOperateHr, canWriteReferrals, denyHr,
    getOrgEmployeeRole, hasAnotherActiveHighHr
} = require("../utils/hrHelpers");

function registerRoutes(app) {
app.get("/api/hr/:employeeId/dashboard", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) {
        return res.status(400).json({ error: "Invalid employee id." });
    }

    let connection;
    let workloadCursor;

    try {
        connection = await getConnection();

        const profileResult = await connection.execute(
            `SELECT
                u.USER_ID,
                u.NAME,
                u.EMAIL,
                u.PHONE,
                e.ORG_ID,
                o.NAME AS ORGANISATION_NAME,
                o.OFFICIAL_EMAIL,
                o.CONTACT,
                o.OPERATING_HOUR,
                h.DEPARTMENT,
                h.PERMISSION_LEVEL,
                h.STATUS
             FROM APP_USER u
             JOIN EMPLOYEE e ON e.EMPLOYEE_ID = u.USER_ID
             JOIN HR_ADMIN h ON h.HR_ID = e.EMPLOYEE_ID
             LEFT JOIN ORGANISATION o ON o.ORG_ID = e.ORG_ID
             WHERE u.USER_ID = :employeeId`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!profileResult.rows.length) {
            return res.status(404).json({ error: "HR employee not found." });
        }

        const profile = profileResult.rows[0];
        const orgId = profile.ORG_ID;

        const statsResult = await connection.execute(
            `SELECT
                (SELECT COUNT(*) FROM EMPLOYEE e WHERE e.ORG_ID = :orgId) AS EMPLOYEES,
                (SELECT COUNT(*)
                   FROM SERVICE_PROVIDER sp
                   JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sp.PROVIDER_ID
                  WHERE e.ORG_ID = :orgId) AS PROVIDERS,
                (SELECT COUNT(*) FROM ORGANISATION_SERVICE os WHERE os.ORG_ID = :orgId) AS SERVICES,
                (SELECT COUNT(*) FROM REFERRAL r
                  WHERE r.FROM_ORG_ID = :orgId
                    AND UPPER(r.STATUS) = 'PENDING') AS PENDING_REFERRALS,
                (SELECT COUNT(*)
                   FROM CHILD_SERVICE_RECORD csr
                   JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
                  WHERE os.ORG_ID = :orgId
                    AND UPPER(NVL(csr.STATUS, 'Pending')) = 'PENDING'
                    AND NOT EXISTS (
                        SELECT 1
                          FROM SERVICE_ASSIGNMENT sa
                         WHERE sa.RECORD_ID = csr.RECORD_ID
                           AND UPPER(NVL(sa.STATUS, 'Pending')) IN ('PENDING', 'ACTIVE')
                    )) AS PENDING_SERVICE_REQUESTS,
                (SELECT COUNT(*)
                   FROM SERVICE_ASSIGNMENT sa
                   JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
                   JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
                  WHERE os.ORG_ID = :orgId
                    AND UPPER(NVL(sa.STATUS, 'Pending')) = 'PENDING') AS PENDING_PROVIDER_RESPONSES,
                (SELECT COUNT(*)
                   FROM CHILD_SERVICE_RECORD csr
                   JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
                  WHERE os.ORG_ID = :orgId
                    AND UPPER(NVL(csr.STATUS, 'Pending')) = 'PENDING'
                    AND EXISTS (
                        SELECT 1
                          FROM SERVICE_ASSIGNMENT sa
                         WHERE sa.RECORD_ID = csr.RECORD_ID
                           AND UPPER(NVL(sa.STATUS, 'Pending')) = 'DECLINED'
                           AND sa.ASSIGNMENT_ID = (
                               SELECT MAX(sa2.ASSIGNMENT_ID)
                                 FROM SERVICE_ASSIGNMENT sa2
                                WHERE sa2.RECORD_ID = csr.RECORD_ID
                           )
                    )) AS DECLINED_NEEDS_REASSIGNMENT
             FROM DUAL`,
            { orgId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const recentStaffResult = await connection.execute(
            `SELECT * FROM (
                SELECT
                    u.USER_ID,
                    u.NAME,
                    u.EMAIL,
                    e.STATUS,
                    CASE
                        WHEN h.HR_ID IS NOT NULL THEN 'HR Admin'
                        WHEN sp.PROVIDER_ID IS NOT NULL THEN NVL(sp.SPECIALIZATION, 'Service Provider')
                        ELSE 'Employee'
                    END AS ROLE_LABEL
                FROM EMPLOYEE e
                JOIN APP_USER u ON u.USER_ID = e.EMPLOYEE_ID
                LEFT JOIN HR_ADMIN h ON h.HR_ID = e.EMPLOYEE_ID
                LEFT JOIN SERVICE_PROVIDER sp ON sp.PROVIDER_ID = e.EMPLOYEE_ID
                WHERE e.ORG_ID = :orgId
                ORDER BY u.USER_ID DESC
             )
             WHERE ROWNUM <= 6`,
            { orgId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const referralsResult = await connection.execute(
            `SELECT * FROM (
                SELECT
                    r.REFERRAL_ID,
                    c.NAME AS CHILD_NAME,
                    r.REASON,
                    r.STATUS,
                    r.REFERRAL_DATE,
                    target_org.NAME AS TO_ORGANISATION
                FROM REFERRAL r
                LEFT JOIN CHILD_PROFILE c ON c.CHILD_ID = r.CHILD_ID
                LEFT JOIN ORGANISATION target_org ON target_org.ORG_ID = r.TO_ORG_ID
                WHERE r.FROM_ORG_ID = :orgId
                ORDER BY r.REFERRAL_DATE DESC
             )
             WHERE ROWNUM <= 5`,
            { orgId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const capacityAlertsResult = await connection.execute(
            `SELECT * FROM (
                SELECT ORG_SER_ID, SERVICE_NAME, CAPACITY, OPEN_ENROLLMENTS, AVAILABLE_SLOTS
                  FROM VW_SERVICE_CAPACITY_ALERT
                 WHERE ORG_ID = :orgId
                 ORDER BY AVAILABLE_SLOTS, SERVICE_NAME
             ) WHERE ROWNUM <= 6`,
            { orgId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const paymentSummaryResult = await connection.execute(
            `SELECT * FROM (
                SELECT TO_CHAR(PAYMENT_MONTH, 'YYYY-MM') AS PAYMENT_MONTH,
                       TRANSACTION_COUNT, PAID_AMOUNT, REFUNDED_AMOUNT, AVERAGE_PAID_AMOUNT
                  FROM VW_MONTHLY_PAYMENT_SUMMARY
                 WHERE ORG_ID = :orgId
                 ORDER BY PAYMENT_MONTH DESC
             ) WHERE ROWNUM <= 6`,
            { orgId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const attendanceReportResult = await connection.execute(
            `SELECT * FROM (
                SELECT ORG_SER_ID, SERVICE_NAME, ENROLLED_RECORDS,
                       TOTAL_SESSIONS, PRESENT_COUNT, LATE_COUNT,
                       ABSENT_COUNT, EXCUSED_COUNT, ATTENDANCE_RATE
                  FROM VW_SERVICE_ATTENDANCE_REPORT
                 WHERE ORG_ID = :orgId
                 ORDER BY ATTENDANCE_RATE ASC, SERVICE_NAME
             ) WHERE ROWNUM <= 10`,
            { orgId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
//cursor
        const workloadResult = await connection.execute(
            `BEGIN
                 PR_GET_PROVIDER_WORKLOAD(:orgId, :minimumAssignments, :records);
             END;`,
            {
                orgId,
                minimumAssignments: 0,
                records: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR }
            },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        workloadCursor = workloadResult.outBinds.records;
        const providerWorkload = await workloadCursor.getRows(100);
        await workloadCursor.close();
        workloadCursor = null;

        res.json({
            profile,
            stats: statsResult.rows[0],
            recentStaff: recentStaffResult.rows,
            referrals: referralsResult.rows,
            capacityAlerts: capacityAlertsResult.rows,
            paymentSummary: paymentSummaryResult.rows,
            attendanceReport: attendanceReportResult.rows,
            providerWorkload
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load HR dashboard." });
    } finally {
        if (workloadCursor) await workloadCursor.close().catch(() => {});
        if (connection) await connection.close();
    }
});

app.get("/api/hr/:hrId/notifications", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });

        const result = await connection.execute(
            `SELECT csr.RECORD_ID, c.CHILD_ID, c.NAME AS CHILD_NAME,
                    p.USER_ID AS PARENT_ID, pu.NAME AS PARENT_NAME,
                    os.ORG_SER_ID, os.SERVICE_NAME, os.FEE,
                    (SELECT MAX(sa.ASSIGNMENT_ID)
                       FROM SERVICE_ASSIGNMENT sa
                      WHERE sa.RECORD_ID = csr.RECORD_ID) AS LAST_ASSIGNMENT_ID,
                    (SELECT MAX(sa.STATUS) KEEP (DENSE_RANK LAST ORDER BY sa.ASSIGNMENT_ID)
                       FROM SERVICE_ASSIGNMENT sa
                      WHERE sa.RECORD_ID = csr.RECORD_ID) AS LAST_ASSIGNMENT_STATUS
               FROM CHILD_SERVICE_RECORD csr
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN PARENT p ON p.USER_ID = c.PARENT_ID
               JOIN APP_USER pu ON pu.USER_ID = p.USER_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
              WHERE os.ORG_ID = :orgId
                AND UPPER(NVL(csr.STATUS, 'Pending')) = 'PENDING'
                AND NOT EXISTS (
                    SELECT 1
                      FROM SERVICE_ASSIGNMENT sa
                     WHERE sa.RECORD_ID = csr.RECORD_ID
                       AND UPPER(NVL(sa.STATUS, 'Pending')) IN ('PENDING', 'ACTIVE')
                )
              ORDER BY csr.RECORD_ID DESC`,
            { orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const paymentResult = await connection.execute(
            `SELECT pmt.PAYMENT_ID, pmt.AMOUNT, pmt.STATUS AS PAYMENT_STATUS, py.RECORD_ID,
                    c.CHILD_ID, c.NAME AS CHILD_NAME,
                    p.USER_ID AS PARENT_ID, pu.NAME AS PARENT_NAME,
                    os.ORG_SER_ID, os.SERVICE_NAME
               FROM PAYMENT pmt
               JOIN PAYS py ON py.PAYMENT_ID = pmt.PAYMENT_ID
               JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = py.RECORD_ID
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN PARENT p ON p.USER_ID = py.PARENT_ID
               JOIN APP_USER pu ON pu.USER_ID = p.USER_ID
              JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = pmt.ORG_SER_ID
              WHERE os.ORG_ID = :orgId
                AND UPPER(NVL(pmt.STATUS, 'Pending')) IN ('VERIFICATION PENDING', 'REFUND REQUESTED')
              ORDER BY pmt.PAYMENT_ID DESC`,
            { orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const serviceNotifications = result.rows.map((row) => ({
            id: `service-${row.RECORD_ID}`,
            type: String(row.LAST_ASSIGNMENT_STATUS || "").toUpperCase() === "DECLINED" ? "REASSIGNMENT" : "SERVICE_REQUEST",
            recordId: Number(row.RECORD_ID),
            childId: Number(row.CHILD_ID),
            childName: row.CHILD_NAME,
            parentId: Number(row.PARENT_ID),
            parentName: row.PARENT_NAME,
            serviceId: Number(row.ORG_SER_ID),
            serviceName: row.SERVICE_NAME,
            fee: row.FEE == null ? null : Number(row.FEE),
            title: String(row.LAST_ASSIGNMENT_STATUS || "").toUpperCase() === "DECLINED" ? "Provider declined assignment" : "New service request",
            message: String(row.LAST_ASSIGNMENT_STATUS || "").toUpperCase() === "DECLINED"
                ? `${row.CHILD_NAME} still needs a provider for ${row.SERVICE_NAME}.`
                : `${row.PARENT_NAME} requested ${row.SERVICE_NAME} for ${row.CHILD_NAME}.`
        }));

        const paymentNotifications = canOperateHr(ctx) ? paymentResult.rows.map((row) => {
            const refundRequested = String(row.PAYMENT_STATUS || "").toUpperCase() === "REFUND REQUESTED";
            return {
                id: refundRequested
                    ? `payment-${row.PAYMENT_ID}-refund`
                    : `payment-${row.PAYMENT_ID}-verification`,
                type: refundRequested ? "PAYMENT_REFUND" : "PAYMENT_VERIFICATION",
                paymentId: Number(row.PAYMENT_ID),
                recordId: Number(row.RECORD_ID),
                childId: Number(row.CHILD_ID),
                childName: row.CHILD_NAME,
                parentId: Number(row.PARENT_ID),
                parentName: row.PARENT_NAME,
                serviceId: Number(row.ORG_SER_ID),
                serviceName: row.SERVICE_NAME,
                amount: row.AMOUNT == null ? 0 : Number(row.AMOUNT),
                title: refundRequested ? "Refund review required" : "Payment verification required",
                message: refundRequested
                    ? `${row.PARENT_NAME} requested a ৳${Number(row.AMOUNT || 0).toLocaleString("en-BD")} refund for ${row.CHILD_NAME}'s ${row.SERVICE_NAME}. Confirm the refund or reject the request.`
                    : `${row.PARENT_NAME} submitted the ৳${Number(row.AMOUNT || 0).toLocaleString("en-BD")} payment for ${row.CHILD_NAME}'s ${row.SERVICE_NAME}. Record the method and confirm it as Paid.`
            };
        }) : [];

        const notifications = [...paymentNotifications, ...serviceNotifications];

        res.json({ count: notifications.length, notifications });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load HR notifications." });
    } finally {
        if (connection) await connection.close();
    }
});

app.get("/api/hr/:hrId/parents", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });

        // WITH-clause CTE used by GET /api/hr/:hrId/parents.
        // It first identifies only the parents connected to the logged-in HR's organisation.
        const result = await connection.execute(
            `WITH ORG_PARENTS AS (
                SELECT DISTINCT c.PARENT_ID
                  FROM CHILD_PROFILE c
                  JOIN CHILD_SERVICE_RECORD csr ON csr.CHILD_ID = c.CHILD_ID
                  JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
                 WHERE os.ORG_ID = :orgId
             )
             SELECT u.USER_ID, u.NAME, u.EMAIL, u.PHONE,
                    p.NID, p.GENDER, p.RELATIONSHIP_TO_CHILD, p.OCCUPATION,
                    NVL(p.STATUS, 'Active') AS PARENT_STATUS,
                    l.DISTRICT, l.AREA,
                    (SELECT COUNT(DISTINCT c.CHILD_ID)
                       FROM CHILD_PROFILE c
                       JOIN CHILD_SERVICE_RECORD csr ON csr.CHILD_ID = c.CHILD_ID
                       JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
                      WHERE c.PARENT_ID = p.USER_ID
                        AND os.ORG_ID = :orgId) AS CHILD_COUNT,
                    (SELECT COUNT(*)
                       FROM CHILD_SERVICE_RECORD csr
                       JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
                       JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
                      WHERE c.PARENT_ID = p.USER_ID
                        AND os.ORG_ID = :orgId) AS ENROLLMENT_COUNT,
                    (SELECT COUNT(*)
                       FROM PAYS py
                       JOIN PAYMENT pay ON pay.PAYMENT_ID = py.PAYMENT_ID
                       JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = pay.ORG_SER_ID
                      WHERE py.PARENT_ID = p.USER_ID
                        AND os.ORG_ID = :orgId) AS PAYMENT_COUNT,
                    (SELECT COUNT(*)
                       FROM REFERRAL r
                       JOIN CHILD_PROFILE c ON c.CHILD_ID = r.CHILD_ID
                      WHERE c.PARENT_ID = p.USER_ID
                        AND (r.FROM_ORG_ID = :orgId OR r.TO_ORG_ID = :orgId)) AS REFERRAL_COUNT
               FROM ORG_PARENTS op
               JOIN PARENT p ON p.USER_ID = op.PARENT_ID
               JOIN APP_USER u ON u.USER_ID = p.USER_ID
               LEFT JOIN LOCATION l ON l.LOCATION_ID = p.LOCATION_ID
              ORDER BY u.NAME, u.USER_ID`,
            { orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({
            parents: result.rows,
            canDelete: String(ctx.PERMISSION_LEVEL || '').toUpperCase() === 'HIGH'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load parent accounts." });
    } finally {
        if (connection) await connection.close();
    }
});

app.get("/api/hr/:hrId/parents/:parentId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const parentId = Number(req.params.parentId);
    if (!Number.isFinite(hrId) || !Number.isFinite(parentId)) {
        return res.status(400).json({ error: "Invalid HR or parent id." });
    }

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });

        const parentResult = await connection.execute(
            `SELECT u.USER_ID, u.NAME, u.EMAIL, u.PHONE,
                    p.NID, p.GENDER, p.RELATIONSHIP_TO_CHILD, p.OCCUPATION,
                    NVL(p.STATUS, 'Active') AS PARENT_STATUS,
                    p.LOCATION_ID, l.DISTRICT, l.AREA
               FROM PARENT p
               JOIN APP_USER u ON u.USER_ID = p.USER_ID
               LEFT JOIN LOCATION l ON l.LOCATION_ID = p.LOCATION_ID
              WHERE p.USER_ID = :parentId
                AND EXISTS (
                    SELECT 1
                      FROM CHILD_PROFILE c
                      JOIN CHILD_SERVICE_RECORD csr ON csr.CHILD_ID = c.CHILD_ID
                      JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
                     WHERE c.PARENT_ID = p.USER_ID
                       AND os.ORG_ID = :orgId
                )`,
            { parentId, orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!parentResult.rows.length) return res.status(404).json({ error: "Parent account not found." });

        const emergencyContactsResult = await connection.execute(
            `SELECT EMERGENCY_CONTACT
               FROM PARENT_EMERGENCY_CONTACT
              WHERE PARENT_ID = :parentId
              ORDER BY EMERGENCY_CONTACT`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const childrenResult = await connection.execute(
            `SELECT c.CHILD_ID, c.NAME, c.GENDER,
                    c.MEDICAL_INFO.BLOOD_GROUP AS BLOOD_GROUP,
                    TO_CHAR(c.DATE_OF_BIRTH, 'YYYY-MM-DD') AS DATE_OF_BIRTH,
                    c.MEDICAL_INFO.DIAGNOSIS_TYPE AS DIAGNOSIS_TYPE,
                    c.COMMUNICATION_LEVEL, c.SEVERITY_LEVEL,
                    c.MEDICAL_INFO.MEDICAL_HISTORY AS MEDICAL_HISTORY,
                    c.SPECIAL_NEED, c.STATUS,
                    TO_CHAR(c.REGISTRATION_DATE, 'YYYY-MM-DD') AS REGISTRATION_DATE
               FROM CHILD_PROFILE c
              WHERE c.PARENT_ID = :parentId
                AND EXISTS (
                    SELECT 1
                      FROM CHILD_SERVICE_RECORD csr
                      JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
                     WHERE csr.CHILD_ID = c.CHILD_ID
                       AND os.ORG_ID = :orgId
                )
              ORDER BY c.REGISTRATION_DATE, c.CHILD_ID`,
            { parentId, orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const enrollmentsResult = await connection.execute(
            `SELECT csr.RECORD_ID, csr.CHILD_ID, c.NAME AS CHILD_NAME,
                    os.ORG_SER_ID, os.SERVICE_NAME, os.FEE, o.ORG_ID, o.NAME AS ORGANISATION_NAME,
                    csr.STATUS, csr.PROGRESS_LEVEL,
                    TO_CHAR(csr.LAST_SESSION, 'YYYY-MM-DD') AS LAST_SESSION
               FROM CHILD_SERVICE_RECORD csr
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
               JOIN ORGANISATION o ON o.ORG_ID = os.ORG_ID
              WHERE c.PARENT_ID = :parentId
                AND os.ORG_ID = :orgId
              ORDER BY o.NAME, os.SERVICE_NAME, csr.RECORD_ID`,
            { parentId, orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const paymentsResult = await connection.execute(
            `SELECT v.PAYMENT_ID, v.RECORD_ID, v.AMOUNT,
                    TO_CHAR(v.PAYMENT_DATE, 'YYYY-MM-DD') AS PAYMENT_DATE,
                    TO_CHAR(v.REFUND_DATE, 'YYYY-MM-DD') AS REFUND_DATE,
                    v.METHOD, v.STATUS, v.SERVICE_NAME, v.ORG_ID,
                    o.NAME AS ORGANISATION_NAME
               FROM VW_PAYMENT_DETAILS v
               JOIN ORGANISATION o ON o.ORG_ID = v.ORG_ID
              WHERE v.PARENT_ID = :parentId
                AND v.ORG_ID = :orgId
              ORDER BY v.PAYMENT_DATE DESC NULLS LAST, v.PAYMENT_ID DESC`,
            { parentId, orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const referralsResult = await connection.execute(
            `SELECT r.REFERRAL_ID, r.CHILD_ID, c.NAME AS CHILD_NAME,
                    r.FROM_ORG_ID, fo.NAME AS FROM_ORGANISATION,
                    r.TO_ORG_ID, too.NAME AS TO_ORGANISATION,
                    TO_CHAR(r.REFERRAL_DATE, 'YYYY-MM-DD') AS REFERRAL_DATE,
                    r.REASON, r.STATUS
               FROM REFERRAL r
               JOIN CHILD_PROFILE c ON c.CHILD_ID = r.CHILD_ID
               LEFT JOIN ORGANISATION fo ON fo.ORG_ID = r.FROM_ORG_ID
               LEFT JOIN ORGANISATION too ON too.ORG_ID = r.TO_ORG_ID
              WHERE c.PARENT_ID = :parentId
                AND (r.FROM_ORG_ID = :orgId OR r.TO_ORG_ID = :orgId)
              ORDER BY r.REFERRAL_DATE DESC, r.REFERRAL_ID DESC`,
            { parentId, orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({
            parent: parentResult.rows[0],
            emergencyContacts: emergencyContactsResult.rows.map((row) => row.EMERGENCY_CONTACT),
            children: childrenResult.rows,
            enrollments: enrollmentsResult.rows,
            payments: paymentsResult.rows,
            referrals: referralsResult.rows,
            organisationId: Number(ctx.ORG_ID),
            canManagePayments: canOperateHr(ctx),
            canManageChildren: canOperateHr(ctx),
            canDelete: String(ctx.PERMISSION_LEVEL || '').toUpperCase() === 'HIGH'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load parent details." });
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/hr/:hrId/parents/:parentId/status", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const parentId = Number(req.params.parentId);
    const status = cleanText(req.body?.status, 20);
    if (!Number.isFinite(hrId) || !Number.isFinite(parentId)) {
        return res.status(400).json({ error: "Invalid HR or parent id." });
    }
    if (!['ACTIVE', 'INACTIVE'].includes(status.toUpperCase())) {
        return res.status(400).json({ error: "Parent status must be Active or Inactive." });
    }

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators have read-only parent access.");

        const normalized = status.toUpperCase() === 'ACTIVE' ? 'Active' : 'Inactive';
        const result = await connection.execute(
            `UPDATE PARENT
                SET STATUS = :status
              WHERE USER_ID = :parentId`,
            { status: normalized, parentId }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Parent account not found." });

        await connection.commit();
        res.json({ message: `Parent account ${normalized === 'Active' ? 'reactivated' : 'deactivated'} successfully.`, status: normalized });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update parent account status.");
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/hr/:hrId/parents/:parentId/children/:childId/status", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const parentId = Number(req.params.parentId);
    const childId = Number(req.params.childId);
    const requested = cleanText(req.body?.status, 20).toUpperCase();
    if (![hrId, parentId, childId].every(Number.isFinite)) {
        return res.status(400).json({ error: "Invalid HR, parent or child id." });
    }
    if (!["ACTIVE", "INACTIVE"].includes(requested)) {
        return res.status(400).json({ error: "Child status must be Active or Inactive." });
    }

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators cannot change child status.");

        const normalized = requested === "ACTIVE" ? "Active" : "Inactive";
        const result = await connection.execute(
            `UPDATE CHILD_PROFILE
                SET STATUS = :status
              WHERE CHILD_ID = :childId
                AND PARENT_ID = :parentId`,
            { status: normalized, childId, parentId }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Child profile not found for this parent." });

        await connection.commit();
        res.json({ message: `Child profile ${normalized === "Active" ? "reactivated" : "deactivated"} successfully.`, status: normalized });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update child status.");
    } finally {
        if (connection) await connection.close();
    }
});

app.post("/api/hr/:hrId/parents/:parentId/payments", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const parentId = Number(req.params.parentId);
    const recordId = Number(req.body?.recordId);
    const amount = Number(req.body?.amount);

    if (![hrId, parentId, recordId].every(Number.isFinite)) {
        return res.status(400).json({ error: "Valid HR, parent and service record ids are required." });
    }
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: "Payment amount must be greater than 0." });

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators cannot create payment charges.");

        const recordResult = await connection.execute(
            `SELECT csr.RECORD_ID, csr.ORG_SER_ID, csr.STATUS
               FROM CHILD_SERVICE_RECORD csr
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
              WHERE csr.RECORD_ID = :recordId
                AND c.PARENT_ID = :parentId
                AND os.ORG_ID = :orgId`,
            { recordId, parentId, orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!recordResult.rows.length) {
            return res.status(404).json({ error: "This service record is not part of your organisation or parent account." });
        }
        if (!["PENDING", "ACTIVE"].includes(String(recordResult.rows[0].STATUS || "Pending").toUpperCase())) {
            return res.status(409).json({ error: "A payment charge cannot be created for a cancelled, inactive or completed service." });
        }

        const existingCharge = await connection.execute(
            `SELECT COUNT(*) AS C
               FROM PAYS py
               JOIN PAYMENT p ON p.PAYMENT_ID = py.PAYMENT_ID
              WHERE py.RECORD_ID = :recordId
                AND UPPER(NVL(p.STATUS, 'PENDING')) IN
                    ('PENDING', 'VERIFICATION PENDING', 'PAID', 'REFUND REQUESTED')`,
            { recordId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (Number(existingCharge.rows[0].C || 0) > 0) {
            return res.status(409).json({ error: "This service record already has a current payment charge. Review that charge instead." });
        }

        const orgServiceId = Number(recordResult.rows[0].ORG_SER_ID);
        const paymentId = await nextSequenceValue(connection, "SEQ_PAYMENT_ID");

        await connection.execute(
            `INSERT INTO PAYMENT (PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
             VALUES (:paymentId, :orgServiceId, :amount, NULL, NULL, 'Pending')`,
            { paymentId, orgServiceId, amount }
        );
        await connection.execute(
            `INSERT INTO PAYS (PAYMENT_ID, PARENT_ID, RECORD_ID)
             VALUES (:paymentId, :parentId, :recordId)`,
            { paymentId, parentId, recordId }
        );

        await connection.commit();
        res.status(201).json({ message: "Pending payment charge created successfully.", paymentId, status: "Pending" });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to create payment charge.");
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/hr/:hrId/payments/:paymentId/refund", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const paymentId = Number(req.params.paymentId);
    const decision = (cleanText(req.body?.decision, 20) || "").toUpperCase();

    if (![hrId, paymentId].every(Number.isFinite)) {
        return res.status(400).json({ error: "Invalid HR or payment id." });
    }
    if (!['APPROVE', 'REJECT'].includes(decision)) {
        return res.status(400).json({ error: "Refund decision must be Approve or Reject." });
    }

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators cannot decide refund requests.");

        await connection.execute(
            `BEGIN
                 PR_RESOLVE_REFUND(:paymentId, :orgId, :decision);
             END;`,
            { paymentId, orgId: ctx.ORG_ID, decision }
        );

        await connection.commit();
        const nextStatus = decision === 'APPROVE' ? 'Refunded' : 'Paid';
        res.json({
            message: decision === 'APPROVE'
                ? "Refund confirmed successfully. The payment is now recorded as Refunded."
                : "Refund request rejected. The original payment remains recorded as Paid.",
            paymentId,
            status: nextStatus
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to process the refund request.");
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/hr/:hrId/payments/:paymentId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const paymentId = Number(req.params.paymentId);
    const amount = Number(req.body?.amount);
    const statusText = cleanText(req.body?.status, 30) || "Pending";
    const method = cleanText(req.body?.method, 30) || null;

    const paymentStatuses = {
        PENDING: "Pending",
        PAID: "Paid"
    };

    if (![hrId, paymentId].every(Number.isFinite)) return res.status(400).json({ error: "Invalid HR or payment id." });
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: "Payment amount must be greater than 0." });
    if (!paymentStatuses[statusText.toUpperCase()]) {
        return res.status(400).json({ error: "Use this endpoint only to edit a Pending charge or verify a submitted payment as Paid. Refunds use the dedicated refund action." });
    }
    const normalizedStatus = paymentStatuses[statusText.toUpperCase()];
    if (normalizedStatus === "Paid" && !method) {
        return res.status(400).json({ error: "Payment method is required when marking a payment as Paid." });
    }

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators cannot edit payment records.");

        const owned = await connection.execute(
            `SELECT p.PAYMENT_ID, p.STATUS, p.AMOUNT
               FROM PAYMENT p
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = p.ORG_SER_ID
              WHERE p.PAYMENT_ID = :paymentId
                AND os.ORG_ID = :orgId`,
            { paymentId, orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!owned.rows.length) return res.status(404).json({ error: "Payment record not found in your organisation." });
        const previousStatus = String(owned.rows[0].STATUS || "Pending").toUpperCase();

        if (previousStatus === "PENDING" && normalizedStatus === "Pending") {
            await connection.execute(
                `UPDATE PAYMENT
                    SET AMOUNT = :amount
                  WHERE PAYMENT_ID = :paymentId`,
                { amount, paymentId }
            );
        } else if (previousStatus === "VERIFICATION PENDING" && normalizedStatus === "Paid") {
            const storedAmount = Number(owned.rows[0].AMOUNT);
            await connection.execute(
                `BEGIN
                     PR_CONFIRM_PAYMENT(:paymentId, :orgId, :amount, :method);
                 END;`,
                {
                    paymentId,
                    orgId: ctx.ORG_ID,
                    amount: storedAmount,
                    method
                }
            );
        } else {
            return res.status(409).json({
                error: previousStatus === "VERIFICATION PENDING"
                    ? "A submitted payment can only be confirmed as Paid."
                    : "This payment is closed or requires the dedicated refund workflow."
            });
        }
        await connection.commit();
        res.json({
            message: normalizedStatus === "Paid"
                ? "Payment verified successfully. Today's date was recorded automatically and the enrolled service is now active."
                : "Pending charge amount updated successfully."
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update payment.");
    } finally {
        if (connection) await connection.close();
    }
});

app.delete("/api/hr/:hrId/parents/:parentId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const parentId = Number(req.params.parentId);
    if (!Number.isFinite(hrId) || !Number.isFinite(parentId)) {
        return res.status(400).json({ error: "Invalid HR or parent id." });
    }

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (String(ctx.PERMISSION_LEVEL || '').toUpperCase() !== 'HIGH') {
            return res.status(403).json({ error: "Only a High-permission HR administrator can permanently delete a parent account." });
        }

        const parentResult = await connection.execute(
            `SELECT u.USER_ID, u.NAME
               FROM PARENT p
               JOIN APP_USER u ON u.USER_ID = p.USER_ID
              WHERE p.USER_ID = :parentId`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!parentResult.rows.length) return res.status(404).json({ error: "Parent account not found." });

        // Keep the affected payment ids so orphan PAYMENT rows can be cleaned after PAYS is removed.
        const paymentResult = await connection.execute(
            `SELECT DISTINCT py.PAYMENT_ID
               FROM PAYS py
              WHERE py.PARENT_ID = :parentId
                 OR py.RECORD_ID IN (
                    SELECT csr.RECORD_ID
                      FROM CHILD_SERVICE_RECORD csr
                      JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
                     WHERE c.PARENT_ID = :parentId
                 )`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        const paymentIds = paymentResult.rows.map((row) => Number(row.PAYMENT_ID)).filter(Number.isFinite);

        const deleteCounts = {};
        let result;

        result = await connection.execute(
            `DELETE FROM REFERRAL
              WHERE CHILD_ID IN (SELECT CHILD_ID FROM CHILD_PROFILE WHERE PARENT_ID = :parentId)`,
            { parentId }
        );
        deleteCounts.referrals = result.rowsAffected || 0;

        result = await connection.execute(
            `DELETE FROM ATTENDANCE
              WHERE RECORD_ID IN (
                    SELECT csr.RECORD_ID
                      FROM CHILD_SERVICE_RECORD csr
                      JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
                     WHERE c.PARENT_ID = :parentId
              )`,
            { parentId }
        );
        deleteCounts.attendance = result.rowsAffected || 0;

        result = await connection.execute(
            `DELETE FROM SERVICE_ASSIGNMENT
              WHERE RECORD_ID IN (
                    SELECT csr.RECORD_ID
                      FROM CHILD_SERVICE_RECORD csr
                      JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
                     WHERE c.PARENT_ID = :parentId
              )`,
            { parentId }
        );
        deleteCounts.assignments = result.rowsAffected || 0;

        result = await connection.execute(
            `DELETE FROM PAYS
              WHERE PARENT_ID = :parentId
                 OR RECORD_ID IN (
                    SELECT csr.RECORD_ID
                      FROM CHILD_SERVICE_RECORD csr
                      JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
                     WHERE c.PARENT_ID = :parentId
                 )`,
            { parentId }
        );
        deleteCounts.paymentLinks = result.rowsAffected || 0;

        result = await connection.execute(
            `DELETE FROM CHILD_SERVICE_RECORD
              WHERE CHILD_ID IN (SELECT CHILD_ID FROM CHILD_PROFILE WHERE PARENT_ID = :parentId)`,
            { parentId }
        );
        deleteCounts.enrollments = result.rowsAffected || 0;

        result = await connection.execute(
            `DELETE FROM CHILD_PROFILE WHERE PARENT_ID = :parentId`,
            { parentId }
        );
        deleteCounts.children = result.rowsAffected || 0;

        result = await connection.execute(
            `DELETE FROM PARENT_EMERGENCY_CONTACT WHERE PARENT_ID = :parentId`,
            { parentId }
        );
        deleteCounts.emergencyContacts = result.rowsAffected || 0;

        result = await connection.execute(
            `DELETE FROM PARENT WHERE USER_ID = :parentId`,
            { parentId }
        );
        deleteCounts.parent = result.rowsAffected || 0;

        result = await connection.execute(
            `DELETE FROM APP_USER WHERE USER_ID = :parentId`,
            { parentId }
        );
        deleteCounts.user = result.rowsAffected || 0;

        let orphanPaymentsDeleted = 0;
        for (const paymentId of paymentIds) {
            const paymentDelete = await connection.execute(
                `DELETE FROM PAYMENT
                  WHERE PAYMENT_ID = :paymentId
                    AND NOT EXISTS (
                        SELECT 1 FROM PAYS py WHERE py.PAYMENT_ID = PAYMENT.PAYMENT_ID
                    )`,
                { paymentId }
            );
            orphanPaymentsDeleted += paymentDelete.rowsAffected || 0;
        }
        deleteCounts.orphanPayments = orphanPaymentsDeleted;

        await connection.commit();
        res.json({
            message: `Parent account for ${parentResult.rows[0].NAME} was permanently deleted.`,
            deleted: deleteCounts
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to permanently delete parent account.");
    } finally {
        if (connection) await connection.close();
    }
});

// HR: employee directory and employee creation/update.
// Permission model:
//   High   -> full employee/HR administration + permanent delete
//   Medium -> service-provider create/edit + deactivate/reactivate
//   Low    -> read-only
app.get("/api/hr/:hrId/employees", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });

        const result = await connection.execute(
            `SELECT u.USER_ID, u.NAME, u.EMAIL, u.PHONE,
                    e.GENDER, e.STATUS AS EMPLOYEE_STATUS, e.NID,
                    CASE WHEN h.HR_ID IS NOT NULL THEN 'HR_ADMIN'
                         WHEN sp.PROVIDER_ID IS NOT NULL THEN 'SERVICE_PROVIDER'
                         ELSE 'EMPLOYEE' END AS ROLE,
                    h.DEPARTMENT, h.REFERRAL_AUTHORITY, h.PERMISSION_LEVEL, h.STATUS AS HR_STATUS,
                    h.SUPERVISOR_ID, supervisor_user.NAME AS SUPERVISOR_NAME,
                    sp.SPECIALIZATION
               FROM EMPLOYEE e
               JOIN APP_USER u ON u.USER_ID = e.EMPLOYEE_ID
               LEFT JOIN HR_ADMIN h ON h.HR_ID = e.EMPLOYEE_ID
               LEFT JOIN APP_USER supervisor_user ON supervisor_user.USER_ID = h.SUPERVISOR_ID
               LEFT JOIN SERVICE_PROVIDER sp ON sp.PROVIDER_ID = e.EMPLOYEE_ID
              WHERE e.ORG_ID = :orgId
              ORDER BY u.NAME, u.USER_ID`,
            { orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json({
            employees: result.rows,
            permissions: {
                level: hrLevel(ctx),
                referralAuthority: ctx.REFERRAL_AUTHORITY,
                canManageProviders: canOperateHr(ctx),
                canManageHrAdmins: isHighHr(ctx),
                canDeleteEmployees: isHighHr(ctx)
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load employees." });
    } finally {
        if (connection) await connection.close();
    }
});

app.post("/api/hr/:hrId/employees", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });

    const name = cleanText(req.body?.name, 100);
    const email = cleanText(req.body?.email, 100).toLowerCase();
    const password = cleanText(req.body?.password, 255);
    const phone = cleanText(req.body?.phone, 20) || null;
    const gender = cleanText(req.body?.gender, 20) || null;
    const status = cleanText(req.body?.status, 30) || "Active";
    const nid = cleanText(req.body?.nid, 20);
    const role = cleanText(req.body?.role, 30).toUpperCase();
    const specialization = cleanText(req.body?.specialization, 100) || null;
    const department = cleanText(req.body?.department, 100) || "Administration";
    const referralAuthority = cleanText(req.body?.referralAuthority, 20) || "Restricted";
    const permissionLevel = cleanText(req.body?.permissionLevel, 30) || "Medium";

    if (!name || !email || !password || !nid) return res.status(400).json({ error: "Name, email, password and NID are required." });
    if (!isValidAuraEmail(email)) return res.status(400).json({ error: "Please enter a valid email address." });
    if (password.length < 5) return res.status(400).json({ error: "Password must be at least 5 characters." });
    if (phone && !isValidAuraPhone(phone)) return res.status(400).json({ error: "Phone number must contain exactly 11 digits and start with 01." });
    if (!isValidAuraNid(nid)) return res.status(400).json({ error: "NID must contain exactly 10, 13, or 17 digits." });
    if (gender && !isValidAuraGender(gender)) return res.status(400).json({ error: "Gender must be Male or Female." });
    if (!["HR_ADMIN", "SERVICE_PROVIDER"].includes(role)) return res.status(400).json({ error: "Role must be HR Admin or Service Provider." });
    if (role === "SERVICE_PROVIDER" && !specialization) return res.status(400).json({ error: "Specialization is required for a service provider." });
    if (!["ACTIVE", "INACTIVE"].includes(status.toUpperCase())) return res.status(400).json({ error: "Employee status must be Active or Inactive." });
    if (role === "HR_ADMIN" && !["HIGH", "MEDIUM", "LOW"].includes(permissionLevel.toUpperCase())) return res.status(400).json({ error: "Permission level must be High, Medium or Low." });
    if (role === "HR_ADMIN" && !["AUTHORIZED", "RESTRICTED"].includes(referralAuthority.toUpperCase())) return res.status(400).json({ error: "Referral authority must be Authorized or Restricted." });

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators cannot create employees.");
        if (role === "HR_ADMIN" && !isHighHr(ctx)) return denyHr(res, "Only a High-permission HR administrator can create another HR administrator.");

        const employeeId = await nextSequenceValue(connection, "SEQ_APP_USER_ID");
        const normalizedStatus = status.toUpperCase() === "ACTIVE" ? "Active" : "Inactive";

        await connection.execute(
            `INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
             VALUES (:employeeId, :name, :email, :password, :phone)`,
            { employeeId, name, email, password, phone }
        );
        await connection.execute(
            `INSERT INTO EMPLOYEE (EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
             VALUES (:employeeId, :orgId, :gender, :status, :nid)`,
            { employeeId, orgId: ctx.ORG_ID, gender, status: normalizedStatus, nid }
        );

        if (role === "SERVICE_PROVIDER") {
            await connection.execute(
                `INSERT INTO SERVICE_PROVIDER (PROVIDER_ID, SPECIALIZATION)
                 VALUES (:employeeId, :specialization)`,
                { employeeId, specialization }
            );
        } else {
            const normalizedPermission = permissionLevel[0].toUpperCase() + permissionLevel.slice(1).toLowerCase();
            const normalizedAuthority = referralAuthority.toUpperCase() === "AUTHORIZED" ? "Authorized" : "Restricted";
            await connection.execute(
                `INSERT INTO HR_ADMIN
                    (HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY, PERMISSION_LEVEL, STATUS)
                 VALUES (:employeeId, :supervisorId, :department, :referralAuthority, :permissionLevel, :hrStatus)`,
                {
                    employeeId,
                    supervisorId: hrId,
                    department,
                    referralAuthority: normalizedAuthority,
                    permissionLevel: normalizedPermission,
                    hrStatus: normalizedStatus
                }
            );
        }

        await connection.commit();
        res.status(201).json({ message: `${role === "HR_ADMIN" ? "HR administrator" : "Service provider"} created successfully.`, employeeId });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to create employee.");
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/hr/:hrId/employees/:employeeId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(hrId) || !Number.isFinite(employeeId)) return res.status(400).json({ error: "Invalid employee id." });

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });

        const existing = await getOrgEmployeeRole(connection, ctx.ORG_ID, employeeId);
        if (!existing) return res.status(404).json({ error: "Employee not found in your organisation." });
        const role = existing.ROLE;

        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators cannot edit employees.");
        if (role === "HR_ADMIN" && !isHighHr(ctx)) return denyHr(res, "Only a High-permission HR administrator can edit HR administrator accounts.");

        const name = cleanText(req.body?.name, 100);
        const email = cleanText(req.body?.email, 100).toLowerCase();
        const phone = cleanText(req.body?.phone, 20) || null;
        const gender = cleanText(req.body?.gender, 20) || null;
        const status = cleanText(req.body?.status, 30) || "Active";
        const nid = cleanText(req.body?.nid, 20);
        if (!name || !email || !nid) return res.status(400).json({ error: "Name, email and NID are required." });
        if (!isValidAuraEmail(email)) return res.status(400).json({ error: "Please enter a valid email address." });
        if (phone && !isValidAuraPhone(phone)) return res.status(400).json({ error: "Phone number must contain exactly 11 digits and start with 01." });
        if (!isValidAuraNid(nid)) return res.status(400).json({ error: "NID must contain exactly 10, 13, or 17 digits." });
        if (gender && !isValidAuraGender(gender)) return res.status(400).json({ error: "Gender must be Male or Female." });
        if (!["ACTIVE", "INACTIVE"].includes(status.toUpperCase())) return res.status(400).json({ error: "Employee status must be Active or Inactive." });
        const normalizedStatus = status.toUpperCase() === "ACTIVE" ? "Active" : "Inactive";

        let hrUpdate = null;
        if (role === "SERVICE_PROVIDER") {
            const specialization = cleanText(req.body?.specialization, 100);
            if (!specialization) return res.status(400).json({ error: "Specialization is required." });
            hrUpdate = { specialization };
        } else if (role === "HR_ADMIN") {
            const department = cleanText(req.body?.department, 100) || "Administration";
            const referralAuthority = cleanText(req.body?.referralAuthority, 20) || "Restricted";
            const permissionLevel = cleanText(req.body?.permissionLevel, 30) || "Medium";
            if (!["HIGH", "MEDIUM", "LOW"].includes(permissionLevel.toUpperCase())) return res.status(400).json({ error: "Permission level must be High, Medium or Low." });
            if (!["AUTHORIZED", "RESTRICTED"].includes(referralAuthority.toUpperCase())) return res.status(400).json({ error: "Referral authority must be Authorized or Restricted." });
            const normalizedPermission = permissionLevel[0].toUpperCase() + permissionLevel.slice(1).toLowerCase();
            const normalizedAuthority = referralAuthority.toUpperCase() === "AUTHORIZED" ? "Authorized" : "Restricted";

            const removingHighAccess = String(existing.PERMISSION_LEVEL || "").toUpperCase() === "HIGH" &&
                (normalizedPermission.toUpperCase() !== "HIGH" || normalizedStatus.toUpperCase() !== "ACTIVE");
            if (removingHighAccess && !(await hasAnotherActiveHighHr(connection, ctx.ORG_ID, employeeId))) {
                return res.status(409).json({ error: "This organisation must keep at least one active High-permission HR administrator." });
            }
            hrUpdate = { department, referralAuthority: normalizedAuthority, permissionLevel: normalizedPermission };
        }

        await connection.execute(
            `UPDATE APP_USER SET NAME=:name, EMAIL=:email, PHONE=:phone WHERE USER_ID=:employeeId`,
            { name, email, phone, employeeId }
        );
        await connection.execute(
            `UPDATE EMPLOYEE SET GENDER=:gender, STATUS=:status, NID=:nid WHERE EMPLOYEE_ID=:employeeId`,
            { gender, status: normalizedStatus, nid, employeeId }
        );

        if (role === "SERVICE_PROVIDER") {
            await connection.execute(
                `UPDATE SERVICE_PROVIDER SET SPECIALIZATION=:specialization WHERE PROVIDER_ID=:employeeId`,
                { specialization: hrUpdate.specialization, employeeId }
            );
        } else if (role === "HR_ADMIN") {
            await connection.execute(
                `UPDATE HR_ADMIN
                    SET DEPARTMENT=:department,
                        REFERRAL_AUTHORITY=:referralAuthority,
                        PERMISSION_LEVEL=:permissionLevel,
                        STATUS=:hrStatus
                  WHERE HR_ID=:employeeId`,
                { ...hrUpdate, hrStatus: normalizedStatus, employeeId }
            );
        }

        await connection.commit();
        res.json({ message: "Employee updated successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update employee.");
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/hr/:hrId/employees/:employeeId/status", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const employeeId = Number(req.params.employeeId);
    const requested = cleanText(req.body?.status, 20).toUpperCase();
    if (!Number.isFinite(hrId) || !Number.isFinite(employeeId)) return res.status(400).json({ error: "Invalid employee id." });
    if (!["ACTIVE", "INACTIVE"].includes(requested)) return res.status(400).json({ error: "Employee status must be Active or Inactive." });
    if (employeeId === hrId) return res.status(400).json({ error: "You cannot deactivate your own HR account from this screen." });

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators cannot change employee status.");

        const target = await getOrgEmployeeRole(connection, ctx.ORG_ID, employeeId);
        if (!target) return res.status(404).json({ error: "Employee not found in your organisation." });
        if (target.ROLE === "HR_ADMIN" && !isHighHr(ctx)) return denyHr(res, "Only a High-permission HR administrator can deactivate or reactivate another HR administrator.");
        if (target.ROLE === "HR_ADMIN" && requested === "INACTIVE" && String(target.PERMISSION_LEVEL || "").toUpperCase() === "HIGH" && !(await hasAnotherActiveHighHr(connection, ctx.ORG_ID, employeeId))) {
            return res.status(409).json({ error: "This organisation must keep at least one active High-permission HR administrator." });
        }

        const normalized = requested === "ACTIVE" ? "Active" : "Inactive";
        await connection.execute(`UPDATE EMPLOYEE SET STATUS=:status WHERE EMPLOYEE_ID=:employeeId`, { status: normalized, employeeId });
        if (target.ROLE === "HR_ADMIN") {
            await connection.execute(`UPDATE HR_ADMIN SET STATUS=:status WHERE HR_ID=:employeeId`, { status: normalized, employeeId });
        }
        await connection.commit();
        res.json({ message: `Employee ${requested === "ACTIVE" ? "reactivated" : "deactivated"} successfully.`, status: normalized });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update employee status.");
    } finally {
        if (connection) await connection.close();
    }
});

app.delete("/api/hr/:hrId/employees/:employeeId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(hrId) || !Number.isFinite(employeeId)) return res.status(400).json({ error: "Invalid employee id." });
    if (employeeId === hrId) return res.status(400).json({ error: "You cannot permanently delete your own HR account." });

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!isHighHr(ctx)) return denyHr(res, "Only a High-permission HR administrator can permanently delete employees.");

        const target = await getOrgEmployeeRole(connection, ctx.ORG_ID, employeeId);
        if (!target) return res.status(404).json({ error: "Employee not found in your organisation." });
        if (target.ROLE === "HR_ADMIN" && String(target.PERMISSION_LEVEL || "").toUpperCase() === "HIGH" && !(await hasAnotherActiveHighHr(connection, ctx.ORG_ID, employeeId))) {
            return res.status(409).json({ error: "This organisation must keep at least one active High-permission HR administrator." });
        }

        const user = await connection.execute(`SELECT NAME FROM APP_USER WHERE USER_ID=:employeeId`, { employeeId }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
        const name = user.rows[0]?.NAME || `Employee #${employeeId}`;

        // Preserve child/service history. Provider-owned operational links are removed,
        // while HR-owned referrals and subordinate supervision are reassigned to the
        // High HR administrator performing the deletion.
        await connection.execute(`DELETE FROM SCHEDULE WHERE PROVIDER_ID=:employeeId`, { employeeId });
        await connection.execute(`DELETE FROM SERVICE_ASSIGNMENT WHERE PROVIDER_ID=:employeeId`, { employeeId });
        await connection.execute(`DELETE FROM SERVICE_PROVIDER WHERE PROVIDER_ID=:employeeId`, { employeeId });

        await connection.execute(`UPDATE REFERRAL SET HR_ID=:replacementHrId WHERE HR_ID=:employeeId`, { replacementHrId: hrId, employeeId });
        await connection.execute(
            `UPDATE HR_ADMIN
                SET SUPERVISOR_ID = CASE WHEN HR_ID = :replacementHrId THEN NULL ELSE :replacementHrId END
              WHERE SUPERVISOR_ID = :employeeId`,
            { replacementHrId: hrId, employeeId }
        );
        await connection.execute(`DELETE FROM HR_ADMIN WHERE HR_ID=:employeeId`, { employeeId });

        await connection.execute(`DELETE FROM EMPLOYEE WHERE EMPLOYEE_ID=:employeeId`, { employeeId });
        await connection.execute(`DELETE FROM APP_USER WHERE USER_ID=:employeeId`, { employeeId });
        await connection.commit();

        res.json({ message: `${name} was permanently deleted from the employee directory.` });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to permanently delete employee.");
    } finally {
        if (connection) await connection.close();
    }
});

// HR: provider-specific workload view and provider edits.
app.get("/api/hr/:hrId/providers", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        const result = await connection.execute(
            `SELECT sp.PROVIDER_ID, u.NAME, u.EMAIL, u.PHONE, e.GENDER, e.STATUS, e.NID,
                    sp.SPECIALIZATION,
                    (SELECT COUNT(*) FROM SERVICE_ASSIGNMENT sa WHERE sa.PROVIDER_ID = sp.PROVIDER_ID) AS ASSIGNMENT_COUNT,
                    (SELECT COUNT(*) FROM SCHEDULE s WHERE s.PROVIDER_ID = sp.PROVIDER_ID) AS SCHEDULE_COUNT
               FROM SERVICE_PROVIDER sp
               JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sp.PROVIDER_ID
               JOIN APP_USER u ON u.USER_ID = sp.PROVIDER_ID
              WHERE e.ORG_ID = :orgId
              ORDER BY u.NAME`,
            { orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json({ providers: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load service providers." });
    } finally { if (connection) await connection.close(); }
});

// HR: services.
app.get("/api/hr/:hrId/services", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        const result = await connection.execute(
            `SELECT os.ORG_SER_ID, os.SERVICE_NAME, os.DESCRIPTION, os.FEE, os.CAPACITY,
                    os.DURATION, os.AGE_GROUP,
                    (SELECT COUNT(*) FROM CHILD_SERVICE_RECORD csr WHERE csr.ORG_SER_ID = os.ORG_SER_ID) AS ENROLLED_COUNT
               FROM ORGANISATION_SERVICE os
              WHERE os.ORG_ID = :orgId
              ORDER BY os.SERVICE_NAME`,
            { orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json({ services: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load services." });
    } finally { if (connection) await connection.close(); }
});

function normalizeService(body) {
    const serviceName = cleanText(body?.serviceName, 100);
    const description = cleanText(body?.description, 300) || null;
    const ageGroup = cleanText(body?.ageGroup, 50) || null;
    const fee = body?.fee === "" || body?.fee == null ? null : Number(body.fee);
    const capacity = body?.capacity === "" || body?.capacity == null ? null : Number(body.capacity);
    const duration = body?.duration === "" || body?.duration == null ? null : Number(body.duration);
    if (!serviceName) return { error: "Service name is required." };
    if (fee != null && (!Number.isFinite(fee) || fee < 0)) return { error: "Fee must be a valid non-negative number." };
    if (capacity != null && (!Number.isFinite(capacity) || capacity < 0)) return { error: "Capacity must be a valid non-negative number." };
    if (duration != null && (!Number.isFinite(duration) || duration < 0)) return { error: "Duration must be a valid non-negative number." };
    return { serviceName, description, ageGroup, fee, capacity, duration };
}

app.post("/api/hr/:hrId/services", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const input = normalizeService(req.body);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    if (input.error) return res.status(400).json({ error: input.error });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!isHighHr(ctx)) return denyHr(res, "Only a High-permission HR administrator can create organisation services.");
        const serviceId = await nextSequenceValue(connection, "SEQ_ORG_SERVICE_ID");
        await connection.execute(
            `INSERT INTO ORGANISATION_SERVICE
                (ORG_SER_ID, ORG_ID, FEE, CAPACITY, DURATION, AGE_GROUP, SERVICE_NAME, DESCRIPTION)
             VALUES (:serviceId, :orgId, :fee, :capacity, :duration, :ageGroup, :serviceName, :description)`,
            { serviceId, orgId: ctx.ORG_ID, ...input }
        );
        await connection.commit();
        res.status(201).json({ message: "Service created successfully.", serviceId });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to create service.");
    } finally { if (connection) await connection.close(); }
});

app.put("/api/hr/:hrId/services/:serviceId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const serviceId = Number(req.params.serviceId);
    const input = normalizeService(req.body);
    if (!Number.isFinite(hrId) || !Number.isFinite(serviceId)) return res.status(400).json({ error: "Invalid id." });
    if (input.error) return res.status(400).json({ error: input.error });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!isHighHr(ctx)) return denyHr(res, "Only a High-permission HR administrator can edit organisation services.");
        const result = await connection.execute(
            `UPDATE ORGANISATION_SERVICE
                SET FEE=:fee, CAPACITY=:capacity, DURATION=:duration, AGE_GROUP=:ageGroup,
                    SERVICE_NAME=:serviceName, DESCRIPTION=:description
              WHERE ORG_SER_ID=:serviceId AND ORG_ID=:orgId`,
            { ...input, serviceId, orgId: ctx.ORG_ID }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Service not found." });
        await connection.commit();
        res.json({ message: "Service updated successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update service.");
    } finally { if (connection) await connection.close(); }
});

// HR: provider-to-child assignments.
app.get("/api/hr/:hrId/assignments", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });

        const assignments = await connection.execute(
            `SELECT sa.ASSIGNMENT_ID, sa.PROVIDER_ID, sa.RECORD_ID,
                    TO_CHAR(sa.ASSIGNMENT_DATE,'YYYY-MM-DD') AS ASSIGNMENT_DATE,
                    CASE
                        WHEN UPPER(NVL(csr.STATUS, 'Pending')) IN ('COMPLETED', 'INACTIVE') THEN csr.STATUS
                        ELSE sa.STATUS
                    END AS STATUS,
                    u.NAME AS PROVIDER_NAME, sp.SPECIALIZATION,
                    c.CHILD_ID, c.NAME AS CHILD_NAME, os.ORG_SER_ID, os.SERVICE_NAME
               FROM SERVICE_ASSIGNMENT sa
               JOIN SERVICE_PROVIDER sp ON sp.PROVIDER_ID = sa.PROVIDER_ID
               JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sp.PROVIDER_ID
               JOIN APP_USER u ON u.USER_ID = sp.PROVIDER_ID
               JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
              WHERE e.ORG_ID = :orgId AND os.ORG_ID = :orgId
              ORDER BY sa.ASSIGNMENT_ID DESC`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const providers = await connection.execute(
            `SELECT sp.PROVIDER_ID, u.NAME, sp.SPECIALIZATION,
                    (SELECT COUNT(*)
                       FROM SERVICE_ASSIGNMENT sa
                       JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
                      WHERE sa.PROVIDER_ID = sp.PROVIDER_ID
                        AND UPPER(NVL(sa.STATUS, 'Pending')) = 'ACTIVE'
                        AND UPPER(NVL(csr.STATUS, 'Pending')) = 'ACTIVE') AS ACTIVE_ASSIGNMENT_COUNT,
                    (SELECT COUNT(*)
                       FROM SERVICE_ASSIGNMENT sa
                      WHERE sa.PROVIDER_ID = sp.PROVIDER_ID
                        AND UPPER(NVL(sa.STATUS, 'Pending')) = 'PENDING') AS PENDING_ASSIGNMENT_COUNT,
                    (SELECT COUNT(*)
                       FROM SCHEDULE s
                      WHERE s.PROVIDER_ID = sp.PROVIDER_ID
                        AND UPPER(NVL(s.STATUS, 'Active')) = 'ACTIVE') AS ACTIVE_SCHEDULE_COUNT
               FROM SERVICE_PROVIDER sp
               JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sp.PROVIDER_ID
               JOIN APP_USER u ON u.USER_ID = sp.PROVIDER_ID
              WHERE e.ORG_ID = :orgId
                AND UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'
              ORDER BY u.NAME`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const providerServices = await connection.execute(
            `SELECT s.PROVIDER_ID, s.ORG_SER_ID, os.SERVICE_NAME,
                    s.AVAILABLE_DAY, s.START_TIME, s.END_TIME
               FROM SCHEDULE s
               JOIN EMPLOYEE e ON e.EMPLOYEE_ID = s.PROVIDER_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = s.ORG_SER_ID
              WHERE e.ORG_ID = :orgId
                AND os.ORG_ID = :orgId
                AND UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'
                AND UPPER(NVL(s.STATUS, 'Active')) = 'ACTIVE'
              ORDER BY s.PROVIDER_ID, s.ORG_SER_ID, s.SCH_ID`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const records = await connection.execute(
            `SELECT csr.RECORD_ID, csr.ORG_SER_ID, c.CHILD_ID, c.NAME AS CHILD_NAME,
                    c.PARENT_ID, pu.NAME AS PARENT_NAME,
                    os.SERVICE_NAME, os.FEE, csr.STATUS
               FROM CHILD_SERVICE_RECORD csr
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN APP_USER pu ON pu.USER_ID = c.PARENT_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
              WHERE os.ORG_ID = :orgId
              ORDER BY csr.RECORD_ID DESC`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const pendingRequests = await connection.execute(
            `SELECT csr.RECORD_ID, csr.ORG_SER_ID, c.CHILD_ID, c.NAME AS CHILD_NAME,
                    c.PARENT_ID, pu.NAME AS PARENT_NAME,
                    os.SERVICE_NAME, os.FEE, csr.STATUS,
                    (SELECT MAX(sa.STATUS) KEEP (DENSE_RANK LAST ORDER BY sa.ASSIGNMENT_ID)
                       FROM SERVICE_ASSIGNMENT sa
                      WHERE sa.RECORD_ID = csr.RECORD_ID) AS LAST_ASSIGNMENT_STATUS
               FROM CHILD_SERVICE_RECORD csr
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN APP_USER pu ON pu.USER_ID = c.PARENT_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
              WHERE os.ORG_ID = :orgId
                AND UPPER(NVL(csr.STATUS, 'Pending')) = 'PENDING'
                AND NOT EXISTS (
                    SELECT 1
                      FROM SERVICE_ASSIGNMENT sa
                     WHERE sa.RECORD_ID = csr.RECORD_ID
                       AND UPPER(NVL(sa.STATUS, 'Pending')) IN ('PENDING', 'ACTIVE')
                )
              ORDER BY csr.RECORD_ID DESC`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({
            assignments: assignments.rows,
            providers: providers.rows,
            providerServices: providerServices.rows,
            records: records.rows,
            pendingRequests: pendingRequests.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load assignments." });
    } finally { if (connection) await connection.close(); }
});

async function validateAssignmentLinks(connection, orgId, providerId, recordId) {
    const result = await connection.execute(
        `SELECT COUNT(*) AS VALID_COUNT
           FROM SERVICE_PROVIDER sp
           JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sp.PROVIDER_ID
           CROSS JOIN CHILD_SERVICE_RECORD csr
           JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
          WHERE sp.PROVIDER_ID = :providerId
            AND e.ORG_ID = :orgId
            AND UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'
            AND csr.RECORD_ID = :recordId
            AND os.ORG_ID = :orgId
            AND EXISTS (
                SELECT 1
                  FROM SCHEDULE s
                 WHERE s.PROVIDER_ID = sp.PROVIDER_ID
                   AND s.ORG_SER_ID = csr.ORG_SER_ID
                   AND UPPER(NVL(s.STATUS, 'Active')) = 'ACTIVE'
            )`,
        { providerId, recordId, orgId }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return Number(result.rows[0].VALID_COUNT || 0) > 0;
}

app.post("/api/hr/:hrId/assignments", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const providerId = Number(req.body?.providerId);
    const recordId = Number(req.body?.recordId);
    const assignmentDate = cleanText(req.body?.assignmentDate, 10);
    if (![hrId, providerId, recordId].every(Number.isFinite)) return res.status(400).json({ error: "Valid HR, provider and record ids are required." });
    if (!validDateText(assignmentDate)) return res.status(400).json({ error: "Assignment date is invalid." });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators have read-only assignment access.");
        if (!(await validateAssignmentLinks(connection, ctx.ORG_ID, providerId, recordId))) {
            return res.status(400).json({ error: "Choose a provider who is active, belongs to your organisation, and is scheduled for this requested service." });
        }

        const recordResult = await connection.execute(
            `SELECT csr.STATUS
               FROM CHILD_SERVICE_RECORD csr
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
              WHERE csr.RECORD_ID = :recordId
                AND os.ORG_ID = :orgId`,
            { recordId, orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!recordResult.rows.length) return res.status(404).json({ error: "Service request not found." });
        if (String(recordResult.rows[0].STATUS || "Pending").toUpperCase() !== "PENDING") {
            return res.status(409).json({ error: "Only a pending parent service request can be sent to a provider." });
        }

        const duplicate = await connection.execute(
            `SELECT COUNT(*) AS C
               FROM SERVICE_ASSIGNMENT
              WHERE RECORD_ID = :recordId
                AND UPPER(NVL(STATUS, 'Pending')) IN ('PENDING', 'ACTIVE')`,
            { recordId }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (Number(duplicate.rows[0].C || 0) > 0) return res.status(409).json({ error: "This service request already has a pending or active provider assignment." });

        const assignmentId = await nextSequenceValue(connection, "SEQ_ASSIGNMENT_ID");
        await connection.execute(
            `INSERT INTO SERVICE_ASSIGNMENT (ASSIGNMENT_ID, PROVIDER_ID, RECORD_ID, ASSIGNMENT_DATE, STATUS)
             VALUES (:assignmentId, :providerId, :recordId, TO_DATE(:assignmentDate,'YYYY-MM-DD'), 'Pending')`,
            { assignmentId, providerId, recordId, assignmentDate }
        );
        await connection.commit();
        res.status(201).json({ message: "Service request sent to the selected provider for acceptance.", assignmentId, status: "Pending" });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to create assignment.");
    } finally { if (connection) await connection.close(); }
});

app.put("/api/hr/:hrId/assignments/:assignmentId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const assignmentId = Number(req.params.assignmentId);
    const providerId = Number(req.body?.providerId);
    const recordId = Number(req.body?.recordId);
    const assignmentDate = cleanText(req.body?.assignmentDate, 10);
    const status = cleanText(req.body?.status, 30) || "Active";
    if (![hrId, assignmentId, providerId, recordId].every(Number.isFinite)) return res.status(400).json({ error: "Valid ids are required." });
    if (!validDateText(assignmentDate)) return res.status(400).json({ error: "Assignment date is invalid." });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators have read-only assignment access.");
        if (!(await validateAssignmentLinks(connection, ctx.ORG_ID, providerId, recordId))) return res.status(400).json({ error: "Provider must belong to your organisation and be scheduled for this service." });
        const currentAssignment = await connection.execute(
            `SELECT STATUS FROM SERVICE_ASSIGNMENT WHERE ASSIGNMENT_ID = :assignmentId`,
            { assignmentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!currentAssignment.rows.length) return res.status(404).json({ error: "Assignment not found." });
        const currentStatus = String(currentAssignment.rows[0].STATUS || "Pending").toUpperCase();
        const requestedStatus = String(status || "Pending").toUpperCase();
        if (requestedStatus === "ACTIVE" && currentStatus !== "ACTIVE") {
            return res.status(409).json({ error: "The service provider must accept a pending assignment before it becomes Active." });
        }
        if (requestedStatus === "DECLINED" && currentStatus !== "DECLINED") {
            return res.status(409).json({ error: "Only the assigned service provider can decline an assignment." });
        }
        const result = await connection.execute(
            `UPDATE SERVICE_ASSIGNMENT sa
                SET PROVIDER_ID=:providerId, RECORD_ID=:recordId,
                    ASSIGNMENT_DATE=TO_DATE(:assignmentDate,'YYYY-MM-DD'), STATUS=:status
              WHERE ASSIGNMENT_ID=:assignmentId
                AND EXISTS (SELECT 1 FROM CHILD_SERVICE_RECORD csr JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID=csr.ORG_SER_ID WHERE csr.RECORD_ID=sa.RECORD_ID AND os.ORG_ID=:orgId)`,
            { providerId, recordId, assignmentDate, status, assignmentId, orgId: ctx.ORG_ID }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Assignment not found." });
        const normalizedAssignmentStatus = String(status).toUpperCase();
        if (normalizedAssignmentStatus === 'COMPLETED') {
            await connection.execute(
                `UPDATE CHILD_SERVICE_RECORD
                    SET STATUS='Completed', PROGRESS_LEVEL='Achieved'
                  WHERE RECORD_ID=:recordId`,
                { recordId }
            );
        } else if (normalizedAssignmentStatus === 'INACTIVE') {
            await connection.execute(
                `UPDATE CHILD_SERVICE_RECORD SET STATUS='Inactive' WHERE RECORD_ID=:recordId`,
                { recordId }
            );
        }
        await connection.commit();
        res.json({ message: "Assignment updated successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update assignment.");
    } finally { if (connection) await connection.close(); }
});

// HR: referrals created by the HR user's organisation.
app.get("/api/hr/:hrId/referrals", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        const referrals = await connection.execute(
            `SELECT r.REFERRAL_ID, r.CHILD_ID, r.FROM_ORG_ID, r.TO_ORG_ID, r.HR_ID,
                    TO_CHAR(r.REFERRAL_DATE,'YYYY-MM-DD') AS REFERRAL_DATE,
                    r.REASON, r.STATUS, c.NAME AS CHILD_NAME,
                    src.NAME AS FROM_ORGANISATION, dest.NAME AS TO_ORGANISATION,
                    u.NAME AS HR_NAME
               FROM REFERRAL r
               LEFT JOIN CHILD_PROFILE c ON c.CHILD_ID=r.CHILD_ID
               LEFT JOIN ORGANISATION src ON src.ORG_ID=r.FROM_ORG_ID
               LEFT JOIN ORGANISATION dest ON dest.ORG_ID=r.TO_ORG_ID
               LEFT JOIN APP_USER u ON u.USER_ID=r.HR_ID
              WHERE r.FROM_ORG_ID=:orgId
              ORDER BY r.REFERRAL_DATE DESC, r.REFERRAL_ID DESC`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        const children = await connection.execute(
            `SELECT DISTINCT c.CHILD_ID, c.NAME AS CHILD_NAME
               FROM CHILD_PROFILE c
               JOIN CHILD_SERVICE_RECORD csr ON csr.CHILD_ID=c.CHILD_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID=csr.ORG_SER_ID
              WHERE os.ORG_ID=:orgId ORDER BY c.NAME`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        const orgs = await connection.execute(
            `SELECT ORG_ID, NAME FROM ORGANISATION WHERE ORG_ID<>:orgId ORDER BY NAME`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json({ referrals: referrals.rows, children: children.rows, organisations: orgs.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load referrals." });
    } finally { if (connection) await connection.close(); }
});

function normalizeReferral(body) {
    const childId = Number(body?.childId);
    const toOrgId = Number(body?.toOrgId);
    const referralDate = cleanText(body?.referralDate, 10);
    const reason = cleanText(body?.reason, 500);
    const status = cleanText(body?.status, 30) || "Pending";
    if (!Number.isFinite(childId) || !Number.isFinite(toOrgId)) return { error: "Child and destination organisation are required." };
    if (!validDateText(referralDate)) return { error: "Referral date is invalid." };
    if (!reason) return { error: "Referral reason is required." };
    return { childId, toOrgId, referralDate, reason, status };
}

app.post("/api/hr/:hrId/referrals", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const input = normalizeReferral(req.body);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    if (input.error) return res.status(400).json({ error: input.error });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canWriteReferrals(ctx)) return denyHr(res, "Referral changes require Medium/High permission and Authorized referral authority.");
        const childCheck = await connection.execute(
            `SELECT COUNT(*) AS C FROM CHILD_SERVICE_RECORD csr JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID=csr.ORG_SER_ID WHERE csr.CHILD_ID=:childId AND os.ORG_ID=:orgId`,
            { childId: input.childId, orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!childCheck.rows[0].C) return res.status(400).json({ error: "The child is not connected to your organisation." });
        if (input.toOrgId === ctx.ORG_ID) return res.status(400).json({ error: "Referral destination must be another organisation." });
        const referralId = await nextSequenceValue(connection, "SEQ_REFERRAL_ID");
        await connection.execute(
            `INSERT INTO REFERRAL (REFERRAL_ID, CHILD_ID, FROM_ORG_ID, TO_ORG_ID, HR_ID, REFERRAL_DATE, REASON, STATUS)
             VALUES (:referralId,:childId,:fromOrgId,:toOrgId,:hrId,TO_DATE(:referralDate,'YYYY-MM-DD'),:reason,:status)`,
            { referralId, ...input, fromOrgId: ctx.ORG_ID, hrId }
        );
        await connection.commit();
        res.status(201).json({ message: "Referral created successfully.", referralId });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to create referral.");
    } finally { if (connection) await connection.close(); }
});

app.put("/api/hr/:hrId/referrals/:referralId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const referralId = Number(req.params.referralId);
    const input = normalizeReferral(req.body);
    if (!Number.isFinite(hrId) || !Number.isFinite(referralId)) return res.status(400).json({ error: "Invalid id." });
    if (input.error) return res.status(400).json({ error: input.error });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canWriteReferrals(ctx)) return denyHr(res, "Referral changes require Medium/High permission and Authorized referral authority.");
        const result = await connection.execute(
            `UPDATE REFERRAL
                SET CHILD_ID=:childId, TO_ORG_ID=:toOrgId, HR_ID=:hrId,
                    REFERRAL_DATE=TO_DATE(:referralDate,'YYYY-MM-DD'), REASON=:reason, STATUS=:status
              WHERE REFERRAL_ID=:referralId AND FROM_ORG_ID=:orgId`,
            { ...input, hrId, referralId, orgId: ctx.ORG_ID }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Referral not found." });
        await connection.commit();
        res.json({ message: "Referral updated successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update referral.");
    } finally { if (connection) await connection.close(); }
});

// HR: schedules.
app.get("/api/hr/:hrId/schedules", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        const schedules = await connection.execute(
            `SELECT s.SCH_ID, s.PROVIDER_ID, s.ORG_SER_ID, s.START_TIME, s.END_TIME, s.AVAILABLE_DAY, s.STATUS,
                    u.NAME AS PROVIDER_NAME, sp.SPECIALIZATION, os.SERVICE_NAME
               FROM SCHEDULE s
               JOIN SERVICE_PROVIDER sp ON sp.PROVIDER_ID=s.PROVIDER_ID
               JOIN EMPLOYEE e ON e.EMPLOYEE_ID=sp.PROVIDER_ID
               JOIN APP_USER u ON u.USER_ID=sp.PROVIDER_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID=s.ORG_SER_ID
              WHERE e.ORG_ID=:orgId AND os.ORG_ID=:orgId
              ORDER BY s.AVAILABLE_DAY, s.START_TIME, u.NAME`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        const providers = await connection.execute(
            `SELECT sp.PROVIDER_ID, u.NAME FROM SERVICE_PROVIDER sp JOIN EMPLOYEE e ON e.EMPLOYEE_ID=sp.PROVIDER_ID JOIN APP_USER u ON u.USER_ID=sp.PROVIDER_ID WHERE e.ORG_ID=:orgId ORDER BY u.NAME`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        const services = await connection.execute(
            `SELECT ORG_SER_ID, SERVICE_NAME FROM ORGANISATION_SERVICE WHERE ORG_ID=:orgId ORDER BY SERVICE_NAME`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json({ schedules: schedules.rows, providers: providers.rows, services: services.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load schedules." });
    } finally { if (connection) await connection.close(); }
});

function normalizeSchedule(body) {
    const providerId = Number(body?.providerId);
    const serviceId = Number(body?.serviceId);
    const startTime = cleanText(body?.startTime, 10);
    const endTime = cleanText(body?.endTime, 10);
    const availableDay = cleanText(body?.availableDay, 20);
    const status = cleanText(body?.status, 30) || "Active";
    if (!Number.isFinite(providerId) || !Number.isFinite(serviceId)) return { error: "Provider and service are required." };
    if (!startTime || !endTime || !availableDay) return { error: "Day, start time and end time are required." };
    return { providerId, serviceId, startTime, endTime, availableDay, status };
}

async function validateScheduleLinks(connection, orgId, providerId, serviceId) {
    const check = await connection.execute(
        `SELECT COUNT(*) AS C
           FROM SERVICE_PROVIDER sp
           JOIN EMPLOYEE e ON e.EMPLOYEE_ID=sp.PROVIDER_ID
           CROSS JOIN ORGANISATION_SERVICE os
          WHERE sp.PROVIDER_ID=:providerId AND e.ORG_ID=:orgId
            AND os.ORG_SER_ID=:serviceId AND os.ORG_ID=:orgId`,
        { providerId, serviceId, orgId }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return check.rows[0].C > 0;
}

app.post("/api/hr/:hrId/schedules", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const input = normalizeSchedule(req.body);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    if (input.error) return res.status(400).json({ error: input.error });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators have read-only schedule access.");
        if (!(await validateScheduleLinks(connection, ctx.ORG_ID, input.providerId, input.serviceId))) return res.status(400).json({ error: "Provider and service must belong to your organisation." });
        const scheduleId = await nextSequenceValue(connection, "SEQ_SCHEDULE_ID");
        await connection.execute(
            `INSERT INTO SCHEDULE (SCH_ID, PROVIDER_ID, ORG_SER_ID, START_TIME, END_TIME, AVAILABLE_DAY, STATUS)
             VALUES (:scheduleId,:providerId,:serviceId,:startTime,:endTime,:availableDay,:status)`,
            { scheduleId, ...input }
        );
        await connection.commit();
        res.status(201).json({ message: "Schedule created successfully.", scheduleId });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to create schedule.");
    } finally { if (connection) await connection.close(); }
});

app.put("/api/hr/:hrId/schedules/:scheduleId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const scheduleId = Number(req.params.scheduleId);
    const input = normalizeSchedule(req.body);
    if (!Number.isFinite(hrId) || !Number.isFinite(scheduleId)) return res.status(400).json({ error: "Invalid id." });
    if (input.error) return res.status(400).json({ error: input.error });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators have read-only schedule access.");
        if (!(await validateScheduleLinks(connection, ctx.ORG_ID, input.providerId, input.serviceId))) return res.status(400).json({ error: "Provider and service must belong to your organisation." });
        const result = await connection.execute(
            `UPDATE SCHEDULE s
                SET PROVIDER_ID=:providerId, ORG_SER_ID=:serviceId, START_TIME=:startTime,
                    END_TIME=:endTime, AVAILABLE_DAY=:availableDay, STATUS=:status
              WHERE SCH_ID=:scheduleId
                AND EXISTS (SELECT 1 FROM EMPLOYEE e WHERE e.EMPLOYEE_ID=s.PROVIDER_ID AND e.ORG_ID=:orgId)`,
            { ...input, scheduleId, orgId: ctx.ORG_ID }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Schedule not found." });
        await connection.commit();
        res.json({ message: "Schedule updated successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update schedule.");
    } finally { if (connection) await connection.close(); }
});

// HR: organisation information, including its linked LOCATION row.
app.get("/api/hr/:hrId/organisation", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        const result = await connection.execute(
            `SELECT o.ORG_ID, o.LOC_ID, o.NAME, o.OFFICIAL_EMAIL, o.CONTACT, o.OPERATING_HOUR,
                    l.DISTRICT, l.AREA,
                    (SELECT COUNT(*) FROM EMPLOYEE e WHERE e.ORG_ID=o.ORG_ID) AS EMPLOYEE_COUNT,
                    (SELECT COUNT(*) FROM ORGANISATION_SERVICE os WHERE os.ORG_ID=o.ORG_ID) AS SERVICE_COUNT,
                    (SELECT COUNT(*) FROM ORGANISATION_FACILITY f WHERE f.ORG_ID=o.ORG_ID) AS FACILITY_COUNT
               FROM ORGANISATION o
               JOIN LOCATION l ON l.LOCATION_ID=o.LOC_ID
              WHERE o.ORG_ID=:orgId`,
            { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        const facilitiesResult = await connection.execute(
            `SELECT FACILITY_ID, NAME, DESCRIPTION
               FROM ORGANISATION_FACILITY
              WHERE ORG_ID = :orgId
              ORDER BY FACILITY_ID`,
            { orgId: ctx.ORG_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json({ organisation: result.rows[0], facilities: facilitiesResult.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load organisation." });
    } finally { if (connection) await connection.close(); }
});

app.put("/api/hr/:hrId/organisation", async (req, res) => {
    const hrId = Number(req.params.hrId);
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    const name = cleanText(req.body?.name, 100);
    const officialEmail = cleanText(req.body?.officialEmail, 100) || null;
    const contact = cleanText(req.body?.contact, 20) || null;
    const operatingHour = cleanText(req.body?.operatingHour, 100) || null;
    const district = cleanText(req.body?.district, 50);
    const area = cleanText(req.body?.area, 200) || null;
    if (!name || !district) return res.status(400).json({ error: "Organisation name and district are required." });
    if (officialEmail && !isValidAuraEmail(officialEmail)) return res.status(400).json({ error: "Please enter a valid organisation email address." });
    if (contact && !isValidAuraPhone(contact)) return res.status(400).json({ error: "Organisation contact must contain exactly 11 digits and start with 01." });
    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!isHighHr(ctx)) return denyHr(res, "Only a High-permission HR administrator can edit organisation details.");
        const org = await connection.execute(`SELECT LOC_ID FROM ORGANISATION WHERE ORG_ID=:orgId`, { orgId: ctx.ORG_ID }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
        if (!org.rows.length) return res.status(404).json({ error: "Organisation not found." });
        const locId = org.rows[0].LOC_ID;
        await connection.execute(
            `UPDATE ORGANISATION SET NAME=:name, OFFICIAL_EMAIL=:officialEmail, CONTACT=:contact, OPERATING_HOUR=:operatingHour WHERE ORG_ID=:orgId`,
            { name, officialEmail, contact, operatingHour, orgId: ctx.ORG_ID }
        );
        await connection.execute(
            `UPDATE LOCATION SET DISTRICT=:district, AREA=:area WHERE LOCATION_ID=:locId`,
            { district, area, locId }
        );
        await connection.commit();
        res.json({ message: "Organisation updated successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update organisation.");
    } finally { if (connection) await connection.close(); }
});



// HR: manage the facilities that belong to the HR administrator's organisation.
app.post("/api/hr/:hrId/organisation/facilities", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const name = cleanText(req.body?.name, 100);
    const description = cleanText(req.body?.description, 300) || null;
    if (!Number.isFinite(hrId)) return res.status(400).json({ error: "Invalid HR id." });
    if (!name) return res.status(400).json({ error: "Facility name is required." });

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!isHighHr(ctx)) return denyHr(res, "Only a High-permission HR administrator can manage organisation facilities.");

        const facilityId = await nextSequenceValue(connection, "SEQ_FACILITY_ID");
        await connection.execute(
            `INSERT INTO ORGANISATION_FACILITY (ORG_ID, FACILITY_ID, NAME, DESCRIPTION)
             VALUES (:orgId, :facilityId, :name, :description)`,
            { orgId: ctx.ORG_ID, facilityId, name, description }
        );
        await connection.commit();
        res.status(201).json({ message: "Facility added successfully.", facilityId });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to add facility.");
    } finally { if (connection) await connection.close(); }
});

app.put("/api/hr/:hrId/organisation/facilities/:facilityId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const facilityId = Number(req.params.facilityId);
    const name = cleanText(req.body?.name, 100);
    const description = cleanText(req.body?.description, 300) || null;
    if (![hrId, facilityId].every(Number.isFinite)) return res.status(400).json({ error: "Invalid HR or facility id." });
    if (!name) return res.status(400).json({ error: "Facility name is required." });

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!isHighHr(ctx)) return denyHr(res, "Only a High-permission HR administrator can manage organisation facilities.");

        const result = await connection.execute(
            `UPDATE ORGANISATION_FACILITY
                SET NAME = :name, DESCRIPTION = :description
              WHERE ORG_ID = :orgId AND FACILITY_ID = :facilityId`,
            { name, description, orgId: ctx.ORG_ID, facilityId }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Facility not found." });
        await connection.commit();
        res.json({ message: "Facility updated successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update facility.");
    } finally { if (connection) await connection.close(); }
});

app.delete("/api/hr/:hrId/organisation/facilities/:facilityId", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const facilityId = Number(req.params.facilityId);
    if (![hrId, facilityId].every(Number.isFinite)) return res.status(400).json({ error: "Invalid HR or facility id." });

    let connection;
    try {
        connection = await getConnection();
        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!isHighHr(ctx)) return denyHr(res, "Only a High-permission HR administrator can manage organisation facilities.");

        const result = await connection.execute(
            `DELETE FROM ORGANISATION_FACILITY
              WHERE ORG_ID = :orgId AND FACILITY_ID = :facilityId`,
            { orgId: ctx.ORG_ID, facilityId }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Facility not found." });
        await connection.commit();
        res.json({ message: "Facility removed successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to remove facility.");
    } finally { if (connection) await connection.close(); }
});

// Update child medical assessment (HR)
app.put("/api/hr/:hrId/children/:childId/medical", async (req, res) => {
    const hrId = Number(req.params.hrId);
    const childId = Number(req.params.childId);

    if (!Number.isFinite(hrId) || !Number.isFinite(childId)) {
        return res.status(400).json({ error: "Invalid HR or child id." });
    }
    const input = normalizeMedicalAssessment(req.body);
    if (input.error) return res.status(400).json({ error: input.error });

    let connection;
    try {
        connection = await getConnection();

        const ctx = await getHrContext(connection, hrId);
        if (!ctx) return res.status(404).json({ error: "HR employee not found." });
        if (!canOperateHr(ctx)) return denyHr(res, "Low-permission HR administrators cannot update medical assessments.");

        const result = await connection.execute(
            `UPDATE CHILD_PROFILE c
                SET MEDICAL_INFO = MEDICAL_INFO_TYPE(
                        :diagnosisType,
                        c.MEDICAL_INFO.BLOOD_GROUP,
                        :medicalHistory
                    ),
                    SEVERITY_LEVEL = :severityLevel
              WHERE c.CHILD_ID = :childId`,
            { ...input, childId }
        );

        if (!result.rowsAffected) return res.status(404).json({ error: "Child profile not found." });
        await connection.commit();

        res.json({ message: "Child medical assessment updated." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update child medical assessment.");
    } finally {
        if (connection) await connection.close();
    }
});
}

module.exports = registerRoutes;
