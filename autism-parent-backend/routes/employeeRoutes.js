//employeeRoutes.js

// Employee login
// Employee profile



const { getConnection, oracledb } = require("../db");
const { cleanText, isValidAuraEmail, isValidAuraPhone, sendWriteError } = require("../utils/common");

function registerRoutes(app) {
app.post("/api/employees/login", async (req, res) => {
    const email = String(req.body?.email || "").trim();
    const password = String(req.body?.password || "");

    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required." });
    }

    let connection;

    try {
        connection = await getConnection();

        const result = await connection.execute(
            `SELECT
                u.USER_ID,
                u.NAME,
                u.EMAIL,
                u.PHONE,
                e.ORG_ID,
                e.STATUS AS EMPLOYEE_STATUS,
                o.NAME AS ORGANISATION_NAME,
                h.HR_ID,
                h.DEPARTMENT,
                h.PERMISSION_LEVEL,
                h.REFERRAL_AUTHORITY,
                h.STATUS AS HR_STATUS,
                sp.PROVIDER_ID,
                sp.SPECIALIZATION
             FROM APP_USER u
             JOIN EMPLOYEE e
               ON e.EMPLOYEE_ID = u.USER_ID
             LEFT JOIN ORGANISATION o
               ON o.ORG_ID = e.ORG_ID
             LEFT JOIN HR_ADMIN h
               ON h.HR_ID = e.EMPLOYEE_ID
             LEFT JOIN SERVICE_PROVIDER sp
               ON sp.PROVIDER_ID = e.EMPLOYEE_ID
             WHERE LOWER(u.EMAIL) = LOWER(:email)
               AND u.PASSWORD = :password`,
            { email, password },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!result.rows.length) {
            return res.status(401).json({ error: "Invalid employee email or password." });
        }

        const row = result.rows[0];

        if (String(row.EMPLOYEE_STATUS || "Active").toUpperCase() !== "ACTIVE") {
            return res.status(403).json({ error: "This employee account is inactive." });
        }
        if (row.HR_ID && String(row.HR_STATUS || "Active").toUpperCase() !== "ACTIVE") {
            return res.status(403).json({ error: "This HR administrator account is inactive." });
        }

        let role = null;
        let roleDetails = {};

        if (row.HR_ID) {
            role = "HR_ADMIN";
            roleDetails = {
                department: row.DEPARTMENT,
                permissionLevel: row.PERMISSION_LEVEL,
                referralAuthority: row.REFERRAL_AUTHORITY,
                status: row.HR_STATUS
            };
        } else if (row.PROVIDER_ID) {
            role = "SERVICE_PROVIDER";
            roleDetails = {
                specialization: row.SPECIALIZATION
            };
        }

        if (!role) {
            return res.status(403).json({ error: "Employee role is not configured." });
        }

        res.json({
            employeeId: row.USER_ID,
            name: row.NAME,
            email: row.EMAIL,
            phone: row.PHONE,
            orgId: row.ORG_ID,
            organisation: row.ORGANISATION_NAME,
            employeeStatus: row.EMPLOYEE_STATUS,
            role,
            ...roleDetails
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Employee login failed." });
    } finally {
        if (connection) await connection.close();
    }
});

app.get("/api/employees/:employeeId/profile", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) return res.status(400).json({ error: "Invalid employee id." });

    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `SELECT u.USER_ID, u.NAME, u.EMAIL, u.PHONE,
                    e.ORG_ID, e.GENDER, e.STATUS AS EMPLOYEE_STATUS, e.NID,
                    o.NAME AS ORGANISATION_NAME,
                    h.HR_ID, h.DEPARTMENT, h.REFERRAL_AUTHORITY, h.PERMISSION_LEVEL, h.STATUS AS HR_STATUS,
                    sp.PROVIDER_ID, sp.SPECIALIZATION
               FROM APP_USER u
               JOIN EMPLOYEE e ON e.EMPLOYEE_ID = u.USER_ID
               LEFT JOIN ORGANISATION o ON o.ORG_ID = e.ORG_ID
               LEFT JOIN HR_ADMIN h ON h.HR_ID = e.EMPLOYEE_ID
               LEFT JOIN SERVICE_PROVIDER sp ON sp.PROVIDER_ID = e.EMPLOYEE_ID
              WHERE u.USER_ID = :employeeId`,
            { employeeId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!result.rows.length) return res.status(404).json({ error: "Employee not found." });
        const row = result.rows[0];
        row.ROLE = row.HR_ID ? "HR_ADMIN" : row.PROVIDER_ID ? "SERVICE_PROVIDER" : "EMPLOYEE";
        res.json({ profile: row });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to load employee profile." });
    } finally {
        if (connection) await connection.close();
    }
});

app.put("/api/employees/:employeeId/profile", async (req, res) => {
    const employeeId = Number(req.params.employeeId);
    if (!Number.isFinite(employeeId)) return res.status(400).json({ error: "Invalid employee id." });

    const name = cleanText(req.body?.name, 100);
    const email = cleanText(req.body?.email, 100).toLowerCase();
    const phone = cleanText(req.body?.phone, 20) || null;
    const password = cleanText(req.body?.password, 255) || null;
    if (!name || !email) return res.status(400).json({ error: "Name and email are required." });
    if (!isValidAuraEmail(email)) return res.status(400).json({ error: "Please enter a valid email address." });
    if (phone && !isValidAuraPhone(phone)) return res.status(400).json({ error: "Phone number must contain exactly 11 digits and start with 01." });
    if (password && password.length < 5) return res.status(400).json({ error: "Password must be at least 5 characters." });

    let connection;
    try {
        connection = await getConnection();
        const result = await connection.execute(
            `UPDATE APP_USER
                SET NAME = :name,
                    EMAIL = :email,
                    PHONE = :phone,
                    PASSWORD = NVL(:password, PASSWORD)
              WHERE USER_ID = :employeeId`,
            { name, email, phone, password, employeeId }
        );
        if (!result.rowsAffected) return res.status(404).json({ error: "Employee not found." });
        await connection.commit();
        res.json({ message: "Profile updated successfully." });
    } catch (err) {
        if (connection) await connection.rollback();
        sendWriteError(res, err, "Failed to update employee profile.");
    } finally {
        if (connection) await connection.close();
    }
});

// HR: platform parent-account management.
// Operational employee/service data remains organisation-scoped, while parent accounts
// are AURA platform accounts. Permanent deletion is restricted to High-permission HR.
}

module.exports = registerRoutes;
