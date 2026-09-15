-- KI KORE: Refund approve/reject validation, status update ebong automatic refund date handle kore.
-- KOTHAI CALL HOY: install_dbms_features.sql install kore; hrRoutes.js-er refund route use kore.
-- EXACT INSTALL LINE: @@exception_handling.sql
-- EXACT BACKEND CALL: PR_RESOLVE_REFUND(:paymentId, :orgId, :decision);



SET SERVEROUTPUT ON
SET DEFINE OFF



CREATE OR REPLACE PROCEDURE PR_RESOLVE_REFUND (
-- OBJECT: PR_RESOLVE_REFUND
-- CALLED FROM: autism-parent-backend/routes/hrRoutes.js refund route.
-- EXACT BACKEND CALL: PR_RESOLVE_REFUND(:paymentId, :orgId, :decision);
-- CHECKS: APPROVE/REJECT, same organisation and Refund Requested status.
-- APPROVE: Status Refunded and REFUND_DATE = SYSDATE.
-- REJECT: Status Paid and REFUND_DATE NULL.
-- ERRORS: Missing payment, invalid decision and invalid state-er clear error dey.
    p_payment_id IN NUMBER,
    p_org_id     IN NUMBER,
    p_decision   IN VARCHAR2
)
AUTHID DEFINER
IS
    v_current_status PAYMENT.STATUS%TYPE;
    v_decision       VARCHAR2(20) := UPPER(TRIM(p_decision));
    e_invalid_decision EXCEPTION;
    e_invalid_state    EXCEPTION;
BEGIN
    IF v_decision IS NULL OR v_decision NOT IN ('APPROVE', 'REJECT') THEN
        RAISE e_invalid_decision;
    END IF;

    SELECT p.STATUS
      INTO v_current_status
      FROM PAYMENT p
      JOIN ORGANISATION_SERVICE os
        ON os.ORG_SER_ID = p.ORG_SER_ID
     WHERE p.PAYMENT_ID = p_payment_id
       AND os.ORG_ID = p_org_id
       FOR UPDATE OF p.STATUS;

    IF UPPER(NVL(v_current_status, 'PENDING')) <> 'REFUND REQUESTED' THEN
        RAISE e_invalid_state;
    END IF;

    UPDATE PAYMENT
       SET STATUS = CASE
           WHEN v_decision = 'APPROVE' THEN 'Refunded'
           ELSE 'Paid'
       END,
           REFUND_DATE = CASE
               WHEN v_decision = 'APPROVE' THEN SYSDATE
               ELSE NULL
           END
     WHERE PAYMENT_ID = p_payment_id;

     
-- Called by the HR route when resolving a refund after service cancellation.

EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20021, 'Payment was not found in this organisation.');
    WHEN e_invalid_decision THEN
        RAISE_APPLICATION_ERROR(-20022, 'Refund decision must be APPROVE or REJECT.');
    WHEN e_invalid_state THEN
        RAISE_APPLICATION_ERROR(-20023, 'Payment does not have a pending refund request.');
    WHEN OTHERS THEN
        RAISE;
END PR_RESOLVE_REFUND;
/
