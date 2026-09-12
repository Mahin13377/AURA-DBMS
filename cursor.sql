SET SERVEROUTPUT ON
SET DEFINE OFF

//////hr routes e 199 line e call hoise
///////Kon provider-er koyta active/pending/completed assignment ache
/////Total assignment koto
///////Koyta active schedule ache

CREATE OR REPLACE PROCEDURE PR_GET_PROVIDER_WORKLOAD (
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



