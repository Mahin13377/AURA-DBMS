//parentRoutes.js

// Parent registration/login
// notifications
// portal/dashboard data
// profile
// emergency contacts
// password
// children
// service requests
// payments
// referrals



function formatDate(dateValue) {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth()+1).padStart(2, "0")}/${d.getFullYear()}`;
}



const { getConnection, oracledb } = require("../db");
const {
    isValidAuraEmail, isValidAuraPhone, isValidAuraNid, isValidAuraGender,
    isValidAuraSeverity, isValidAuraBloodGroup, validDateText, isFutureDateText,
    sendWriteError, nextNumericId
} = require("../utils/common");
const {
    parentText, parentNumber, resolveLocationId, parentExists, childBelongsToParent,
    mapParent, mapChild
} = require("../utils/parentHelpers");

function registerRoutes(app) {
app.post("/api/parents/register", async (req, res) => {
    const name = parentText(req.body?.name, 100);
    const email = parentText(req.body?.email, 100).toLowerCase();
    const phone = parentText(req.body?.phone, 20) || null;
    const emergencyContact = parentText(req.body?.emergencyContact, 20);
    const nid = parentText(req.body?.nid, 20);
    const gender = parentText(req.body?.gender, 20) || null;
    const relationship = parentText(req.body?.relationship, 50) || null;
    const occupation = parentText(req.body?.occupation, 100) || null;
    const district = parentText(req.body?.district, 50);
    const area = parentText(req.body?.area, 200);
    const password = String(req.body?.password || "");

    if (!name || !email || !phone || !emergencyContact || !nid || !gender || !relationship || !password || !district || !area) {
        return res.status(400).json({ error: "Name, email, phone, emergency contact, NID, gender, relationship, district, area and password are required." });
    }
    if (!isValidAuraEmail(email)) {
        return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!isValidAuraPhone(phone)) {
        return res.status(400).json({ error: "Phone number must contain exactly 11 digits and start with 01." });
    }
    if (!isValidAuraPhone(emergencyContact)) {
        return res.status(400).json({ error: "Emergency contact must contain exactly 11 digits and start with 01." });
    }
    if (!isValidAuraNid(nid)) {
        return res.status(400).json({ error: "NID must contain exactly 10, 13, or 17 digits." });
    }
    if (!isValidAuraGender(gender)) {
        return res.status(400).json({ error: "Gender must be Male or Female." });
    }
    if (password.length < 5) {
        return res.status(400).json({ error: "Password must be at least 5 characters." });
    }

    let connection;
    try {
        connection = await getConnection();

        const duplicate = await connection.execute(
            `SELECT
                (SELECT COUNT(*) FROM APP_USER WHERE LOWER(EMAIL) = LOWER(:email)) AS EMAIL_COUNT,
                (SELECT COUNT(*) FROM PARENT WHERE NID = :nid) AS NID_COUNT
             FROM DUAL`,
            { email, nid },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (Number(duplicate.rows[0].EMAIL_COUNT) > 0) {
            return res.status(409).json({ error: "An account with this email already exists." });
        }
        if (Number(duplicate.rows[0].NID_COUNT) > 0) {
            return res.status(409).json({ error: "An account with this NID already exists." });
        }

        const userId = await nextNumericId(connection, "APP_USER", "USER_ID");
        const locationId = await resolveLocationId(connection, district, area);

        await connection.execute(
            `INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
             VALUES (:userId, :name, :email, :password, :phone)`,
            { userId, name, email, password, phone }
        );
        await connection.execute(
            `INSERT INTO PARENT (USER_ID, NID, GENDER, RELATIONSHIP_TO_CHILD, OCCUPATION, LOCATION_ID)
             VALUES (:userId, :nid, :gender, :relationship, :occupation, :locationId)`,
            { userId, nid, gender, relationship, occupation, locationId }
        );
        await connection.execute(
            `INSERT INTO PARENT_EMERGENCY_CONTACT (PARENT_ID, EMERGENCY_CONTACT)
             VALUES (:userId, :emergencyContact)`,
            { userId, emergencyContact }
        );
        await connection.commit();

        res.status(201).json({
            message: "Parent account created successfully.",
            parent: {
                userId, name, email, phone, nid, gender, relationship, occupation,
                locationId, district, area, emergencyContact, status: 'Active'
            },
            hasChild: false
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to create parent account.");
    } finally {
        if (connection) await connection.close();
    }
});

app.post("/api/parents/login", async (req, res) => {
    const identifier = parentText(req.body?.identifier || req.body?.name, 100);
    const password = String(req.body?.password || "");

    if (!identifier || !password) {
        return res.status(400).json({ error: "Parent name/email and password are required." });
    }

    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `SELECT u.USER_ID, u.NAME, u.EMAIL, u.PHONE,
                    p.NID, p.GENDER, p.RELATIONSHIP_TO_CHILD, p.OCCUPATION, p.LOCATION_ID,
                    NVL(p.STATUS, 'Active') AS PARENT_STATUS,
                    l.DISTRICT, l.AREA
               FROM APP_USER u
               JOIN PARENT p ON p.USER_ID = u.USER_ID
               LEFT JOIN LOCATION l ON l.LOCATION_ID = p.LOCATION_ID
              WHERE (LOWER(u.NAME) = LOWER(:identifier) OR LOWER(u.EMAIL) = LOWER(:identifier))
                AND u.PASSWORD = :password
                AND ROWNUM = 1`,
            { identifier, password },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!result.rows.length) {
            return res.status(401).json({ error: "Parent name/email or password is incorrect." });
        }

        const parent = mapParent(result.rows[0]);
        if (String(parent.status || 'Active').toUpperCase() !== 'ACTIVE') {
            return res.status(403).json({ error: 'This parent account has been deactivated. Please contact an administrator.' });
        }
        const childCount = await connection.execute(
            `SELECT COUNT(*) AS CHILD_COUNT FROM CHILD_PROFILE WHERE PARENT_ID = :parentId`,
            { parentId: parent.userId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({ parent, hasChild: Number(childCount.rows[0].CHILD_COUNT) > 0 });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Parent login failed." });
    } finally {
        if (connection) await connection.close();
    }
});

// Parent account status guard. It also blocks an already logged-in browser session
// immediately after an HR administrator deactivates the account.
app.use("/api/parents/:parentId", async (req, res, next) => {
    const parentId = Number(req.params.parentId);
    if (!Number.isFinite(parentId)) return next();

    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `SELECT NVL(STATUS, 'Active') AS STATUS
               FROM PARENT
              WHERE USER_ID = :parentId`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!result.rows.length) {
            return res.status(404).json({ error: "Parent account not found." });
        }
        if (String(result.rows[0].STATUS || "Active").toUpperCase() !== "ACTIVE") {
            return res.status(403).json({ error: "This parent account has been deactivated. Please contact an administrator." });
        }

        await connection.close();
        connection = null;
        return next();
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Failed to verify parent account status." });
    } finally {
        if (connection) await connection.close();
    }
});

// Parent notifications are derived from the existing service, assignment and payment
// records. No NOTIFICATION table is required: a new notification id appears whenever
// the current workflow state changes (HR assignment, provider response, payment, etc.).
app.get("/api/parents/:parentId/notifications", async (req, res) => {
    const parentId = Number(req.params.parentId);
    if (!Number.isFinite(parentId)) return res.status(400).json({ error: "Invalid parent id." });

    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `SELECT csr.RECORD_ID, csr.STATUS AS SERVICE_STATUS,
                    c.CHILD_ID, c.NAME AS CHILD_NAME,
                    os.ORG_SER_ID, os.SERVICE_NAME, os.FEE,
                    o.NAME AS ORGANISATION_NAME,
                    sa.ASSIGNMENT_ID, sa.STATUS AS ASSIGNMENT_STATUS,
                    provider_user.NAME AS PROVIDER_NAME,
                    pay.PAYMENT_ID, pay.AMOUNT, pay.STATUS AS PAYMENT_STATUS
               FROM CHILD_SERVICE_RECORD csr
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
               JOIN ORGANISATION o ON o.ORG_ID = os.ORG_ID
               LEFT JOIN (
                    SELECT RECORD_ID, MAX(ASSIGNMENT_ID) AS ASSIGNMENT_ID
                      FROM SERVICE_ASSIGNMENT
                     GROUP BY RECORD_ID
               ) latest_sa ON latest_sa.RECORD_ID = csr.RECORD_ID
               LEFT JOIN SERVICE_ASSIGNMENT sa
                 ON sa.RECORD_ID = latest_sa.RECORD_ID
                AND sa.ASSIGNMENT_ID = latest_sa.ASSIGNMENT_ID
               LEFT JOIN APP_USER provider_user ON provider_user.USER_ID = sa.PROVIDER_ID
               LEFT JOIN (
                    SELECT py.RECORD_ID, MAX(py.PAYMENT_ID) AS PAYMENT_ID
                      FROM PAYS py
                     WHERE py.PARENT_ID = :parentId
                     GROUP BY py.RECORD_ID
               ) latest_pay ON latest_pay.RECORD_ID = csr.RECORD_ID
               LEFT JOIN PAYMENT pay ON pay.PAYMENT_ID = latest_pay.PAYMENT_ID
              WHERE c.PARENT_ID = :parentId
              ORDER BY csr.RECORD_ID DESC`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const notifications = result.rows.map((row) => {
            const serviceStatus = String(row.SERVICE_STATUS || "Pending").toUpperCase();
            const assignmentStatus = String(row.ASSIGNMENT_STATUS || "").toUpperCase();
            const paymentStatus = String(row.PAYMENT_STATUS || "").toUpperCase();
            const childName = row.CHILD_NAME || "Your child";
            const serviceName = row.SERVICE_NAME || "service";
            const providerName = row.PROVIDER_NAME || "the assigned provider";
            const recordId = Number(row.RECORD_ID);
            const assignmentId = row.ASSIGNMENT_ID == null ? null : Number(row.ASSIGNMENT_ID);
            const paymentId = row.PAYMENT_ID == null ? null : Number(row.PAYMENT_ID);
            const amount = row.AMOUNT == null ? null : Number(row.AMOUNT);
            const base = {
                recordId,
                childId: Number(row.CHILD_ID),
                childName,
                serviceId: Number(row.ORG_SER_ID),
                serviceName,
                organisation: row.ORGANISATION_NAME,
                providerName: row.PROVIDER_NAME || null,
                assignmentId,
                paymentId
            };

            if (serviceStatus === "COMPLETED") {
                return {
                    ...base,
                    id: `parent-service-${recordId}-completed`,
                    type: "SERVICE_COMPLETED",
                    title: "Service completed",
                    message: `${childName}'s ${serviceName} has been marked completed.`,
                    target: "/progress"
                };
            }

            if (serviceStatus === "CANCELLED" || serviceStatus === "INACTIVE") {
                return {
                    ...base,
                    id: `parent-service-${recordId}-${serviceStatus.toLowerCase()}`,
                    type: "SERVICE_UPDATED",
                    title: "Service request updated",
                    message: `${childName}'s ${serviceName} is now ${String(row.SERVICE_STATUS || "updated").toLowerCase()}.`,
                    target: "/enrollments"
                };
            }

            if (serviceStatus === "ACTIVE") {
                return {
                    ...base,
                    id: `parent-service-${recordId}-active`,
                    type: "SERVICE_ACTIVE",
                    title: "Service is active",
                    message: paymentStatus === "PAID"
                        ? `Payment is confirmed and ${childName}'s ${serviceName} is now active with ${providerName}.`
                        : `${childName}'s ${serviceName} is now active with ${providerName}.`,
                    target: "/enrollments"
                };
            }

            if (assignmentStatus === "ACTIVE" && paymentStatus === "VERIFICATION PENDING") {
                return {
                    ...base,
                    id: `parent-payment-${paymentId || recordId}-verification-pending`,
                    type: "PAYMENT_SUBMITTED",
                    title: "Payment submitted",
                    message: `${childName}'s ${serviceName} payment is waiting for employee verification. The employee will record the actual payment method.`,
                    target: "/payments"
                };
            }

            if (assignmentStatus === "ACTIVE" && paymentStatus === "PENDING") {
                return {
                    ...base,
                    id: `parent-payment-${paymentId || recordId}-pending`,
                    type: "PAYMENT_DUE",
                    title: "Payment action required",
                    message: amount != null
                        ? `${providerName} accepted ${childName}'s ${serviceName}. Complete the ৳${amount.toLocaleString("en-BD")} payment and submit it for employee verification.`
                        : `${providerName} accepted ${childName}'s ${serviceName}. Complete the payment and submit it for employee verification.`,
                    target: "/payments"
                };
            }

            if (assignmentStatus === "ACTIVE") {
                return {
                    ...base,
                    id: `parent-assignment-${assignmentId || recordId}-accepted`,
                    type: "PROVIDER_ACCEPTED",
                    title: "Provider accepted assignment",
                    message: `${providerName} accepted ${childName}'s ${serviceName}.`,
                    target: "/enrollments"
                };
            }

            if (assignmentStatus === "PENDING") {
                return {
                    ...base,
                    id: `parent-assignment-${assignmentId || recordId}-pending`,
                    type: "PROVIDER_ASSIGNED",
                    title: "Service request approved",
                    message: `${providerName} has been assigned to ${childName}'s ${serviceName}. Waiting for the provider to accept.`,
                    target: "/enrollments"
                };
            }

            if (assignmentStatus === "DECLINED") {
                return {
                    ...base,
                    id: `parent-assignment-${assignmentId || recordId}-declined`,
                    type: "PROVIDER_DECLINED",
                    title: "Provider reassignment in progress",
                    message: `The previous provider declined ${childName}'s ${serviceName}. HR/Admin will assign another suitable provider.`,
                    target: "/enrollments"
                };
            }

            return {
                ...base,
                id: `parent-service-${recordId}-pending`,
                type: "SERVICE_PENDING",
                title: "Service request received",
                message: `${childName}'s ${serviceName} request is waiting for HR/Admin review.`,
                target: "/enrollments"
            };
        });

        res.json({ count: notifications.length, notifications });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load parent notifications." });
    } finally {
        if (connection) await connection.close();
    }
});

