//contains helper functions used mainly by HR routes, for example things like checking an HR user’s permission level, verifying their organisation, or other repeated HR-specific logic
// shared HR-specific logic

const { oracledb } = require("../db");

async function getHrContext(connection, hrId) {
    const result = await connection.execute(
        `SELECT h.HR_ID, e.ORG_ID, h.PERMISSION_LEVEL, h.REFERRAL_AUTHORITY,
                e.STATUS AS EMPLOYEE_STATUS, h.STATUS AS HR_STATUS
           FROM HR_ADMIN h
           JOIN EMPLOYEE e ON e.EMPLOYEE_ID = h.HR_ID
          WHERE h.HR_ID = :hrId`,
        { hrId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    const ctx = result.rows[0] || null;
    if (!ctx) return null;
    if (String(ctx.EMPLOYEE_STATUS || "Active").toUpperCase() !== "ACTIVE") return null;
    if (String(ctx.HR_STATUS || "Active").toUpperCase() !== "ACTIVE") return null;
    return ctx;
}

function hrLevel(ctx) {
    return String(ctx?.PERMISSION_LEVEL || "LOW").toUpperCase();
}

function isHighHr(ctx) {
    return hrLevel(ctx) === "HIGH";
}

function canOperateHr(ctx) {
    return ["HIGH", "MEDIUM"].includes(hrLevel(ctx));
}

function canWriteReferrals(ctx) {
    return canOperateHr(ctx) && String(ctx?.REFERRAL_AUTHORITY || "Restricted").toUpperCase() === "AUTHORIZED";
}

function denyHr(res, message) {
    return res.status(403).json({ error: message });
}

async function getOrgEmployeeRole(connection, orgId, employeeId) {
    const result = await connection.execute(
        `SELECT e.EMPLOYEE_ID, e.STATUS AS EMPLOYEE_STATUS,
                CASE WHEN h.HR_ID IS NOT NULL THEN 'HR_ADMIN'
                     WHEN sp.PROVIDER_ID IS NOT NULL THEN 'SERVICE_PROVIDER'
                     ELSE 'EMPLOYEE' END AS ROLE,
                h.PERMISSION_LEVEL, h.STATUS AS HR_STATUS
           FROM EMPLOYEE e
           LEFT JOIN HR_ADMIN h ON h.HR_ID = e.EMPLOYEE_ID
           LEFT JOIN SERVICE_PROVIDER sp ON sp.PROVIDER_ID = e.EMPLOYEE_ID
          WHERE e.EMPLOYEE_ID = :employeeId AND e.ORG_ID = :orgId`,
        { employeeId, orgId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows[0] || null;
}

async function hasAnotherActiveHighHr(connection, orgId, excludedHrId) {
    const result = await connection.execute(
        `SELECT COUNT(*) AS C
           FROM HR_ADMIN h
           JOIN EMPLOYEE e ON e.EMPLOYEE_ID = h.HR_ID
          WHERE e.ORG_ID = :orgId
            AND h.HR_ID <> :excludedHrId
            AND UPPER(NVL(e.STATUS, 'Active')) = 'ACTIVE'
            AND UPPER(NVL(h.STATUS, 'Active')) = 'ACTIVE'
            AND UPPER(NVL(h.PERMISSION_LEVEL, 'Low')) = 'HIGH'`,
        { orgId, excludedHrId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return Number(result.rows[0].C || 0) > 0;
}

module.exports = {
    getHrContext,
    hrLevel,
    isHighHr,
    canOperateHr,
    canWriteReferrals,
    denyHr,
    getOrgEmployeeRole,
    hasAnotherActiveHighHr
};
