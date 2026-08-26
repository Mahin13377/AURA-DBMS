//providerRoutes.js

// Provider dashboard
// notifications
// assignment Accept/Decline
// assigned children
// attendance
// progress
// schedule



function formatDate(dateValue) {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth()+1).padStart(2, "0")}/${d.getFullYear()}`;
}



const { getConnection, oracledb } = require("../db");
const { cleanText, nextNumericId, sendWriteError, normalizeMedicalAssessment } = require("../utils/common");

function registerRoutes(app) {
app.get("/api/providers/:employeeId/dashboard", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) {
        return res.status(400).json({ error: "Invalid employee id." });
    }

    let connection;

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
                sp.SPECIALIZATION,
                e.STATUS
             FROM APP_USER u
             JOIN EMPLOYEE e ON e.EMPLOYEE_ID = u.USER_ID
             JOIN SERVICE_PROVIDER sp ON sp.PROVIDER_ID = e.EMPLOYEE_ID
             LEFT JOIN ORGANISATION o ON o.ORG_ID = e.ORG_ID
             WHERE u.USER_ID = :employeeId`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!profileResult.rows.length) {
            return res.status(404).json({ error: "Service provider not found." });
        }

        const statsResult = await connection.execute(
            `SELECT
                (SELECT COUNT(*)
                   FROM SERVICE_ASSIGNMENT sa
                   JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
                  WHERE sa.PROVIDER_ID = :employeeId
                    AND UPPER(NVL(sa.STATUS, 'Pending')) = 'ACTIVE'
                    AND UPPER(NVL(csr.STATUS, 'Pending')) = 'ACTIVE') AS ACTIVE_ASSIGNMENTS,
                (SELECT COUNT(*) FROM SERVICE_ASSIGNMENT sa
                  WHERE sa.PROVIDER_ID = :employeeId
                    AND UPPER(NVL(sa.STATUS, 'Pending')) = 'PENDING') AS PENDING_ASSIGNMENTS,
                (SELECT COUNT(DISTINCT csr.CHILD_ID)
                   FROM SERVICE_ASSIGNMENT sa
                   JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
                  WHERE sa.PROVIDER_ID = :employeeId) AS ASSIGNED_CHILDREN,
                (SELECT COUNT(*) FROM SCHEDULE s
                  WHERE s.PROVIDER_ID = :employeeId
                    AND UPPER(s.STATUS) = 'ACTIVE') AS ACTIVE_SCHEDULES,
                (SELECT COUNT(*)
                   FROM ATTENDANCE a
                   JOIN SERVICE_ASSIGNMENT sa ON sa.RECORD_ID = a.RECORD_ID
                  WHERE sa.PROVIDER_ID = :employeeId) AS RECORDED_SESSIONS
             FROM DUAL`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const scheduleResult = await connection.execute(
            `SELECT
                s.SCH_ID,
                s.AVAILABLE_DAY,
                s.START_TIME,
                s.END_TIME,
                s.STATUS,
                os.SERVICE_NAME
             FROM SCHEDULE s
             JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = s.ORG_SER_ID
             WHERE s.PROVIDER_ID = :employeeId
             ORDER BY s.SCH_ID`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const assignmentsResult = await connection.execute(
            `SELECT
                sa.ASSIGNMENT_ID,
                sa.ASSIGNMENT_DATE,
                CASE
                    WHEN UPPER(NVL(csr.STATUS, 'Pending')) IN ('COMPLETED', 'INACTIVE') THEN csr.STATUS
                    ELSE sa.STATUS
                END AS ASSIGNMENT_STATUS,
                csr.RECORD_ID,
                csr.PROGRESS_LEVEL,
                csr.LAST_SESSION,
                c.CHILD_ID,
                c.NAME AS CHILD_NAME,
                c.DATE_OF_BIRTH,
                c.MEDICAL_INFO.DIAGNOSIS_TYPE AS DIAGNOSIS_TYPE,
                os.SERVICE_NAME
             FROM SERVICE_ASSIGNMENT sa
             JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
             JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
             JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
             WHERE sa.PROVIDER_ID = :employeeId
             ORDER BY sa.ASSIGNMENT_DATE DESC`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({
            profile: profileResult.rows[0],
            stats: statsResult.rows[0],
            schedule: scheduleResult.rows,
            assignments: assignmentsResult.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load service provider dashboard." });
    } finally {
        if (connection) await connection.close();
    }
});


// Lightweight notifications are derived from existing workflow statuses.
// No NOTIFICATION table is required: pending CHILD_SERVICE_RECORD rows notify HR,
// and pending SERVICE_ASSIGNMENT rows notify the selected provider.

app.get("/api/providers/:employeeId/notifications", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) return res.status(400).json({ error: "Invalid employee id." });

    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `SELECT sa.ASSIGNMENT_ID, sa.RECORD_ID,
                    TO_CHAR(sa.ASSIGNMENT_DATE, 'YYYY-MM-DD') AS ASSIGNMENT_DATE,
                    c.CHILD_ID, c.NAME AS CHILD_NAME,
                    os.ORG_SER_ID, os.SERVICE_NAME, o.NAME AS ORGANISATION_NAME
               FROM SERVICE_ASSIGNMENT sa
               JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
               JOIN ORGANISATION o ON o.ORG_ID = os.ORG_ID
              WHERE sa.PROVIDER_ID = :employeeId
                AND UPPER(NVL(sa.STATUS, 'Pending')) = 'PENDING'
              ORDER BY sa.ASSIGNMENT_ID DESC`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const notifications = result.rows.map((row) => ({
            id: `assignment-${row.ASSIGNMENT_ID}`,
            type: "ASSIGNMENT",
            assignmentId: Number(row.ASSIGNMENT_ID),
            recordId: Number(row.RECORD_ID),
            childId: Number(row.CHILD_ID),
            childName: row.CHILD_NAME,
            serviceId: Number(row.ORG_SER_ID),
            serviceName: row.SERVICE_NAME,
            organisation: row.ORGANISATION_NAME,
            assignmentDate: row.ASSIGNMENT_DATE,
            title: "New child assignment",
            message: `${row.CHILD_NAME} was assigned to you for ${row.SERVICE_NAME}.`
        }));

        res.json({ count: notifications.length, notifications });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load provider notifications." });
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/providers/:employeeId/assignments/:assignmentId/respond", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    const assignmentId = Number(req.params.assignmentId);
    const action = cleanText(req.body?.action, 20).toUpperCase();
    if (![employeeId, assignmentId].every(Number.isFinite)) return res.status(400).json({ error: "Invalid provider or assignment id." });
    if (!["ACCEPT", "DECLINE"].includes(action)) return res.status(400).json({ error: "Action must be Accept or Decline." });

    let connection;
    try {
        connection = await getConnection();
        const assignmentResult = await connection.execute(
            `SELECT sa.ASSIGNMENT_ID, sa.RECORD_ID, sa.STATUS,
                    csr.ORG_SER_ID, c.PARENT_ID, os.FEE
               FROM SERVICE_ASSIGNMENT sa
               JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
               JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sa.PROVIDER_ID
              WHERE sa.ASSIGNMENT_ID = :assignmentId
                AND sa.PROVIDER_ID = :employeeId
                AND UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'`,
            { assignmentId, employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!assignmentResult.rows.length) return res.status(404).json({ error: "Assignment not found." });

        const assignment = assignmentResult.rows[0];
        if (String(assignment.STATUS || "Pending").toUpperCase() !== "PENDING") {
            return res.status(409).json({ error: "This assignment has already been responded to." });
        }

        if (action === "DECLINE") {
            await connection.execute(
                `UPDATE SERVICE_ASSIGNMENT SET STATUS = 'Declined' WHERE ASSIGNMENT_ID = :assignmentId`,
                { assignmentId }
            );
            await connection.commit();
            return res.json({ message: "Assignment declined. HR has been notified to reassign the service.", status: "Declined" });
        }

        await connection.execute(
            `UPDATE SERVICE_ASSIGNMENT SET STATUS = 'Active' WHERE ASSIGNMENT_ID = :assignmentId`,
            { assignmentId }
        );

        const paidResult = await connection.execute(
            `SELECT COUNT(*) AS PAID_COUNT
               FROM PAYS py
               JOIN PAYMENT p ON p.PAYMENT_ID = py.PAYMENT_ID
              WHERE py.RECORD_ID = :recordId
                AND UPPER(NVL(p.STATUS, 'Pending')) = 'PAID'`,
            { recordId: assignment.RECORD_ID },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        const hasPaidPayment = Number(paidResult.rows[0].PAID_COUNT || 0) > 0;
        const fee = assignment.FEE == null ? 0 : Number(assignment.FEE);
        let paymentCreated = false;

        if (fee > 0 && !hasPaidPayment) {
            const existingPayment = await connection.execute(
                `SELECT COUNT(*) AS PAYMENT_COUNT
                   FROM PAYS
                  WHERE RECORD_ID = :recordId`,
                { recordId: assignment.RECORD_ID },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            if (Number(existingPayment.rows[0].PAYMENT_COUNT || 0) === 0) {
                const paymentId = await nextNumericId(connection, "PAYMENT", "PAYMENT_ID");
                await connection.execute(
                    `INSERT INTO PAYMENT (PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
                     VALUES (:paymentId, :serviceId, :amount, NULL, NULL, 'Pending')`,
                    { paymentId, serviceId: assignment.ORG_SER_ID, amount: fee }
                );
                await connection.execute(
                    `INSERT INTO PAYS (PAYMENT_ID, PARENT_ID, RECORD_ID)
                     VALUES (:paymentId, :parentId, :recordId)`,
                    { paymentId, parentId: assignment.PARENT_ID, recordId: assignment.RECORD_ID }
                );
                paymentCreated = true;
            }
        }

        if (fee <= 0 || hasPaidPayment) {
            await connection.execute(
                `UPDATE CHILD_SERVICE_RECORD SET STATUS = 'Active' WHERE RECORD_ID = :recordId`,
                { recordId: assignment.RECORD_ID }
            );
        } else {
            await connection.execute(
                `UPDATE CHILD_SERVICE_RECORD SET STATUS = 'Pending' WHERE RECORD_ID = :recordId`,
                { recordId: assignment.RECORD_ID }
            );
        }

        await connection.commit();
        res.json({
            message: fee > 0 && !hasPaidPayment
                ? "Assignment accepted. The pending charge is visible to the parent and awaits employee confirmation after payment."
                : "Assignment accepted. The service is now active.",
            status: "Active",
            paymentCreated,
            paymentRequired: fee > 0 && !hasPaidPayment
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to respond to assignment.");
    } finally {
        if (connection) await connection.close();
    }
});

app.get("/api/providers/:employeeId/children", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) {
        return res.status(400).json({ error: "Invalid employee id." });
    }

    let connection;

    try {
        connection = await getConnection();

        const providerResult = await connection.execute(
            `SELECT sp.PROVIDER_ID
               FROM SERVICE_PROVIDER sp
              WHERE sp.PROVIDER_ID = :employeeId`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!providerResult.rows.length) {
            return res.status(404).json({ error: "Service provider not found." });
        }

        const childrenResult = await connection.execute(
            `SELECT
                sa.ASSIGNMENT_ID,
                sa.ASSIGNMENT_DATE,
                CASE
                    WHEN UPPER(NVL(csr.STATUS, 'Pending')) IN ('COMPLETED', 'INACTIVE') THEN csr.STATUS
                    ELSE sa.STATUS
                END AS ASSIGNMENT_STATUS,
                CASE
                    WHEN UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'
                     AND UPPER(NVL(sa.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED')
                     AND UPPER(NVL(csr.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED')
                     AND sa.ASSIGNMENT_ID = (
                         SELECT MAX(current_sa.ASSIGNMENT_ID)
                           FROM SERVICE_ASSIGNMENT current_sa
                          WHERE current_sa.RECORD_ID = sa.RECORD_ID
                     )
                    THEN 1 ELSE 0
                END AS CAN_EDIT_MEDICAL,
                CASE
                    WHEN UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'
                     AND UPPER(NVL(sa.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED')
                     AND UPPER(NVL(csr.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED')
                     AND sa.ASSIGNMENT_ID = (
                         SELECT MAX(current_sa.ASSIGNMENT_ID)
                           FROM SERVICE_ASSIGNMENT current_sa
                          WHERE current_sa.RECORD_ID = sa.RECORD_ID
                     )
                    THEN 1 ELSE 0
                END AS CAN_EDIT_PROGRESS,
                csr.RECORD_ID,
                csr.ASSESSMENT_SUMMARY,
                csr.SERVICE_GOAL,
                csr.PROGRESS_LEVEL,
                CASE
                    WHEN UPPER(NVL(sa.STATUS, 'Pending')) = 'COMPLETED'
                      OR UPPER(NVL(csr.STATUS, 'Pending')) = 'COMPLETED'
                    THEN 'Completed'
                    ELSE csr.STATUS
                END AS RECORD_STATUS,
                csr.LAST_SESSION,
                c.CHILD_ID,
                c.NAME AS CHILD_NAME,
                c.MEDICAL_INFO.BLOOD_GROUP AS BLOOD_GROUP,
                c.DATE_OF_BIRTH,
                c.GENDER,
                c.MEDICAL_INFO.DIAGNOSIS_TYPE AS DIAGNOSIS_TYPE,
                c.COMMUNICATION_LEVEL,
                c.SEVERITY_LEVEL,
                c.MEDICAL_INFO.MEDICAL_HISTORY AS MEDICAL_HISTORY,
                c.SPECIAL_NEED,
                c.STATUS AS CHILD_STATUS,
                os.ORG_SER_ID,
                os.SERVICE_NAME,
                os.DESCRIPTION AS SERVICE_DESCRIPTION,
                os.DURATION,
                os.AGE_GROUP,
                o.NAME AS ORGANISATION_NAME,
                (SELECT COUNT(*)
                   FROM ATTENDANCE a
                  WHERE a.RECORD_ID = csr.RECORD_ID) AS ATTENDANCE_COUNT
             FROM SERVICE_ASSIGNMENT sa
             JOIN CHILD_SERVICE_RECORD csr
               ON csr.RECORD_ID = sa.RECORD_ID
             JOIN CHILD_PROFILE c
               ON c.CHILD_ID = csr.CHILD_ID
             JOIN ORGANISATION_SERVICE os
               ON os.ORG_SER_ID = csr.ORG_SER_ID
             JOIN ORGANISATION o
               ON o.ORG_ID = os.ORG_ID
             JOIN EMPLOYEE e
               ON e.EMPLOYEE_ID = sa.PROVIDER_ID
             WHERE sa.PROVIDER_ID = :employeeId
             ORDER BY
               CASE WHEN UPPER(sa.STATUS) = 'ACTIVE' THEN 0 ELSE 1 END,
               sa.ASSIGNMENT_DATE DESC,
               sa.ASSIGNMENT_ID DESC`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({ children: childrenResult.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load assigned children." });
    } finally {
        if (connection) await connection.close();
    }
});


// Service Provider attendance workspace: read, create and edit real ATTENDANCE rows.
app.get("/api/providers/:employeeId/attendance", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) {
        return res.status(400).json({ error: "Invalid employee id." });
    }

    let connection;

    try {
        connection = await getConnection();

        const providerResult = await connection.execute(
            `SELECT PROVIDER_ID
               FROM SERVICE_PROVIDER
              WHERE PROVIDER_ID = :employeeId`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!providerResult.rows.length) {
            return res.status(404).json({ error: "Service provider not found." });
        }

        const assignedRecordsResult = await connection.execute(
            `SELECT
                sa.ASSIGNMENT_ID,
                sa.STATUS AS ASSIGNMENT_STATUS,
                sa.ASSIGNMENT_DATE,
                csr.RECORD_ID,
                csr.STATUS AS RECORD_STATUS,
                c.CHILD_ID,
                c.NAME AS CHILD_NAME,
                os.SERVICE_NAME
             FROM SERVICE_ASSIGNMENT sa
             JOIN CHILD_SERVICE_RECORD csr
               ON csr.RECORD_ID = sa.RECORD_ID
             JOIN CHILD_PROFILE c
               ON c.CHILD_ID = csr.CHILD_ID
             JOIN ORGANISATION_SERVICE os
               ON os.ORG_SER_ID = csr.ORG_SER_ID
             WHERE sa.PROVIDER_ID = :employeeId
               AND UPPER(NVL(sa.STATUS, 'Pending')) = 'ACTIVE'
               AND UPPER(NVL(csr.STATUS, 'Pending')) = 'ACTIVE'
             ORDER BY c.NAME, os.SERVICE_NAME`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const attendanceResult = await connection.execute(
            `SELECT
                a.RECORD_ID,
                TO_CHAR(a.SESSION_DATE, 'YYYY-MM-DD') AS SESSION_DATE,
                a.STATUS,
                c.CHILD_ID,
                c.NAME AS CHILD_NAME,
                os.SERVICE_NAME
             FROM ATTENDANCE a
             JOIN CHILD_SERVICE_RECORD csr
               ON csr.RECORD_ID = a.RECORD_ID
             JOIN CHILD_PROFILE c
               ON c.CHILD_ID = csr.CHILD_ID
             JOIN ORGANISATION_SERVICE os
               ON os.ORG_SER_ID = csr.ORG_SER_ID
             WHERE EXISTS (
                 SELECT 1
                   FROM SERVICE_ASSIGNMENT sa
                  WHERE sa.RECORD_ID = a.RECORD_ID
                    AND sa.PROVIDER_ID = :employeeId
             )
             ORDER BY a.SESSION_DATE DESC, c.NAME, os.SERVICE_NAME`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({
            assignedRecords: assignedRecordsResult.rows,
            attendance: attendanceResult.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load attendance records." });
    } finally {
        if (connection) await connection.close();
    }
});

function normalizeAttendanceInput(body) {
    const recordId = Number(body?.recordId);
    const sessionDate = String(body?.sessionDate || "").trim();
    const rawStatus = String(body?.status || "").trim().toUpperCase();
    const allowedStatuses = {
        PRESENT: "Present",
        ABSENT: "Absent",
        LATE: "Late"
    };

    if (!Number.isFinite(recordId)) {
        return { error: "A valid service record is required." };
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
        return { error: "Session date must use YYYY-MM-DD format." };
    }

    const [year, month, day] = sessionDate.split("-").map(Number);
    const parsedDate = new Date(Date.UTC(year, month - 1, day));
    if (
        parsedDate.getUTCFullYear() !== year ||
        parsedDate.getUTCMonth() !== month - 1 ||
        parsedDate.getUTCDate() !== day
    ) {
        return { error: "Session date is invalid." };
    }

    if (!allowedStatuses[rawStatus]) {
        return { error: "Attendance status must be Present, Absent or Late." };
    }

    return {
        recordId,
        sessionDate,
        status: allowedStatuses[rawStatus]
    };
}

async function providerOwnsRecord(connection, employeeId, recordId) {
    const result = await connection.execute(
        `SELECT ASSIGNMENT_ID
           FROM SERVICE_ASSIGNMENT
          WHERE PROVIDER_ID = :employeeId
            AND RECORD_ID = :recordId`,
        { employeeId, recordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    return result.rows.length > 0;
}

async function providerCanUpdateRecord(connection, employeeId, recordId) {
    const result = await connection.execute(
        `SELECT sa.ASSIGNMENT_ID
           FROM SERVICE_ASSIGNMENT sa
           JOIN SERVICE_PROVIDER sp ON sp.PROVIDER_ID = sa.PROVIDER_ID
           JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sp.PROVIDER_ID
           JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
          WHERE sa.PROVIDER_ID = :employeeId
            AND sa.RECORD_ID = :recordId
            AND sa.ASSIGNMENT_ID = (
                SELECT MAX(current_sa.ASSIGNMENT_ID)
                  FROM SERVICE_ASSIGNMENT current_sa
                 WHERE current_sa.RECORD_ID = sa.RECORD_ID
            )
            AND UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'
            AND UPPER(NVL(sa.STATUS, 'Pending')) = 'ACTIVE'
            AND UPPER(NVL(csr.STATUS, 'Pending')) = 'ACTIVE'`,
        { employeeId, recordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows.length > 0;
}

// Progress corrections have a slightly wider permission than attendance.
// The latest provider may correct the final assessment/goal/progress after completion,
// but a completed service cannot be reopened or have new attendance recorded.
async function providerCanUpdateProgressRecord(connection, employeeId, recordId) {
    const result = await connection.execute(
        `SELECT sa.ASSIGNMENT_ID,
                sa.STATUS AS ASSIGNMENT_STATUS,
                csr.STATUS AS RECORD_STATUS
           FROM SERVICE_ASSIGNMENT sa
           JOIN SERVICE_PROVIDER sp ON sp.PROVIDER_ID = sa.PROVIDER_ID
           JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sp.PROVIDER_ID
           JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
          WHERE sa.PROVIDER_ID = :employeeId
            AND sa.RECORD_ID = :recordId
            AND sa.ASSIGNMENT_ID = (
                SELECT MAX(current_sa.ASSIGNMENT_ID)
                  FROM SERVICE_ASSIGNMENT current_sa
                 WHERE current_sa.RECORD_ID = sa.RECORD_ID
            )
            AND UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'
            AND UPPER(NVL(sa.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED')
            AND UPPER(NVL(csr.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED')`,
        { employeeId, recordId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    return result.rows[0] || null;
}

async function syncLastSessionFromAttendance(connection, recordId) {
    await connection.execute(
        `UPDATE CHILD_SERVICE_RECORD csr
            SET LAST_SESSION = (
                SELECT MAX(a.SESSION_DATE)
                  FROM ATTENDANCE a
                 WHERE a.RECORD_ID = csr.RECORD_ID
            )
          WHERE csr.RECORD_ID = :recordId`,
        { recordId }
    );
}

app.post("/api/providers/:employeeId/attendance", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) {
        return res.status(400).json({ error: "Invalid employee id." });
    }

    const input = normalizeAttendanceInput(req.body);
    if (input.error) {
        return res.status(400).json({ error: input.error });
    }

    let connection;

    try {
        connection = await getConnection();

        if (!(await providerCanUpdateRecord(connection, employeeId, input.recordId))) {
            return res.status(403).json({ error: "Only an active provider assignment can update this service record." });
        }

        const duplicateResult = await connection.execute(
            `SELECT COUNT(*) AS RECORD_COUNT
               FROM ATTENDANCE
              WHERE RECORD_ID = :recordId
                AND SESSION_DATE = TO_DATE(:sessionDate, 'YYYY-MM-DD')`,
            { recordId: input.recordId, sessionDate: input.sessionDate },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (duplicateResult.rows[0].RECORD_COUNT > 0) {
            return res.status(409).json({
                error: "Attendance is already recorded for this child, service and date. Use Edit instead."
            });
        }

        await connection.execute(
            `INSERT INTO ATTENDANCE (RECORD_ID, SESSION_DATE, STATUS)
             VALUES (:recordId, TO_DATE(:sessionDate, 'YYYY-MM-DD'), :status)`,
            {
                recordId: input.recordId,
                sessionDate: input.sessionDate,
                status: input.status
            }
        );
        await syncLastSessionFromAttendance(connection, input.recordId);

        await connection.commit();

        res.status(201).json({
            message: "Attendance recorded successfully.",
            attendance: {
                RECORD_ID: input.recordId,
                SESSION_DATE: input.sessionDate,
                STATUS: input.status
            }
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to record attendance.");
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/providers/:employeeId/attendance", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) {
        return res.status(400).json({ error: "Invalid employee id." });
    }

    const input = normalizeAttendanceInput(req.body);
    if (input.error) {
        return res.status(400).json({ error: input.error });
    }

    let connection;

    try {
        connection = await getConnection();

        if (!(await providerCanUpdateRecord(connection, employeeId, input.recordId))) {
            return res.status(403).json({ error: "Only an active provider assignment can update this service record." });
        }

        const result = await connection.execute(
            `UPDATE ATTENDANCE
                SET STATUS = :status
              WHERE RECORD_ID = :recordId
                AND SESSION_DATE = TO_DATE(:sessionDate, 'YYYY-MM-DD')`,
            {
                status: input.status,
                recordId: input.recordId,
                sessionDate: input.sessionDate
            }
        );

        if (!result.rowsAffected) {
            return res.status(404).json({ error: "Attendance record not found." });
        }
        await syncLastSessionFromAttendance(connection, input.recordId);

        await connection.commit();

        res.json({
            message: "Attendance updated successfully.",
            attendance: {
                RECORD_ID: input.recordId,
                SESSION_DATE: input.sessionDate,
                STATUS: input.status
            }
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update attendance.");
    } finally {
        if (connection) await connection.close();
    }
});



// Service Provider progress workspace: read and update CHILD_SERVICE_RECORD rows assigned to the provider.
app.get("/api/providers/:employeeId/progress", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) {
        return res.status(400).json({ error: "Invalid employee id." });
    }

    let connection;

    try {
        connection = await getConnection();

        const providerResult = await connection.execute(
            `SELECT PROVIDER_ID
               FROM SERVICE_PROVIDER
              WHERE PROVIDER_ID = :employeeId`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!providerResult.rows.length) {
            return res.status(404).json({ error: "Service provider not found." });
        }

        const progressResult = await connection.execute(
            `SELECT
                sa.ASSIGNMENT_ID,
                sa.ASSIGNMENT_DATE,
                sa.STATUS AS ASSIGNMENT_STATUS,
                csr.RECORD_ID,
                csr.ASSESSMENT_SUMMARY,
                csr.SERVICE_GOAL,
                csr.PROGRESS_LEVEL,
                CASE
                    WHEN UPPER(NVL(sa.STATUS, 'Pending')) = 'COMPLETED'
                      OR UPPER(NVL(csr.STATUS, 'Pending')) = 'COMPLETED'
                    THEN 'Completed'
                    ELSE csr.STATUS
                END AS RECORD_STATUS,
                TO_CHAR(csr.LAST_SESSION, 'YYYY-MM-DD') AS LAST_SESSION,
                c.CHILD_ID,
                c.NAME AS CHILD_NAME,
                c.MEDICAL_INFO.DIAGNOSIS_TYPE AS DIAGNOSIS_TYPE,
                c.SEVERITY_LEVEL,
                os.ORG_SER_ID,
                os.SERVICE_NAME,
                o.NAME AS ORGANISATION_NAME,
                CASE
                    WHEN UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'
                     AND UPPER(NVL(sa.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED')
                     AND UPPER(NVL(csr.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED')
                     AND sa.ASSIGNMENT_ID = (
                         SELECT MAX(current_sa.ASSIGNMENT_ID)
                           FROM SERVICE_ASSIGNMENT current_sa
                          WHERE current_sa.RECORD_ID = sa.RECORD_ID
                     )
                    THEN 1 ELSE 0
                END AS CAN_EDIT,
                (SELECT COUNT(*)
                   FROM ATTENDANCE a
                  WHERE a.RECORD_ID = csr.RECORD_ID) AS SESSION_COUNT,
                (SELECT COUNT(*)
                   FROM ATTENDANCE a
                  WHERE a.RECORD_ID = csr.RECORD_ID
                    AND UPPER(a.STATUS) = 'PRESENT') AS PRESENT_COUNT
             FROM SERVICE_ASSIGNMENT sa
             JOIN CHILD_SERVICE_RECORD csr
               ON csr.RECORD_ID = sa.RECORD_ID
             JOIN CHILD_PROFILE c
               ON c.CHILD_ID = csr.CHILD_ID
             JOIN ORGANISATION_SERVICE os
               ON os.ORG_SER_ID = csr.ORG_SER_ID
             JOIN ORGANISATION o
               ON o.ORG_ID = os.ORG_ID
             JOIN EMPLOYEE e
               ON e.EMPLOYEE_ID = sa.PROVIDER_ID
             WHERE sa.PROVIDER_ID = :employeeId
               AND sa.ASSIGNMENT_ID = (
                   SELECT MAX(provider_sa.ASSIGNMENT_ID)
                     FROM SERVICE_ASSIGNMENT provider_sa
                    WHERE provider_sa.PROVIDER_ID = sa.PROVIDER_ID
                      AND provider_sa.RECORD_ID = sa.RECORD_ID
               )
               AND UPPER(NVL(sa.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED', 'INACTIVE')
               AND UPPER(NVL(csr.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED', 'INACTIVE')
             ORDER BY c.NAME,
                      CASE UPPER(NVL(csr.STATUS, 'Pending'))
                          WHEN 'ACTIVE' THEN 0
                          WHEN 'COMPLETED' THEN 1
                          ELSE 2
                      END,
                      os.SERVICE_NAME`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({ progressRecords: progressResult.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load progress records." });
    } finally {
        if (connection) await connection.close();
    }
});

function normalizeProgressInput(body) {
    const recordId = Number(body?.recordId);
    const assessmentSummary = body?.assessmentSummary == null ? "" : String(body.assessmentSummary).trim();
    const serviceGoal = body?.serviceGoal == null ? "" : String(body.serviceGoal).trim();
    const progressLevel = body?.progressLevel == null ? "" : String(body.progressLevel).trim();
    const status = body?.status == null ? "" : String(body.status).trim();
    const allowedProgressLevels = {
        "NOT STARTED": "Not Started",
        BEGINNING: "Beginning",
        DEVELOPING: "Developing",
        IMPROVING: "Improving",
        ACHIEVED: "Achieved"
    };
    const allowedStatuses = {
        ACTIVE: "Active",
        COMPLETED: "Completed",
        INACTIVE: "Inactive"
    };

    if (!Number.isFinite(recordId)) {
        return { error: "A valid service record is required." };
    }
    if (assessmentSummary.length > 500) {
        return { error: "Assessment summary cannot exceed 500 characters." };
    }
    if (serviceGoal.length > 300) {
        return { error: "Service goal cannot exceed 300 characters." };
    }
    if (progressLevel.length > 50) {
        return { error: "Progress level cannot exceed 50 characters." };
    }
    if (progressLevel && !allowedProgressLevels[progressLevel.toUpperCase()]) {
        return { error: "Progress level must be Not Started, Beginning, Developing, Improving or Achieved." };
    }
    if (status.length > 30) {
        return { error: "Record status cannot exceed 30 characters." };
    }
    if (!allowedStatuses[status.toUpperCase()]) {
        return { error: "Record status must be Active, Completed or Inactive." };
    }

    const normalizedStatus = allowedStatuses[status.toUpperCase()];
    const normalizedProgress = allowedProgressLevels[progressLevel.toUpperCase()] || null;

    return {
        recordId,
        assessmentSummary: assessmentSummary || null,
        serviceGoal: serviceGoal || null,
        progressLevel: normalizedProgress,
        status: normalizedStatus
    };
}

app.put("/api/providers/:employeeId/progress/:recordId", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    const routeRecordId = Number(req.params.recordId);

    if (!Number.isFinite(employeeId)) {
        return res.status(400).json({ error: "Invalid employee id." });
    }
    if (!Number.isFinite(routeRecordId)) {
        return res.status(400).json({ error: "Invalid service record id." });
    }

    const input = normalizeProgressInput({ ...req.body, recordId: routeRecordId });
    if (input.error) {
        return res.status(400).json({ error: input.error });
    }

    let connection;

    try {
        connection = await getConnection();

        const progressPermission = await providerCanUpdateProgressRecord(connection, employeeId, input.recordId);
        if (!progressPermission) {
            return res.status(403).json({ error: "Only the latest active or completed provider assignment can update this progress record." });
        }

        const assignmentStatus = String(progressPermission.ASSIGNMENT_STATUS || "").toUpperCase();
        const recordStatus = String(progressPermission.RECORD_STATUS || "").toUpperCase();
        const completedWorkflow = assignmentStatus === "COMPLETED" || recordStatus === "COMPLETED";
        if (completedWorkflow && input.status !== "Completed") {
            return res.status(409).json({
                error: "A completed service cannot be reopened or made inactive from Progress. You may only correct its final assessment, service goal and progress level."
            });
        }

        const result = await connection.execute(
            `UPDATE CHILD_SERVICE_RECORD
                SET ASSESSMENT_SUMMARY = :assessmentSummary,
                    SERVICE_GOAL = :serviceGoal,
                    PROGRESS_LEVEL = :progressLevel,
                    STATUS = :status
              WHERE RECORD_ID = :recordId`,
            {
                assessmentSummary: input.assessmentSummary,
                serviceGoal: input.serviceGoal,
                progressLevel: input.progressLevel,
                status: input.status,
                recordId: input.recordId
            }
        );

        if (!result.rowsAffected) {
            return res.status(404).json({ error: "Service record not found." });
        }

        if (["Completed", "Inactive"].includes(input.status)) {
            await connection.execute(
                `UPDATE SERVICE_ASSIGNMENT
                    SET STATUS = :status
                  WHERE PROVIDER_ID = :employeeId
                    AND RECORD_ID = :recordId
                    AND UPPER(NVL(STATUS, 'Pending')) = 'ACTIVE'
                    AND ASSIGNMENT_ID = (
                        SELECT MAX(current_sa.ASSIGNMENT_ID)
                          FROM SERVICE_ASSIGNMENT current_sa
                         WHERE current_sa.RECORD_ID = :recordId
                    )`,
                {
                    status: input.status,
                    employeeId,
                    recordId: input.recordId
                }
            );
        }

        await connection.commit();

        res.json({
            message: completedWorkflow
                ? "Final progress updated. The service remains Completed."
                : input.status === "Completed"
                    ? "Progress saved. The service and provider assignment are now Completed."
                    : input.status === "Inactive"
                        ? "Progress saved. The service and provider assignment are now Inactive."
                        : "Progress record updated successfully.",
            record: {
                RECORD_ID: input.recordId,
                ASSESSMENT_SUMMARY: input.assessmentSummary,
                SERVICE_GOAL: input.serviceGoal,
                PROGRESS_LEVEL: input.progressLevel,
                RECORD_STATUS: input.status
            }
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update progress record.");
    } finally {
        if (connection) await connection.close();
    }
});


// -----------------------------------------------------------------------------
// Remaining Employee Portal functionality
// These routes use the existing AURA tables only. No DBMS-specific objects
// (triggers, views, procedures, sequences, extra constraints) are required.
// -----------------------------------------------------------------------------

// Provider: full weekly schedule.
app.get("/api/providers/:employeeId/schedule", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) return res.status(400).json({ error: "Invalid employee id." });

    let connection;
    try {
        connection = await getConnection();
        const provider = await connection.execute(
            `SELECT sp.PROVIDER_ID, u.NAME, sp.SPECIALIZATION, o.NAME AS ORGANISATION_NAME
               FROM SERVICE_PROVIDER sp
               JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sp.PROVIDER_ID
               JOIN APP_USER u ON u.USER_ID = sp.PROVIDER_ID
               LEFT JOIN ORGANISATION o ON o.ORG_ID = e.ORG_ID
              WHERE sp.PROVIDER_ID = :employeeId`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!provider.rows.length) return res.status(404).json({ error: "Service provider not found." });

        const result = await connection.execute(
            `SELECT s.SCH_ID, s.AVAILABLE_DAY, s.START_TIME, s.END_TIME, s.STATUS,
                    os.ORG_SER_ID, os.SERVICE_NAME, os.DURATION, os.AGE_GROUP,
                    o.NAME AS ORGANISATION_NAME
               FROM SCHEDULE s
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = s.ORG_SER_ID
               JOIN ORGANISATION o ON o.ORG_ID = os.ORG_ID
              WHERE s.PROVIDER_ID = :employeeId
              ORDER BY DECODE(UPPER(s.AVAILABLE_DAY),
                       'SATURDAY',1,'SUNDAY',2,'MONDAY',3,'TUESDAY',4,'WEDNESDAY',5,'THURSDAY',6,'FRIDAY',7,8),
                       s.START_TIME, s.SCH_ID`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({ provider: provider.rows[0], schedule: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load provider schedule." });
    } finally {
        if (connection) await connection.close();
    }
});

// Shared employee profile. Role-specific fields are read-only here; HR pages manage them.

// Update child medical assessment (Provider)
app.put("/api/providers/:employeeId/children/:childId/medical", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    const childId = Number(req.params.childId);

    if (!Number.isFinite(employeeId) || !Number.isFinite(childId)) {
        return res.status(400).json({ error: "Invalid provider or child id." });
    }
    const input = normalizeMedicalAssessment(req.body);
    if (input.error) return res.status(400).json({ error: input.error });

    let connection;
    try {
        connection = await getConnection();

        const assignment = await connection.execute(
            `SELECT sa.ASSIGNMENT_ID,
                    sa.STATUS AS ASSIGNMENT_STATUS,
                    csr.STATUS AS RECORD_STATUS
               FROM SERVICE_ASSIGNMENT sa
               JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
               JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sa.PROVIDER_ID
              WHERE sa.PROVIDER_ID = :employeeId
                AND csr.CHILD_ID = :childId
                AND sa.ASSIGNMENT_ID = (
                    SELECT MAX(current_sa.ASSIGNMENT_ID)
                      FROM SERVICE_ASSIGNMENT current_sa
                     WHERE current_sa.RECORD_ID = sa.RECORD_ID
                )
                AND UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'
                AND UPPER(NVL(sa.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED')
                AND UPPER(NVL(csr.STATUS, 'Pending')) IN ('ACTIVE', 'COMPLETED')
                AND ROWNUM = 1`,
            { employeeId, childId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!assignment.rows.length) {
            return res.status(403).json({ error: "Only the latest active or completed provider assignment can update this child's medical assessment." });
        }

        const result = await connection.execute(
            `UPDATE CHILD_PROFILE c
                SET MEDICAL_INFO = MEDICAL_INFO_TYPE(
                        :diagnosisType,
                        c.MEDICAL_INFO.BLOOD_GROUP,
                        :medicalHistory
                    ),
                    SEVERITY_LEVEL = :severityLevel,
                    COMMUNICATION_LEVEL = :communicationType
              WHERE c.CHILD_ID = :childId`,
            { ...input, childId }
        );

        if (!result.rowsAffected) return res.status(404).json({ error: "Child profile not found." });
        await connection.commit();

        res.json({
            message: [assignment.rows[0].ASSIGNMENT_STATUS, assignment.rows[0].RECORD_STATUS]
                .some((status) => String(status || "").toUpperCase() === "COMPLETED")
                ? "Medical assessment corrected. The service remains Completed."
                : "Medical assessment updated."
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Could not update medical assessment.");
    } finally {
        if (connection) await connection.close();
    }
});
}

module.exports = registerRoutes;
