SET SERVEROUTPUT ON
SET DEFINE OFF

DECLARE
    type_count NUMBER;
    total_attribute_count NUMBER;
    valid_attribute_count NUMBER;
    medical_column_count NUMBER;
    legacy_column_count NUMBER;
BEGIN
    SELECT COUNT(*)
      INTO type_count
      FROM USER_TYPES
     WHERE TYPE_NAME = 'MEDICAL_INFO_TYPE';

    IF type_count = 0 THEN
        EXECUTE IMMEDIATE q'[
            CREATE TYPE MEDICAL_INFO_TYPE AS OBJECT
            (
                DIAGNOSIS_TYPE VARCHAR2(100),
                BLOOD_GROUP VARCHAR2(10),
                MEDICAL_HISTORY VARCHAR2(500)
            )
        ]';
    ELSE
        SELECT COUNT(*)
          INTO total_attribute_count
          FROM USER_TYPE_ATTRS
         WHERE TYPE_NAME = 'MEDICAL_INFO_TYPE';

        SELECT COUNT(*)
          INTO valid_attribute_count
          FROM USER_TYPE_ATTRS
         WHERE TYPE_NAME = 'MEDICAL_INFO_TYPE'
           AND ((ATTR_NO = 1 AND ATTR_NAME = 'DIAGNOSIS_TYPE')
             OR (ATTR_NO = 2 AND ATTR_NAME = 'BLOOD_GROUP')
             OR (ATTR_NO = 3 AND ATTR_NAME = 'MEDICAL_HISTORY'));

        IF total_attribute_count <> 3 OR valid_attribute_count <> 3 THEN
            RAISE_APPLICATION_ERROR(-20001, 'MEDICAL_INFO_TYPE exists but does not have the required three attributes. Rebuild the type before running this migration.');
        END IF;
    END IF;

    SELECT COUNT(*)
      INTO medical_column_count
      FROM USER_TAB_COLUMNS
     WHERE TABLE_NAME = 'CHILD_PROFILE'
       AND COLUMN_NAME = 'MEDICAL_INFO';

    IF medical_column_count = 0 THEN
        EXECUTE IMMEDIATE 'ALTER TABLE CHILD_PROFILE ADD (MEDICAL_INFO MEDICAL_INFO_TYPE)';
    END IF;

    SELECT COUNT(*)
      INTO legacy_column_count
      FROM USER_TAB_COLUMNS
     WHERE TABLE_NAME = 'CHILD_PROFILE'
       AND COLUMN_NAME IN ('DIAGNOSIS_TYPE', 'BLOOD_GROUP', 'MEDICAL_HISTORY');

    IF legacy_column_count = 3 THEN
        EXECUTE IMMEDIATE q'[
            UPDATE CHILD_PROFILE
               SET MEDICAL_INFO = MEDICAL_INFO_TYPE(
                   DIAGNOSIS_TYPE,
                   BLOOD_GROUP,
                   MEDICAL_HISTORY
               )
             WHERE MEDICAL_INFO IS NULL
        ]';

        EXECUTE IMMEDIATE 'ALTER TABLE CHILD_PROFILE DROP COLUMN DIAGNOSIS_TYPE';
        EXECUTE IMMEDIATE 'ALTER TABLE CHILD_PROFILE DROP COLUMN BLOOD_GROUP';
        EXECUTE IMMEDIATE 'ALTER TABLE CHILD_PROFILE DROP COLUMN MEDICAL_HISTORY';
    ELSIF legacy_column_count <> 0 THEN
        RAISE_APPLICATION_ERROR(-20002, 'Only some legacy medical columns exist. No legacy columns were dropped; inspect CHILD_PROFILE before continuing.');
    END IF;

    COMMIT;
    DBMS_OUTPUT.PUT_LINE('MEDICAL_INFO_TYPE migration completed successfully.');
END;
/

SELECT c.CHILD_ID,
       c.MEDICAL_INFO.DIAGNOSIS_TYPE AS DIAGNOSIS_TYPE,
       c.MEDICAL_INFO.BLOOD_GROUP AS BLOOD_GROUP,
       c.MEDICAL_INFO.MEDICAL_HISTORY AS MEDICAL_HISTORY
  FROM CHILD_PROFILE c
 ORDER BY c.CHILD_ID;
