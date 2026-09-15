-- ================================================================
-- FILE: subquery.sql
-- KI KORE: Nested subquery, IN, ANY, ALL, EXISTS and NOT EXISTS project examples dey.
-- KOTHAI CALL HOY: Backend theke call hoy na; developer manually run kore.
-- EXACT CALL LINE: @subquery.sql
-- KOKHON RUN KORBE: Lab demonstration, viva ba query practice-er somoy.
-- NOTE: SQLPlus-safe -- comments use kora hoyeche.
-- ================================================================

SET LINESIZE 220
SET PAGESIZE 100
SET DEFINE OFF

-- Service capacity and occupied slots


SELECT os.ORG_SER_ID,
       os.SERVICE_NAME,
       os.CAPACITY,
       (SELECT COUNT(*)
          FROM CHILD_SERVICE_RECORD csr
         WHERE csr.ORG_SER_ID = os.ORG_SER_ID
           AND UPPER(NVL(csr.STATUS, 'PENDING')) IN ('PENDING', 'ACTIVE')) AS OCCUPIED_SLOTS
  FROM ORGANISATION_SERVICE os
 ORDER BY os.ORG_SER_ID;

-- Children with a live or completed service journey

SELECT c.CHILD_ID, c.NAME
  FROM CHILD_PROFILE c
 WHERE EXISTS (
       SELECT 1
         FROM CHILD_SERVICE_RECORD csr
        WHERE csr.CHILD_ID = c.CHILD_ID
          AND UPPER(NVL(csr.STATUS, 'PENDING')) IN ('ACTIVE', 'COMPLETED')
 )
 ORDER BY c.CHILD_ID;

-- Correlated MAX subquery: latest provider assignment for every record

SELECT sa.ASSIGNMENT_ID,
       sa.RECORD_ID,
       sa.PROVIDER_ID,
       sa.STATUS
  FROM SERVICE_ASSIGNMENT sa
 WHERE sa.ASSIGNMENT_ID = (
       SELECT MAX(latest_sa.ASSIGNMENT_ID)
         FROM SERVICE_ASSIGNMENT latest_sa
        WHERE latest_sa.RECORD_ID = sa.RECORD_ID
 )
 ORDER BY sa.RECORD_ID;

-- NOT EXISTS subquery: organisation services with no open enrollment
SELECT os.ORG_SER_ID,
       os.SERVICE_NAME,
       os.CAPACITY
  FROM ORGANISATION_SERVICE os
 WHERE NOT EXISTS (
       SELECT 1
         FROM CHILD_SERVICE_RECORD csr
        WHERE csr.ORG_SER_ID = os.ORG_SER_ID
          AND UPPER(NVL(csr.STATUS, 'PENDING')) IN ('PENDING', 'ACTIVE')
 )
 ORDER BY os.ORG_SER_ID;

-- Abstract data type attributes
SELECT
    c.CHILD_ID,
    c.NAME,
    c.MEDICAL_INFO.DIAGNOSIS_TYPE AS DIAGNOSIS_TYPE,
    c.MEDICAL_INFO.BLOOD_GROUP AS BLOOD_GROUP,
    c.MEDICAL_INFO.MEDICAL_HISTORY AS MEDICAL_HISTORY
FROM CHILD_PROFILE c;
