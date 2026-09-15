-- KI KORE: Available service slot ebong attendance percentage calculate korar functions create kore.
-- KOTHAI CALL HOY: install_dbms_features.sql install kore; view.sql/group_functions.sql use kore.
-- EXACT INSTALL LINE: @@function.sql
-- EXACT SQL CALLS: FN_AVAILABLE_SLOTS(os.ORG_SER_ID), FN_ATTENDANCE_RATE(csr.RECORD_ID)
-- KOKHON RUN KORBE: Installer-er maddhome, views create howar age.


SET SERVEROUTPUT ON
SET DEFINE OFF



CREATE OR REPLACE FUNCTION FN_AVAILABLE_SLOTS (
-- OBJECT: FN_AVAILABLE_SLOTS
-- INPUT: Organisation service ID.
-- CHECK/Kaj: Capacity theke Pending/Active enrollment count minus kore.
-- RESULT: Available slot return kore; capacity NULL hole NULL.
-- EXACT CALL LINE: FN_AVAILABLE_SLOTS(os.ORG_SER_ID)
-- CALLED FROM: view.sql, group_functions.sql and dbms-feature-test.js.
    p_org_ser_id IN NUMBER
) RETURN NUMBER
AUTHID DEFINER
IS
    v_capacity          ORGANISATION_SERVICE.CAPACITY%TYPE;
    v_enrollment_count NUMBER;
BEGIN
    SELECT CAPACITY
      INTO v_capacity
      FROM ORGANISATION_SERVICE
     WHERE ORG_SER_ID = p_org_ser_id;

    IF v_capacity IS NULL THEN
        RETURN NULL;
    END IF;

    SELECT COUNT(*)
      INTO v_enrollment_count
      FROM CHILD_SERVICE_RECORD
     WHERE ORG_SER_ID = p_org_ser_id
       AND UPPER(NVL(STATUS, 'PENDING')) IN ('PENDING', 'ACTIVE');

    RETURN GREATEST(v_capacity - v_enrollment_count, 0);
END FN_AVAILABLE_SLOTS;
/

SHOW ERRORS FUNCTION FN_AVAILABLE_SLOTS



CREATE OR REPLACE FUNCTION FN_ATTENDANCE_RATE (
-- OBJECT: FN_ATTENDANCE_RATE
-- INPUT: Child service record ID.
-- CHECK/Kaj: Total attendance-er moddhe Present percentage calculate kore.
-- RESULT: 2-decimal attendance rate; session na thakle 0.
-- EXACT CALL LINE: FN_ATTENDANCE_RATE(csr.RECORD_ID)
-- CALLED FROM: view.sql and dbms-feature-test.js.
    p_record_id IN NUMBER
) RETURN NUMBER
AUTHID DEFINER
IS
    v_total   NUMBER;
    v_present NUMBER;
BEGIN
    SELECT COUNT(*),
           SUM(CASE WHEN UPPER(STATUS) = 'PRESENT' THEN 1 ELSE 0 END)
      INTO v_total, v_present
      FROM ATTENDANCE
     WHERE RECORD_ID = p_record_id;

    IF v_total = 0 THEN
        RETURN 0;
    END IF;

    RETURN ROUND((NVL(v_present, 0) / v_total) * 100, 2);
END FN_ATTENDANCE_RATE;
/
