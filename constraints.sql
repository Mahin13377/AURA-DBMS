-- KI KORE: Missing columns add kore ebong business-rule CHECK constraints safely install/update kore.


SET SERVEROUTPUT ON
SET DEFINE OFF

DECLARE
    PROCEDURE add_check(p_table VARCHAR2, p_name VARCHAR2, p_rule VARCHAR2) IS
        v_exists NUMBER;
    BEGIN
        SELECT COUNT(*) INTO v_exists
          FROM USER_CONSTRAINTS
         WHERE CONSTRAINT_NAME = UPPER(p_name);

        IF v_exists = 0 THEN
            EXECUTE IMMEDIATE 'ALTER TABLE ' || p_table || ' ADD CONSTRAINT ' || p_name ||
                              ' CHECK (' || p_rule || ') ENABLE NOVALIDATE';
            DBMS_OUTPUT.PUT_LINE('Added ' || p_name);
        ELSE
            DBMS_OUTPUT.PUT_LINE(p_name || ' already exists; kept unchanged.');
        END IF;
    END;

    PROCEDURE add_column(p_table VARCHAR2, p_column VARCHAR2, p_definition VARCHAR2) IS
        v_exists NUMBER;
    BEGIN
        SELECT COUNT(*) INTO v_exists
          FROM USER_TAB_COLUMNS
         WHERE TABLE_NAME = UPPER(p_table)
           AND COLUMN_NAME = UPPER(p_column);

        IF v_exists = 0 THEN
            EXECUTE IMMEDIATE 'ALTER TABLE ' || p_table || ' ADD (' || p_column || ' ' || p_definition || ')';
            DBMS_OUTPUT.PUT_LINE('Added ' || p_table || '.' || p_column);
        END IF;
    END;

    PROCEDURE replace_check(p_table VARCHAR2, p_name VARCHAR2, p_rule VARCHAR2) IS
        v_exists NUMBER;
    BEGIN
        SELECT COUNT(*) INTO v_exists
          FROM USER_CONSTRAINTS
         WHERE CONSTRAINT_NAME = UPPER(p_name);

        IF v_exists > 0 THEN
            EXECUTE IMMEDIATE 'ALTER TABLE ' || p_table || ' DROP CONSTRAINT ' || p_name;
        END IF;

        EXECUTE IMMEDIATE 'ALTER TABLE ' || p_table || ' ADD CONSTRAINT ' || p_name ||
                          ' CHECK (' || p_rule || ') ENABLE NOVALIDATE';
        DBMS_OUTPUT.PUT_LINE('Installed current rule for ' || p_name);
    END;
BEGIN
    add_column('CHILD_SERVICE_RECORD', 'CANCEL_REASON', 'VARCHAR2(500)');
    add_column('CHILD_SERVICE_RECORD', 'CANCELLED_AT', 'DATE');
    add_column('PAYMENT', 'REFUND_DATE', 'DATE');

    add_check('PARENT', 'CK_PARENT_STATUS',
              'UPPER(STATUS) IN (''ACTIVE'',''INACTIVE'')');
    add_check('CHILD_PROFILE', 'CK_CHILD_STATUS',
              'UPPER(STATUS) IN (''ACTIVE'',''INACTIVE'')');
    add_check('EMPLOYEE', 'CK_EMPLOYEE_STATUS',
              'UPPER(STATUS) IN (''ACTIVE'',''INACTIVE'')');
    add_check('HR_ADMIN', 'CK_HR_PERMISSION',
              'UPPER(PERMISSION_LEVEL) IN (''HIGH'',''MEDIUM'',''LOW'')');
    add_check('HR_ADMIN', 'CK_HR_REF_AUTH',
              'UPPER(REFERRAL_AUTHORITY) IN (''AUTHORIZED'',''RESTRICTED'')');
    add_check('ORGANISATION_SERVICE', 'CK_SERVICE_FEE',
              'FEE IS NULL OR FEE >= 0');
    add_check('ORGANISATION_SERVICE', 'CK_SERVICE_CAPACITY',
              'CAPACITY IS NULL OR CAPACITY >= 0');
    add_check('ORGANISATION_SERVICE', 'CK_SERVICE_DURATION',
              'DURATION IS NULL OR DURATION > 0');
    add_check('CHILD_SERVICE_RECORD', 'CK_CSR_STATUS',
              'UPPER(STATUS) IN (''PENDING'',''ACTIVE'',''COMPLETED'',''CANCELLED'',''INACTIVE'')');
    add_check('CHILD_SERVICE_RECORD', 'CK_CSR_PROGRESS',
              'UPPER(PROGRESS_LEVEL) IN (''NOT STARTED'',''BEGINNING'',''DEVELOPING'',''IMPROVING'',''ACHIEVED'')');
    add_check('SERVICE_ASSIGNMENT', 'CK_ASSIGN_STATUS',
              'UPPER(STATUS) IN (''PENDING'',''ACTIVE'',''DECLINED'',''CANCELLED'',''COMPLETED'',''INACTIVE'')');
    add_check('PAYMENT', 'CK_PAYMENT_AMOUNT',
              'AMOUNT IS NULL OR AMOUNT >= 0');
    add_check('PAYMENT', 'CK_PAYMENT_STATUS',
              'UPPER(STATUS) IN (''PENDING'',''VERIFICATION PENDING'',''PAID'',''REFUND REQUESTED'',''REFUNDED'',''CANCELLED'')');
    replace_check('ATTENDANCE', 'CK_ATTENDANCE_STATUS',
                  'UPPER(STATUS) IN (''PRESENT'',''ABSENT'',''LATE'',''EXCUSED'')');
    add_check('SCHEDULE', 'CK_SCHEDULE_STATUS',
              'UPPER(STATUS) IN (''ACTIVE'',''INACTIVE'')');
END;
/
