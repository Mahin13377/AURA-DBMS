-- KI KORE: MEDICAL_INFO_TYPE object type create kore ebong CHILD_PROFILE-e medical object/virtual column support dey.
-- KOTHAI CALL HOY: table_final.sql theke call hoy.


CREATE OR REPLACE TYPE MEDICAL_INFO_TYPE AS OBJECT
(
    DIAGNOSIS_TYPE VARCHAR2(100),
    BLOOD_GROUP VARCHAR2(10),
    MEDICAL_HISTORY VARCHAR2(500)
);
/
