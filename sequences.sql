-- KI KORE: New IDs-er 11-ti sequence current MAX(ID)-er por theke safely create kore.
-- KOTHAI CALL HOY: Installer, insert and existing-data sync script theke.
-- EXACT CALL LINES: @@sequences.sql in install_dbms_features.sql, insert.sql and sync_existing_bulk_staff.sql
-- BACKEND USAGE: nextSequenceValue(connection, "SEQ_...") helper sequence NEXTVAL ney.



SET SERVEROUTPUT ON
SET DEFINE OFF



DECLARE
    TYPE t_name_list IS TABLE OF VARCHAR2(30);
    v_sequences t_name_list := t_name_list(
        'SEQ_APP_USER_ID', 'SEQ_LOCATION_ID', 'SEQ_CHILD_ID',
        'SEQ_SERVICE_RECORD_ID', 'SEQ_PAYMENT_ID', 'SEQ_ORG_SERVICE_ID',
        'SEQ_ASSIGNMENT_ID', 'SEQ_REFERRAL_ID', 'SEQ_SCHEDULE_ID',
        'SEQ_FACILITY_ID', 'SEQ_ORG_ID'
    );
    v_tables t_name_list := t_name_list(
        'APP_USER', 'LOCATION', 'CHILD_PROFILE',
        'CHILD_SERVICE_RECORD', 'PAYMENT', 'ORGANISATION_SERVICE',
        'SERVICE_ASSIGNMENT', 'REFERRAL', 'SCHEDULE',
        'ORGANISATION_FACILITY', 'ORGANISATION'
    );
    v_columns t_name_list := t_name_list(
        'USER_ID', 'LOCATION_ID', 'CHILD_ID',
        'RECORD_ID', 'PAYMENT_ID', 'ORG_SER_ID',
        'ASSIGNMENT_ID', 'REFERRAL_ID', 'SCH_ID',
        'FACILITY_ID', 'ORG_ID'
    );
    v_exists NUMBER;
    v_start  NUMBER;
BEGIN
    FOR i IN 1 .. v_sequences.COUNT LOOP
        SELECT COUNT(*) INTO v_exists
          FROM USER_SEQUENCES
         WHERE SEQUENCE_NAME = v_sequences(i);

        IF v_exists = 0 THEN
            EXECUTE IMMEDIATE
                'SELECT NVL(MAX(' || v_columns(i) || '), 1000) + 1 FROM ' || v_tables(i)
                INTO v_start;
            EXECUTE IMMEDIATE
                'CREATE SEQUENCE ' || v_sequences(i) ||
                ' START WITH ' || TO_CHAR(TRUNC(v_start), 'FM99999999999999999990') ||
                ' INCREMENT BY 1 NOCACHE NOCYCLE';
            DBMS_OUTPUT.PUT_LINE('Created ' || v_sequences(i) || ' at ' || v_start);
        ELSE
            DBMS_OUTPUT.PUT_LINE(v_sequences(i) || ' already exists; kept unchanged.');
        END IF;
    END LOOP;
END;
/
