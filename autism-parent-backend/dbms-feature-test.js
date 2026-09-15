const { getConnection, oracledb } = require("./db");

const EXPECTED_OBJECTS = [
    "MEDICAL_INFO_TYPE",
    "FN_AVAILABLE_SLOTS",
    "FN_ATTENDANCE_RATE",
    "VW_ENROLLMENT_JOURNEY",
    "VW_SERVICE_AVAILABILITY",
    "VW_PAYMENT_DETAILS",
    "VW_ATTENDANCE_SUMMARY",
    "VW_PROVIDER_WORKLOAD",
    "VW_MONTHLY_PAYMENT_SUMMARY",
    "VW_SERVICE_CAPACITY_ALERT",
    "VW_SERVICE_ATTENDANCE_REPORT",
    "PR_CONFIRM_PAYMENT",
    "PR_PROVIDER_RESPOND_ASSIGNMENT",
    "PR_CANCEL_SERVICE",
    "PR_GET_PROVIDER_WORKLOAD",
    "PR_RESOLVE_REFUND",
    "TRG_ATTENDANCE_LAST_SESSION",
    "SEQ_APP_USER_ID",
    "SEQ_LOCATION_ID",
    "SEQ_CHILD_ID",
    "SEQ_SERVICE_RECORD_ID",
    "SEQ_PAYMENT_ID",
    "SEQ_ORG_SERVICE_ID",
    "SEQ_ASSIGNMENT_ID",
    "SEQ_REFERRAL_ID",
    "SEQ_SCHEDULE_ID",
    "SEQ_FACILITY_ID",
    "SEQ_ORG_ID"
];

async function main() {
    let connection;
    let cursor;

    try {
        connection = await getConnection();

        const objectResult = await connection.execute(
            `SELECT OBJECT_NAME, OBJECT_TYPE, STATUS
               FROM USER_OBJECTS
              WHERE OBJECT_NAME IN (${EXPECTED_OBJECTS.map((_, index) => `:object${index}`).join(", ")})
              ORDER BY OBJECT_NAME`,
            Object.fromEntries(EXPECTED_OBJECTS.map((name, index) => [`object${index}`, name])),
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const found = new Map(objectResult.rows.map((row) => [row.OBJECT_NAME, row]));
        for (const name of EXPECTED_OBJECTS) {
            if (!found.has(name)) throw new Error(`${name} is missing. Run @install_dbms_features.sql first.`);
            if (found.get(name).STATUS !== "VALID") throw new Error(`${name} is ${found.get(name).STATUS}, not VALID.`);
        }

        const functionResult = await connection.execute(
            `SELECT os.ORG_SER_ID,
                    FN_AVAILABLE_SLOTS(os.ORG_SER_ID) AS AVAILABLE_SLOTS
               FROM ORGANISATION_SERVICE os
              WHERE ROWNUM = 1`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const viewResult = await connection.execute(
            `SELECT
                (SELECT COUNT(*) FROM VW_ENROLLMENT_JOURNEY) AS ENROLLMENT_ROWS,
                (SELECT COUNT(*) FROM VW_SERVICE_AVAILABILITY) AS SERVICE_ROWS,
                (SELECT COUNT(*) FROM VW_PAYMENT_DETAILS) AS PAYMENT_DETAIL_ROWS,
                (SELECT COUNT(*) FROM VW_ATTENDANCE_SUMMARY) AS ATTENDANCE_SUMMARY_ROWS,
                (SELECT COUNT(*) FROM VW_PROVIDER_WORKLOAD) AS WORKLOAD_ROWS,
                (SELECT COUNT(*) FROM VW_SERVICE_ATTENDANCE_REPORT) AS AGGREGATE_ROWS
             FROM DUAL`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const databaseRuleResult = await connection.execute(
            `SELECT
                (SELECT COUNT(*) FROM USER_CONSTRAINTS WHERE CONSTRAINT_NAME LIKE 'CK!_%' ESCAPE '!') AS CHECK_RULES,
                (SELECT COUNT(*) FROM USER_INDEXES WHERE INDEX_NAME LIKE 'IX!_%' ESCAPE '!') AS FEATURE_INDEXES
             FROM DUAL`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const hrResult = await connection.execute(
            `SELECT e.ORG_ID
               FROM HR_ADMIN h
               JOIN EMPLOYEE e ON e.EMPLOYEE_ID = h.HR_ID
              WHERE ROWNUM = 1`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        let workloadRows = [];
        if (hrResult.rows.length) {
            const cursorResult = await connection.execute(
                `BEGIN PR_GET_PROVIDER_WORKLOAD(:orgId, :minimum, :rows); END;`,
                {
                    orgId: hrResult.rows[0].ORG_ID,
                    minimum: 0,
                    rows: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR }
                },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            cursor = cursorResult.outBinds.rows;
            workloadRows = await cursor.getRows(100);
            await cursor.close();
            cursor = null;
        }

        console.log("AURA DBMS feature test passed.");
        console.log(`Valid objects: ${EXPECTED_OBJECTS.length}`);
        console.log(`Function sample rows: ${functionResult.rows.length}`);
        console.log(`Enrollment view rows: ${Number(viewResult.rows[0].ENROLLMENT_ROWS || 0)}`);
        console.log(`Service availability view rows: ${Number(viewResult.rows[0].SERVICE_ROWS || 0)}`);
        console.log(`Payment detail view rows: ${Number(viewResult.rows[0].PAYMENT_DETAIL_ROWS || 0)}`);
        console.log(`Attendance summary view rows: ${Number(viewResult.rows[0].ATTENDANCE_SUMMARY_ROWS || 0)}`);
        console.log(`Aggregate report rows: ${Number(viewResult.rows[0].AGGREGATE_ROWS || 0)}`);
        console.log(`Workflow CHECK constraints: ${Number(databaseRuleResult.rows[0].CHECK_RULES || 0)}`);
        console.log(`Feature indexes: ${Number(databaseRuleResult.rows[0].FEATURE_INDEXES || 0)}`);
        console.log(`Provider workload cursor rows: ${workloadRows.length}`);
    } finally {
        if (cursor) await cursor.close().catch(() => {});
        if (connection) await connection.close();
    }
}

main().catch((err) => {
    console.error("AURA DBMS feature test failed:", err.message);
    process.exitCode = 1;
});