app.get("/api/parents/:parentId/portal", async (req, res) => {
    const parentId = Number(req.params.parentId);
    if (!Number.isFinite(parentId)) return res.status(400).json({ error: "Invalid parent id." });

    let connection;
    try {
        connection = await getConnection();

        const parentResult = await connection.execute(
            `SELECT u.USER_ID, u.NAME, u.EMAIL, u.PHONE,
                    p.NID, p.GENDER, p.RELATIONSHIP_TO_CHILD, p.OCCUPATION, p.LOCATION_ID,
                    NVL(p.STATUS, 'Active') AS PARENT_STATUS,
                    l.DISTRICT, l.AREA
               FROM APP_USER u
               JOIN PARENT p ON p.USER_ID = u.USER_ID
               LEFT JOIN LOCATION l ON l.LOCATION_ID = p.LOCATION_ID
              WHERE p.USER_ID = :parentId`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!parentResult.rows.length) {
            return res.status(404).json({ error: "Parent account not found." });
        }

        const emergencyContactsResult = await connection.execute(
            `SELECT EMERGENCY_CONTACT
               FROM PARENT_EMERGENCY_CONTACT
              WHERE PARENT_ID = :parentId
              ORDER BY EMERGENCY_CONTACT`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const childrenResult = await connection.execute(
            `SELECT CHILD_ID, PARENT_ID, NAME,
                    c.MEDICAL_INFO.BLOOD_GROUP AS BLOOD_GROUP,
                    TO_CHAR(DATE_OF_BIRTH, 'YYYY-MM-DD') AS DATE_OF_BIRTH,
                    GENDER, c.MEDICAL_INFO.DIAGNOSIS_TYPE AS DIAGNOSIS_TYPE,
                    COMMUNICATION_LEVEL, SEVERITY_LEVEL,
                    c.MEDICAL_INFO.MEDICAL_HISTORY AS MEDICAL_HISTORY,
                    SPECIAL_NEED, STATUS,
                    TO_CHAR(REGISTRATION_DATE, 'YYYY-MM-DD') AS REGISTRATION_DATE
               FROM CHILD_PROFILE c
              WHERE c.PARENT_ID = :parentId
              ORDER BY CASE WHEN UPPER(NVL(STATUS,'ACTIVE')) = 'ACTIVE' THEN 0 ELSE 1 END,
                       REGISTRATION_DATE, CHILD_ID`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const enrollmentResult = await connection.execute(
            `SELECT csr.RECORD_ID, csr.CHILD_ID, c.NAME AS CHILD_NAME,
                    csr.ORG_SER_ID, os.SERVICE_NAME, os.FEE, os.DURATION,
                    o.ORG_ID, o.NAME AS ORGANISATION_NAME,
                    csr.ASSESSMENT_SUMMARY, csr.SERVICE_GOAL, csr.PROGRESS_LEVEL,
                    csr.STATUS, TO_CHAR(csr.LAST_SESSION,'YYYY-MM-DD') AS LAST_SESSION,
                    sa.ASSIGNMENT_ID, sa.PROVIDER_ID, sa.STATUS AS ASSIGNMENT_STATUS,
                    u.NAME AS PROVIDER_NAME, sp.SPECIALIZATION,
                    sch.AVAILABLE_DAY, sch.START_TIME, sch.END_TIME,
                    (SELECT COUNT(*) FROM ATTENDANCE a WHERE a.RECORD_ID = csr.RECORD_ID) AS SESSION_COUNT,
                    (SELECT COUNT(*) FROM ATTENDANCE a WHERE a.RECORD_ID = csr.RECORD_ID AND UPPER(a.STATUS) = 'PRESENT') AS PRESENT_COUNT
               FROM CHILD_SERVICE_RECORD csr
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
               JOIN ORGANISATION o ON o.ORG_ID = os.ORG_ID
               LEFT JOIN (
                    SELECT RECORD_ID, MAX(ASSIGNMENT_ID) AS ASSIGNMENT_ID
                      FROM SERVICE_ASSIGNMENT
                     GROUP BY RECORD_ID
               ) latest_sa ON latest_sa.RECORD_ID = csr.RECORD_ID
               LEFT JOIN SERVICE_ASSIGNMENT sa
                 ON sa.RECORD_ID = latest_sa.RECORD_ID
                AND sa.ASSIGNMENT_ID = latest_sa.ASSIGNMENT_ID
               LEFT JOIN SERVICE_PROVIDER sp ON sp.PROVIDER_ID = sa.PROVIDER_ID
               LEFT JOIN APP_USER u ON u.USER_ID = sp.PROVIDER_ID
               LEFT JOIN (
                    SELECT PROVIDER_ID, ORG_SER_ID, MAX(SCH_ID) AS SCH_ID
                      FROM SCHEDULE
                     WHERE UPPER(NVL(STATUS,'ACTIVE')) = 'ACTIVE'
                     GROUP BY PROVIDER_ID, ORG_SER_ID
               ) latest_sch
                 ON latest_sch.PROVIDER_ID = sa.PROVIDER_ID
                AND latest_sch.ORG_SER_ID = csr.ORG_SER_ID
               LEFT JOIN SCHEDULE sch
                 ON sch.SCH_ID = latest_sch.SCH_ID
                AND sch.PROVIDER_ID = latest_sch.PROVIDER_ID
                AND sch.ORG_SER_ID = latest_sch.ORG_SER_ID
              WHERE c.PARENT_ID = :parentId
              ORDER BY CASE WHEN UPPER(NVL(csr.STATUS,'PENDING')) = 'ACTIVE' THEN 0
                            WHEN UPPER(NVL(csr.STATUS,'PENDING')) = 'PENDING' THEN 1 ELSE 2 END,
                       csr.LAST_SESSION DESC NULLS LAST, csr.RECORD_ID DESC`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const attendanceResult = await connection.execute(
            `SELECT a.RECORD_ID, TO_CHAR(a.SESSION_DATE,'YYYY-MM-DD') AS SESSION_DATE,
                    a.STATUS, c.CHILD_ID, c.NAME AS CHILD_NAME,
                    os.ORG_SER_ID, os.SERVICE_NAME, o.NAME AS ORGANISATION_NAME
               FROM ATTENDANCE a
               JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = a.RECORD_ID
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
               JOIN ORGANISATION o ON o.ORG_ID = os.ORG_ID
              WHERE c.PARENT_ID = :parentId
              ORDER BY a.SESSION_DATE DESC, a.RECORD_ID DESC`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const paymentResult = await connection.execute(
            `SELECT DISTINCT p.PAYMENT_ID, p.ORG_SER_ID, p.AMOUNT,
                    TO_CHAR(p.PAYMENT_DATE,'YYYY-MM-DD') AS PAYMENT_DATE,
                    p.METHOD, p.STATUS, os.SERVICE_NAME, o.NAME AS ORGANISATION_NAME,
                    py.RECORD_ID, c.NAME AS CHILD_NAME
               FROM PAYS py
               JOIN PAYMENT p ON p.PAYMENT_ID = py.PAYMENT_ID
               JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = py.RECORD_ID
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
               JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = p.ORG_SER_ID
               JOIN ORGANISATION o ON o.ORG_ID = os.ORG_ID
              WHERE py.PARENT_ID = :parentId
              ORDER BY PAYMENT_DATE DESC, p.PAYMENT_ID DESC`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const referralResult = await connection.execute(
            `SELECT r.REFERRAL_ID, r.CHILD_ID, c.NAME AS CHILD_NAME,
                    r.FROM_ORG_ID, fo.NAME AS FROM_ORGANISATION,
                    r.TO_ORG_ID, too.NAME AS TO_ORGANISATION,
                    r.HR_ID, TO_CHAR(r.REFERRAL_DATE,'YYYY-MM-DD') AS REFERRAL_DATE,
                    r.REASON, r.STATUS
               FROM REFERRAL r
               JOIN CHILD_PROFILE c ON c.CHILD_ID = r.CHILD_ID
               LEFT JOIN ORGANISATION fo ON fo.ORG_ID = r.FROM_ORG_ID
               LEFT JOIN ORGANISATION too ON too.ORG_ID = r.TO_ORG_ID
              WHERE c.PARENT_ID = :parentId
              ORDER BY r.REFERRAL_DATE DESC NULLS LAST, r.REFERRAL_ID DESC`,
            { parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const parent = mapParent(parentResult.rows[0]);
        const children = childrenResult.rows.map(mapChild);
        const enrollments = enrollmentResult.rows.map((row) => ({
            recordId: parentNumber(row.RECORD_ID),
            childId: parentNumber(row.CHILD_ID),
            childName: row.CHILD_NAME,
            serviceId: parentNumber(row.ORG_SER_ID),
            service: row.SERVICE_NAME,
            fee: row.FEE == null ? null : Number(row.FEE),
            duration: row.DURATION == null ? null : Number(row.DURATION),
            organisationId: parentNumber(row.ORG_ID),
            organisation: row.ORGANISATION_NAME,
            assessmentSummary: row.ASSESSMENT_SUMMARY,
            serviceGoal: row.SERVICE_GOAL,
            progressLevel: row.PROGRESS_LEVEL,
            status: row.STATUS,
            lastSession: row.LAST_SESSION,
            assignmentId: parentNumber(row.ASSIGNMENT_ID),
            providerId: parentNumber(row.PROVIDER_ID),
            therapist: row.PROVIDER_NAME,
            specialization: row.SPECIALIZATION,
            assignmentStatus: row.ASSIGNMENT_STATUS,
            schedule: row.AVAILABLE_DAY
                ? `${row.AVAILABLE_DAY}${row.START_TIME ? `, ${row.START_TIME}` : ""}${row.END_TIME ? ` - ${row.END_TIME}` : ""}`
                : null,
            sessionCount: Number(row.SESSION_COUNT || 0),
            presentCount: Number(row.PRESENT_COUNT || 0),
            attendance: `${Number(row.PRESENT_COUNT || 0)} / ${Number(row.SESSION_COUNT || 0)}`
        }));

        const attendance = attendanceResult.rows.map((row) => ({
            recordId: parentNumber(row.RECORD_ID),
            date: row.SESSION_DATE,
            status: row.STATUS,
            childId: parentNumber(row.CHILD_ID),
            childName: row.CHILD_NAME,
            serviceId: parentNumber(row.ORG_SER_ID),
            service: row.SERVICE_NAME,
            organisation: row.ORGANISATION_NAME
        }));

        const payments = paymentResult.rows.map((row) => ({
            id: parentNumber(row.PAYMENT_ID),
            serviceId: parentNumber(row.ORG_SER_ID),
            recordId: parentNumber(row.RECORD_ID),
            childName: row.CHILD_NAME,
            date: row.PAYMENT_DATE,
            method: row.METHOD,
            status: row.STATUS,
            amount: row.AMOUNT == null ? 0 : Number(row.AMOUNT),
            service: row.SERVICE_NAME,
            organisation: row.ORGANISATION_NAME
        }));

        const referrals = referralResult.rows.map((row) => ({
            id: parentNumber(row.REFERRAL_ID),
            childId: parentNumber(row.CHILD_ID),
            childName: row.CHILD_NAME,
            fromOrgId: parentNumber(row.FROM_ORG_ID),
            current: row.FROM_ORGANISATION,
            toOrgId: parentNumber(row.TO_ORG_ID),
            destination: row.TO_ORGANISATION,
            hrId: parentNumber(row.HR_ID),
            date: row.REFERRAL_DATE,
            reason: row.REASON,
            status: row.STATUS
        }));

        const primaryChild = children[0] || null;
        const progressEnrollment = enrollments.find((item) => item.progressLevel) || null;
        const activeEnrollments = enrollments.filter((item) => String(item.status || "").toUpperCase() === "ACTIVE");
        const pendingAmount = payments
            .filter((item) => String(item.status || "").toUpperCase() === "PENDING")
            .reduce((sum, item) => sum + Number(item.amount || 0), 0);

        res.json({
            parent,
            emergencyContacts: emergencyContactsResult.rows.map((row) => row.EMERGENCY_CONTACT),
            children,
            primaryChild,
            enrollments,
            attendance,
            payments,
            referrals,
            summary: {
                childCount: children.length,
                enrollmentCount: enrollments.length,
                activeEnrollmentCount: activeEnrollments.length,
                progressLabel: progressEnrollment?.progressLevel || "Not started",
                pendingAmount
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load parent portal data." });
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/parents/:parentId/profile", async (req, res) => {
    const parentId = Number(req.params.parentId);
    if (!Number.isFinite(parentId)) return res.status(400).json({ error: "Invalid parent id." });

    const name = parentText(req.body?.name, 100);
    const email = parentText(req.body?.email, 100).toLowerCase();
    const phone = parentText(req.body?.phone, 20) || null;
    const gender = parentText(req.body?.gender, 20) || null;
    const relationship = parentText(req.body?.relationship, 50) || null;
    const occupation = parentText(req.body?.occupation, 100) || null;
    const district = parentText(req.body?.district, 50);
    const area = parentText(req.body?.area, 200);

    if (!name || !email || !phone || !gender || !relationship || !district || !area) {
        return res.status(400).json({ error: "Name, email, phone, gender, relationship, district and area are required." });
    }
    if (!isValidAuraEmail(email)) {
        return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!isValidAuraPhone(phone)) {
        return res.status(400).json({ error: "Phone number must contain exactly 11 digits and start with 01." });
    }
    if (!isValidAuraGender(gender)) {
        return res.status(400).json({ error: "Gender must be Male or Female." });
    }

    let connection;
    try {
        connection = await getConnection();
        if (!(await parentExists(connection, parentId))) return res.status(404).json({ error: "Parent account not found." });

        const locationId = await resolveLocationId(connection, district, area);

        await connection.execute(
            `UPDATE APP_USER SET NAME = :name, EMAIL = :email, PHONE = :phone WHERE USER_ID = :parentId`,
            { name, email, phone, parentId }
        );
        await connection.execute(
            `UPDATE PARENT
                SET GENDER = :gender,
                    RELATIONSHIP_TO_CHILD = :relationship,
                    OCCUPATION = :occupation,
                    LOCATION_ID = :locationId
              WHERE USER_ID = :parentId`,
            { gender, relationship, occupation, locationId, parentId }
        );
        await connection.commit();

        res.json({
            message: "Profile updated successfully.",
            parent: {
                userId: parentId, name, email, phone, gender, relationship, occupation,
                locationId, district, area
            }
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update parent profile.");
    } finally {
        if (connection) await connection.close();
    }
});

app.post("/api/parents/:parentId/emergency-contacts", async (req, res) => {
    const parentId = Number(req.params.parentId);
    const contact = parentText(req.body?.contact, 20);
    if (!Number.isFinite(parentId)) return res.status(400).json({ error: "Invalid parent id." });
    if (!isValidAuraPhone(contact)) return res.status(400).json({ error: "Emergency contact must contain exactly 11 digits and start with 01." });

    let connection;
    try {
        connection = await getConnection();
        if (!(await parentExists(connection, parentId))) return res.status(404).json({ error: "Parent account not found." });
        await connection.execute(
            `INSERT INTO PARENT_EMERGENCY_CONTACT (PARENT_ID, EMERGENCY_CONTACT)
             VALUES (:parentId, :contact)`,
            { parentId, contact }
        );
        await connection.commit();
        res.status(201).json({ message: "Emergency contact added successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to add emergency contact.");
    } finally { if (connection) await connection.close(); }
});

app.put("/api/parents/:parentId/emergency-contacts/:oldContact", async (req, res) => {
    const parentId = Number(req.params.parentId);
    const oldContact = parentText(req.params.oldContact, 20);
    const contact = parentText(req.body?.contact, 20);
    if (!Number.isFinite(parentId)) return res.status(400).json({ error: "Invalid parent id." });
    if (!isValidAuraPhone(contact)) return res.status(400).json({ error: "Emergency contact must contain exactly 11 digits and start with 01." });

    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `UPDATE PARENT_EMERGENCY_CONTACT
                SET EMERGENCY_CONTACT = :contact
              WHERE PARENT_ID = :parentId
                AND EMERGENCY_CONTACT = :oldContact`,
            { contact, parentId, oldContact }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Emergency contact not found." });
        await connection.commit();
        res.json({ message: "Emergency contact updated successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update emergency contact.");
    } finally { if (connection) await connection.close(); }
});

app.delete("/api/parents/:parentId/emergency-contacts/:contact", async (req, res) => {
    const parentId = Number(req.params.parentId);
    const contact = parentText(req.params.contact, 20);
    if (!Number.isFinite(parentId)) return res.status(400).json({ error: "Invalid parent id." });

    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `DELETE FROM PARENT_EMERGENCY_CONTACT
              WHERE PARENT_ID = :parentId
                AND EMERGENCY_CONTACT = :contact`,
            { parentId, contact }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Emergency contact not found." });
        await connection.commit();
        res.json({ message: "Emergency contact removed successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to remove emergency contact.");
    } finally { if (connection) await connection.close(); }
});

app.put("/api/parents/:parentId/password", async (req, res) => {
    const parentId = Number(req.params.parentId);
    const password = parentText(req.body?.password, 255);
    if (!Number.isFinite(parentId)) return res.status(400).json({ error: "Invalid parent id." });
    if (password.length < 5) return res.status(400).json({ error: "Password must be at least 5 characters." });

    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `UPDATE APP_USER
                SET PASSWORD = :password
              WHERE USER_ID = :parentId
                AND EXISTS (SELECT 1 FROM PARENT p WHERE p.USER_ID = APP_USER.USER_ID)`,
            { password, parentId }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Parent account not found." });
        await connection.commit();
        res.json({ message: "Password changed successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to change password.");
    } finally { if (connection) await connection.close(); }
});

function normalizeChildPayload(body) {
    const name = parentText(body?.name, 100);
    const dateOfBirth = parentText(body?.dateOfBirth, 10) || null;
    const gender = parentText(body?.gender, 20) || null;
    const bloodGroup = parentText(body?.bloodGroup, 10) || null;
    const diagnosisType = parentText(body?.diagnosisType, 100) || null;
    const severityLevel = parentText(body?.severityLevel, 50) || null;
    const communicationType = parentText(body?.communicationType, 50) || null;
    const medicalHistory = parentText(body?.medicalHistory, 500) || null;
    const specialNeed = parentText(body?.specialNeed, 200) || null;

    if (!name) return { error: "Child name is required." };
    if (!dateOfBirth) return { error: "Date of birth is required." };
    if (!validDateText(dateOfBirth)) return { error: "Date of birth is invalid." };
    if (isFutureDateText(dateOfBirth)) return { error: "Date of birth cannot be in the future." };
    if (!gender) return { error: "Gender is required." };
    if (!isValidAuraGender(gender)) return { error: "Gender must be Male or Female." };
    if (!isValidAuraBloodGroup(bloodGroup)) return { error: "Blood group is invalid." };
    if (!isValidAuraSeverity(severityLevel)) return { error: "Severity level must use one of the available AURA options." };

    return {
        name, dateOfBirth, gender, bloodGroup, diagnosisType,
        severityLevel, communicationType, medicalHistory, specialNeed
    };
}

app.post("/api/parents/:parentId/children", async (req, res) => {
    const parentId = Number(req.params.parentId);
    if (!Number.isFinite(parentId)) return res.status(400).json({ error: "Invalid parent id." });
    const input = normalizeChildPayload(req.body);
    if (input.error) return res.status(400).json({ error: input.error });

    let connection;
    try {
        connection = await getConnection();
        if (!(await parentExists(connection, parentId))) return res.status(404).json({ error: "Parent account not found." });

        const childId = await nextNumericId(connection, "CHILD_PROFILE", "CHILD_ID");
        await connection.execute(
            `INSERT INTO CHILD_PROFILE
                (CHILD_ID, PARENT_ID, NAME, MEDICAL_INFO, DATE_OF_BIRTH, GENDER,
                 COMMUNICATION_LEVEL, SEVERITY_LEVEL,
                 SPECIAL_NEED, STATUS, REGISTRATION_DATE)
             VALUES
                (:childId, :parentId, :name,
                 MEDICAL_INFO_TYPE(:diagnosisType, :bloodGroup, :medicalHistory),
                 TO_DATE(:dateOfBirth,'YYYY-MM-DD'), :gender,
                 :communicationType, :severityLevel,
                 :specialNeed, 'Active', SYSDATE)`,
            { childId, parentId, ...input }
        );
        await connection.commit();
        res.status(201).json({ message: "Child registered successfully.", childId });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to register child.");
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/parents/:parentId/children/:childId", async (req, res) => {
    const parentId = Number(req.params.parentId);
    const childId = Number(req.params.childId);
    if (![parentId, childId].every(Number.isFinite)) return res.status(400).json({ error: "Invalid parent or child id." });
    const input = normalizeChildPayload(req.body);
    if (input.error) return res.status(400).json({ error: input.error });

    let connection;
    try {
        connection = await getConnection();
        if (!(await childBelongsToParent(connection, parentId, childId))) return res.status(404).json({ error: "Child profile not found." });

        const result = await connection.execute(
            `UPDATE CHILD_PROFILE
                SET NAME = :name,
                    MEDICAL_INFO = MEDICAL_INFO_TYPE(
                        :diagnosisType,
                        :bloodGroup,
                        :medicalHistory
                    ),
                    DATE_OF_BIRTH = TO_DATE(:dateOfBirth,'YYYY-MM-DD'),
                    GENDER = :gender,
                    COMMUNICATION_LEVEL = :communicationType,
                    SEVERITY_LEVEL = :severityLevel,
                    SPECIAL_NEED = :specialNeed
              WHERE CHILD_ID = :childId
                AND PARENT_ID = :parentId`,
            { ...input, childId, parentId }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Child profile not found." });
        await connection.commit();
        res.json({ message: "Child profile updated successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update child profile.");
    } finally {
        if (connection) await connection.close();
    }
});

app.post("/api/parents/:parentId/enrollments", async (req, res) => {
    const parentId = Number(req.params.parentId);
    const childId = Number(req.body?.childId);
    const serviceId = Number(req.body?.serviceId);
    if (![parentId, childId, serviceId].every(Number.isFinite)) {
        return res.status(400).json({ error: "Valid parent, child and service ids are required." });
    }

    let connection;
    try {
        connection = await getConnection();
        if (!(await childBelongsToParent(connection, parentId, childId))) {
            return res.status(403).json({ error: "This child does not belong to the logged-in parent." });
        }

        const serviceResult = await connection.execute(
            `SELECT ORG_SER_ID, CAPACITY
               FROM ORGANISATION_SERVICE
              WHERE ORG_SER_ID = :serviceId`,
            { serviceId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!serviceResult.rows.length) return res.status(404).json({ error: "Service not found." });

        const duplicate = await connection.execute(
            `SELECT COUNT(*) AS RECORD_COUNT
               FROM CHILD_SERVICE_RECORD
              WHERE CHILD_ID = :childId
                AND ORG_SER_ID = :serviceId
                AND UPPER(NVL(STATUS,'PENDING')) IN ('PENDING','ACTIVE')`,
            { childId, serviceId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (Number(duplicate.rows[0].RECORD_COUNT) > 0) {
            return res.status(409).json({ error: "This service is already requested or active for this child." });
        }

        const capacity = serviceResult.rows[0].CAPACITY == null ? null : Number(serviceResult.rows[0].CAPACITY);
        if (capacity != null) {
            const used = await connection.execute(
                `SELECT COUNT(*) AS USED_COUNT
                   FROM CHILD_SERVICE_RECORD
                  WHERE ORG_SER_ID = :serviceId
                    AND UPPER(NVL(STATUS,'PENDING')) IN ('PENDING','ACTIVE')`,
                { serviceId },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            if (Number(used.rows[0].USED_COUNT) >= capacity) {
                return res.status(409).json({ error: "This service currently has no available slots." });
            }
        }

        const recordId = await nextNumericId(connection, "CHILD_SERVICE_RECORD", "RECORD_ID");
        await connection.execute(
            `INSERT INTO CHILD_SERVICE_RECORD
                (RECORD_ID, CHILD_ID, ORG_SER_ID, ASSESSMENT_SUMMARY,
                 SERVICE_GOAL, PROGRESS_LEVEL, STATUS, LAST_SESSION)
             VALUES
                (:recordId, :childId, :serviceId, NULL, NULL, 'Not started', 'Pending', NULL)`,
            { recordId, childId, serviceId }
        );
        await connection.commit();
        res.status(201).json({ message: "Service request sent to HR/Admin for approval.", recordId });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to request enrollment.");
    } finally {
        if (connection) await connection.close();
    }
});



// Parent cancellation is allowed at any point before the service is completed.
// Provider assignments and payment state are closed in the same transaction.
app.put("/api/parents/:parentId/enrollments/:recordId/cancel", async (req, res) => {
    const parentId = Number(req.params.parentId);
    const recordId = Number(req.params.recordId);
    if (![parentId, recordId].every(Number.isFinite)) {
        return res.status(400).json({ error: "Invalid parent or service record id." });
    }

    let connection;
    try {
        connection = await getConnection();

        const recordResult = await connection.execute(
            `SELECT csr.RECORD_ID, csr.STATUS,
                    (SELECT COUNT(*)
                       FROM SERVICE_ASSIGNMENT sa
                      WHERE sa.RECORD_ID = csr.RECORD_ID
                        AND UPPER(NVL(sa.STATUS, 'Pending')) IN ('PENDING','ACTIVE')) AS OPEN_ASSIGNMENTS,
                    (SELECT COUNT(*)
                       FROM SERVICE_ASSIGNMENT sa
                      WHERE sa.RECORD_ID = csr.RECORD_ID
                        AND UPPER(NVL(sa.STATUS, 'Pending')) = 'ACTIVE') AS ACCEPTED_ASSIGNMENTS,
                    (SELECT COUNT(*)
                       FROM PAYS py
                       JOIN PAYMENT p ON p.PAYMENT_ID = py.PAYMENT_ID
                      WHERE py.RECORD_ID = csr.RECORD_ID
                        AND UPPER(NVL(p.STATUS, 'Pending')) = 'PAID') AS PAID_COUNT,
                    (SELECT COUNT(*)
                       FROM PAYS py
                       JOIN PAYMENT p ON p.PAYMENT_ID = py.PAYMENT_ID
                      WHERE py.RECORD_ID = csr.RECORD_ID
                        AND UPPER(NVL(p.STATUS, 'Pending')) IN ('PENDING','VERIFICATION PENDING')) AS PENDING_PAYMENT_COUNT
               FROM CHILD_SERVICE_RECORD csr
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
              WHERE csr.RECORD_ID = :recordId
                AND c.PARENT_ID = :parentId`,
            { recordId, parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!recordResult.rows.length) {
            return res.status(404).json({ error: "Service request not found." });
        }

        const row = recordResult.rows[0];
        const currentStatus = String(row.STATUS || "Pending").toUpperCase();
        if (currentStatus === "CANCELLED") {
            return res.status(409).json({ error: "This service is already cancelled." });
        }
        if (currentStatus === "COMPLETED") {
            return res.status(409).json({ error: "A completed service cannot be cancelled." });
        }

        await connection.execute(
            `UPDATE SERVICE_ASSIGNMENT
                SET STATUS = 'Cancelled'
              WHERE RECORD_ID = :recordId
                AND UPPER(NVL(STATUS, 'Pending')) IN ('PENDING','ACTIVE')`,
            { recordId }
        );
        await connection.execute(
            `UPDATE PAYMENT p
                SET STATUS = CASE
                    WHEN UPPER(NVL(p.STATUS, 'Pending')) = 'PAID' THEN 'Refund Requested'
                    ELSE 'Cancelled'
                END
              WHERE UPPER(NVL(p.STATUS, 'Pending')) IN ('PENDING','VERIFICATION PENDING','PAID')
                AND EXISTS (
                    SELECT 1
                      FROM PAYS py
                     WHERE py.PAYMENT_ID = p.PAYMENT_ID
                       AND py.RECORD_ID = :recordId
                )`,
            { recordId }
        );
        await connection.execute(
            `UPDATE CHILD_SERVICE_RECORD
                SET STATUS = 'Cancelled'
              WHERE RECORD_ID = :recordId`,
            { recordId }
        );
        await connection.commit();
        const hadPaidPayment = Number(row.PAID_COUNT || 0) > 0;
        const hadPendingPayment = Number(row.PENDING_PAYMENT_COUNT || 0) > 0;
        const providerAccepted = Number(row.ACCEPTED_ASSIGNMENTS || 0) > 0;
        const hadAssignment = Number(row.OPEN_ASSIGNMENTS || 0) > 0;
        const message = hadPaidPayment
            ? "Service cancelled. The paid charge is now marked Refund Requested for HR review."
            : providerAccepted
                ? "Service rejected and cancelled successfully."
                : hadAssignment
                    ? "Service request cancelled successfully."
                    : "Service request withdrawn successfully.";
        res.json({
            message,
            status: "Cancelled",
            assignmentStatus: hadAssignment ? "Cancelled" : null,
            paymentStatus: hadPaidPayment ? "Refund Requested" : hadPendingPayment ? "Cancelled" : null,
            refundRequired: hadPaidPayment
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to cancel service.");
    } finally {
        if (connection) await connection.close();
    }
});


// A parent can report that a payment has been completed, but cannot choose the
// stored method or mark the charge Paid. An authorised employee verifies it.
app.put("/api/parents/:parentId/payments/:paymentId/submit", async (req, res) => {
    const parentId = Number(req.params.parentId);
    const paymentId = Number(req.params.paymentId);
    if (![parentId, paymentId].every(Number.isFinite)) {
        return res.status(400).json({ error: "Invalid parent or payment id." });
    }

    let connection;
    try {
        connection = await getConnection();
        const paymentResult = await connection.execute(
            `SELECT p.PAYMENT_ID, p.STATUS AS PAYMENT_STATUS,
                    csr.RECORD_ID, csr.STATUS AS SERVICE_STATUS,
                    (SELECT COUNT(*)
                       FROM SERVICE_ASSIGNMENT sa
                      WHERE sa.RECORD_ID = csr.RECORD_ID
                        AND UPPER(NVL(sa.STATUS, 'Pending')) = 'ACTIVE') AS ACCEPTED_ASSIGNMENT_COUNT
               FROM PAYMENT p
               JOIN PAYS py ON py.PAYMENT_ID = p.PAYMENT_ID
               JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = py.RECORD_ID
               JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
              WHERE p.PAYMENT_ID = :paymentId
                AND py.PARENT_ID = :parentId
                AND c.PARENT_ID = :parentId`,
            { paymentId, parentId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!paymentResult.rows.length) {
            return res.status(404).json({ error: "Payment record not found." });
        }

        const payment = paymentResult.rows[0];
        const paymentStatus = String(payment.PAYMENT_STATUS || "Pending").toUpperCase();
        const serviceStatus = String(payment.SERVICE_STATUS || "Pending").toUpperCase();

        if (paymentStatus === "VERIFICATION PENDING") {
            return res.status(409).json({ error: "This payment has already been submitted for verification." });
        }
        if (paymentStatus === "PAID") {
            return res.status(409).json({ error: "This payment has already been confirmed." });
        }
        if (paymentStatus !== "PENDING") {
            return res.status(409).json({ error: `A ${String(payment.PAYMENT_STATUS || "closed").toLowerCase()} payment cannot be submitted.` });
        }
        if (["CANCELLED", "INACTIVE", "COMPLETED"].includes(serviceStatus)) {
            return res.status(409).json({ error: "Payment cannot be submitted for a closed service." });
        }
        if (Number(payment.ACCEPTED_ASSIGNMENT_COUNT || 0) < 1) {
            return res.status(409).json({ error: "The assigned provider must accept the service before payment can be submitted." });
        }

        const result = await connection.execute(
            `UPDATE PAYMENT
                SET STATUS = 'Verification Pending'
              WHERE PAYMENT_ID = :paymentId
                AND UPPER(NVL(STATUS, 'Pending')) = 'PENDING'`,
            { paymentId }
        );

        if (!result.rowsAffected) {
            return res.status(409).json({ error: "The payment status changed before this request completed. Refresh and try again." });
        }

        await connection.commit();
        res.json({
            message: "Payment submitted. An authorised employee will verify it and record the payment method.",
            status: "Verification Pending"
        });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to submit payment for verification.");
    } finally {
        if (connection) await connection.close();
    }
});


app.put("/api/parents/:parentId/referrals/:referralId", async (req, res) => {
    const parentId = Number(req.params.parentId);
    const referralId = Number(req.params.referralId);
    const action = parentText(req.body?.action, 20).toUpperCase();
    if (![parentId, referralId].every(Number.isFinite)) return res.status(400).json({ error: "Invalid parent or referral id." });
    if (!['ACCEPT', 'DECLINE'].includes(action)) return res.status(400).json({ error: "Action must be Accept or Decline." });

    const status = action === 'ACCEPT' ? 'Accepted' : 'Declined';
    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `UPDATE REFERRAL r
                SET STATUS = :status
              WHERE r.REFERRAL_ID = :referralId
                AND EXISTS (
                    SELECT 1
                      FROM CHILD_PROFILE c
                     WHERE c.CHILD_ID = r.CHILD_ID
                       AND c.PARENT_ID = :parentId
                )`,
            { status, referralId, parentId }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Referral not found for this parent." });
        await connection.commit();
        res.json({ message: `Referral ${status.toLowerCase()} successfully.`, status });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update referral." );
    } finally {
        if (connection) await connection.close();
    }
});
}

module.exports = registerRoutes;
