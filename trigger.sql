-- KI KORE: Attendance change hole related service record-er LAST_SESSION automatically maintain kore.
-- KOTHAI CALL HOY: install_dbms_features.sql trigger install kore; pore Oracle automatically fire kore.

-- EXACT TRIGGER EVENT LINE: AFTER INSERT OR UPDATE OF SESSION_DATE OR DELETE ON ATTENDANCE
-- KOKHON FIRE KORE: providerRoutes.js ATTENDANCE table-e INSERT/UPDATE korle; direct procedure call lage na.


SET SERVEROUTPUT ON
SET DEFINE OFF

CREATE OR REPLACE TRIGGER TRG_ATTENDANCE_LAST_SESSION
-- OBJECT: TRG_ATTENDANCE_LAST_SESSION
-- DIRECT CALL: Nei; Oracle event-e automatically fire kore.
-- EXACT EVENT LINE: AFTER INSERT OR UPDATE OF SESSION_DATE OR DELETE ON ATTENDANCE
-- SOURCE: providerRoutes.js ATTENDANCE table-e write korle trigger fire hoy.
-- RESULT: CHILD_SERVICE_RECORD.LAST_SESSION latest remaining date-e update hoy.
FOR INSERT OR UPDATE OR DELETE ON ATTENDANCE
COMPOUND TRIGGER
    TYPE t_record_ids IS TABLE OF NUMBER INDEX BY VARCHAR2(50);
    g_record_ids t_record_ids;

    PROCEDURE remember_record(p_record_id NUMBER) IS
    BEGIN
        IF p_record_id IS NOT NULL THEN
            g_record_ids(TO_CHAR(p_record_id)) := p_record_id;
        END IF;
    END;

    AFTER EACH ROW IS
    BEGIN
        IF INSERTING OR UPDATING THEN
            remember_record(:NEW.RECORD_ID);
        END IF;
        IF DELETING OR UPDATING THEN
            remember_record(:OLD.RECORD_ID);
        END IF;
    END AFTER EACH ROW;

    AFTER STATEMENT IS
        v_key       VARCHAR2(50);
        v_record_id NUMBER;
    BEGIN
        v_key := g_record_ids.FIRST;
        WHILE v_key IS NOT NULL LOOP
            v_record_id := g_record_ids(v_key);
            UPDATE CHILD_SERVICE_RECORD csr
               SET csr.LAST_SESSION = (
                   SELECT MAX(a.SESSION_DATE)
                     FROM ATTENDANCE a
                    WHERE a.RECORD_ID = v_record_id
               )
             WHERE csr.RECORD_ID = v_record_id;
            v_key := g_record_ids.NEXT(v_key);
        END LOOP;
    END AFTER STATEMENT;
END TRG_ATTENDANCE_LAST_SESSION;
/
