-- KI KORE: Provider workload return korar SYS_REFCURSOR procedure create kore.
-- KOTHAI CALL HOY: install_dbms_features.sql install kore; hrRoutes.js-er HR dashboard use kore.
-- EXACT INSTALL LINE: @@cursor.sql
-- EXACT BACKEND CALL: PR_GET_PROVIDER_WORKLOAD(:orgId, :minimumAssignments, :records);
-- KOKHON RUN KORBE: Installer-er maddhome.


SET SERVEROUTPUT ON
SET DEFINE OFF

-- Called by the HR dashboard route.
-- Reports each provider's active, pending and completed assignments,
-- total assignments and active schedules.

CREATE OR REPLACE PROCEDURE PR_GET_PROVIDER_WORKLOAD (
-- OBJECT: PR_GET_PROVIDER_WORKLOAD
-- CALLED FROM: autism-parent-backend/routes/hrRoutes.js HR dashboard route.
-- EXACT BACKEND CALL: PR_GET_PROVIDER_WORKLOAD(:orgId, :minimumAssignments, :records);
-- INPUT: Organisation ID and minimum assignment count.
-- RESULT: Matching provider workload SYS_REFCURSOR-e return kore.
    p_org_id          IN NUMBER,
    p_min_assignments IN NUMBER,
    p_records         OUT SYS_REFCURSOR
)
AUTHID DEFINER
IS
BEGIN
    OPEN p_records FOR
        SELECT PROVIDER_ID, PROVIDER_NAME, EMAIL, SPECIALIZATION, EMPLOYEE_STATUS,
               PENDING_ASSIGNMENTS, ACTIVE_ASSIGNMENTS, COMPLETED_ASSIGNMENTS,
               TOTAL_ASSIGNMENTS, ACTIVE_SCHEDULES
          FROM VW_PROVIDER_WORKLOAD
         WHERE ORG_ID = p_org_id
           AND ACTIVE_ASSIGNMENTS >= NVL(p_min_assignments, 0)
        ORDER BY ACTIVE_ASSIGNMENTS DESC, PROVIDER_NAME;
END PR_GET_PROVIDER_WORKLOAD;
/


