const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const projectRoot = path.resolve(__dirname, "..");

function read(relativePath) {
    return fs.readFileSync(path.join(projectRoot, relativePath), "utf8");
}

function requireText(relativePath, text) {
    const source = read(relativePath);
    if (!source.includes(text)) {
        throw new Error(`${relativePath} is missing required live connection: ${text}`);
    }
}

function rejectText(relativePath, text) {
    const source = read(relativePath);
    if (source.includes(text)) {
        throw new Error(`${relativePath} still contains forbidden workflow text: ${text}`);
    }
}

function sha256(relativePath) {
    return crypto.createHash("sha256")
        .update(fs.readFileSync(path.join(projectRoot, relativePath)))
        .digest("hex");
}

requireText("autism-parent-backend/routes/hrRoutes.js", "PR_CONFIRM_PAYMENT(");
requireText("autism-parent-backend/routes/hrRoutes.js", "PR_RESOLVE_REFUND(");
requireText("autism-parent-backend/routes/hrRoutes.js", "PR_CONFIRM_PAYMENT(:paymentId, :orgId, :amount, :method)");
requireText("plsql.sql", "SET PAYMENT_DATE = SYSDATE");
requireText("exception_handling.sql", "WHEN v_decision = 'APPROVE' THEN SYSDATE");
requireText("constraints.sql", "add_column('PAYMENT', 'REFUND_DATE', 'DATE')");
requireText("view.sql", "p.REFUND_DATE");
requireText("autism-parent-frontend/src/pages/HrParents.jsx", "The payment date is recorded automatically");
requireText("autism-parent-backend/routes/hrRoutes.js", "VW_PAYMENT_DETAILS");
requireText("autism-parent-backend/routes/hrRoutes.js", "VW_SERVICE_ATTENDANCE_REPORT");
requireText("autism-parent-backend/routes/hrRoutes.js", "TOTAL_SESSIONS, PRESENT_COUNT, LATE_COUNT");
requireText("autism-parent-backend/routes/hrRoutes.js", "AND os.ORG_ID = :orgId) AS ENROLLMENT_COUNT");
requireText("autism-parent-backend/routes/hrRoutes.js", "WITH ORG_PARENTS AS (");
requireText("autism-parent-backend/routes/hrRoutes.js", "JOIN PARENT p ON p.USER_ID = op.PARENT_ID");
requireText("queries.sql", "WITH ORGANISATION_ENROLLMENTS AS (");
requireText("queries.sql", "WITH PROVIDER_WORKLOAD AS (");
requireText("queries.sql", "WITH ORGANISATION_PAYMENTS AS (");
rejectText("autism-parent-backend/routes/hrRoutes.js", "(SELECT COUNT(*) FROM CHILD_PROFILE c WHERE c.PARENT_ID = p.USER_ID) AS CHILD_COUNT");
requireText("autism-parent-backend/routes/providerRoutes.js", "VW_ATTENDANCE_SUMMARY");
requireText("autism-parent-backend/routes/providerRoutes.js", "EXCUSED: \"Excused\"");
requireText("autism-parent-backend/routes/parentRoutes.js", "PR_CANCEL_SERVICE(");
requireText("autism-parent-backend/routes/parentRoutes.js", "const paymentStatus = latestPaymentResult.rows[0]?.STATUS || null");
requireText("autism-parent-frontend/src/pages/HrDashboard.jsx", "attendanceReport");
requireText("autism-parent-frontend/src/pages/EmployeeAttendance.jsx", "recordSummaries");
requireText("autism-parent-frontend/src/pages/EmployeeAttendance.jsx", "['Present', 'Absent', 'Late', 'Excused']");
requireText("autism-parent-frontend/src/pages/EmployeeAttendance.jsx", "totals.excused");
requireText("autism-parent-frontend/src/pages/Attendance.jsx", "label=\"Excused\"");
requireText("constraints.sql", "''LATE''");
requireText("group_functions.sql", "END AS ATTENDANCE_RATE");
requireText("subquery.sql", "WHERE NOT EXISTS");
requireText("insert.sql", "@@sequences.sql");
requireText("insert.sql", "Bulk provider schedules created:");
requireText("insert.sql", "WHERE EMAIL LIKE '%@auratest.local'");
requireText("insert.sql", "Names updated:");
requireText("sync_existing_bulk_staff.sql", "@@generate_staff_directories.sql");
requireText("generate_staff_directories.sql", "SPOOL medium_hr_directory.txt");

rejectText("autism-parent-frontend/src/pages/HrParents.jsx", "<option>Refunded</option>");

for (const relativePath of [
    "autism-parent-backend/routes/hrRoutes.js",
    "autism-parent-backend/routes/parentRoutes.js",
    "autism-parent-backend/routes/providerRoutes.js",
    "autism-parent-backend/utils/common.js"
]) {
    rejectText(relativePath, "nextNumericId");
}

const protectedHashes = {
    "adt.sql": "e270995f2c294a118dc7e68db211595d217f84f3893152c82f43a70ec02f8c37",
    "EMPLOYEE_PORTAL_PREVIEW.txt": "e137e901b82c18a868d0379572c274df024a7f0f6317e44142788fbc3644ebdb"
};

for (const [relativePath, expected] of Object.entries(protectedHashes)) {
    const actual = sha256(relativePath);
    if (actual !== expected) {
        throw new Error(`${relativePath} changed. Expected ${expected}, received ${actual}.`);
    }
}

console.log("AURA workflow source test passed.");
console.log("Stored procedures, live views, UI consumers and protected hashes are connected.");
