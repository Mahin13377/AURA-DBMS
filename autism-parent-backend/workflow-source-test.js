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
requireText("autism-parent-backend/routes/hrRoutes.js", "VW_PAYMENT_DETAILS");
requireText("autism-parent-backend/routes/hrRoutes.js", "VW_SERVICE_ATTENDANCE_REPORT");
requireText("autism-parent-backend/routes/hrRoutes.js", "TOTAL_SESSIONS, PRESENT_COUNT, LATE_COUNT");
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
    "adt.sql": "318a4afc05050b07c3933a54360c32553d62c44734906771e726c83211a8ace7",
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
