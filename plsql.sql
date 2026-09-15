-- KI KORE: Payment confirmation, provider response and parent cancellation procedures create kore.
-- KOTHAI CALL HOY: install_dbms_features.sql install kore; hrRoutes.js, providerRoutes.js and parentRoutes.js use kore.
-- BACKEND: PR_CONFIRM_PAYMENT(...), PR_PROVIDER_RESPOND_ASSIGNMENT(...), PR_CANCEL_SERVICE(...)



SET SERVEROUTPUT ON
SET DEFINE OFF

-- Called by the HR payment-confirmation route.
-- Validates ownership, status, amount, method and the active provider assignment.

CREATE OR REPLACE PROCEDURE PR_CONFIRM_PAYMENT (
-- OBJECT: PR_CONFIRM_PAYMENT
-- CALLED FROM: autism-parent-backend/routes/hrRoutes.js payment verification route.
-- EXACT BACKEND CALL: PR_CONFIRM_PAYMENT(:paymentId, :orgId, :amount, :method);
-- CHECKS: Positive amount, method, same organisation, Verification Pending status,
--         unchanged charge amount and Active provider assignment.
-- ACTION: PAYMENT status Paid, PAYMENT_DATE = SYSDATE, method save.
-- RESULT: Related CHILD_SERVICE_RECORD Active hoy.
    p_payment_id       IN NUMBER,
    p_org_id           IN NUMBER,
    p_amount           IN NUMBER,
    p_method           IN VARCHAR2
)
AUTHID DEFINER
IS
    v_owned_count    NUMBER;
    v_status         PAYMENT.STATUS%TYPE;
    v_current_amount PAYMENT.AMOUNT%TYPE;
    v_accepted_count NUMBER;
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Payment amount must be greater than zero.');
    END IF;

    IF TRIM(p_method) IS NULL THEN
        RAISE_APPLICATION_ERROR(-20001, 'Payment method is required.');
    END IF;

    SELECT COUNT(*), MAX(p.STATUS), MAX(p.AMOUNT)
      INTO v_owned_count, v_status, v_current_amount
      FROM PAYMENT p
      JOIN ORGANISATION_SERVICE os
        ON os.ORG_SER_ID = p.ORG_SER_ID
     WHERE p.PAYMENT_ID = p_payment_id
       AND os.ORG_ID = p_org_id;

    IF v_owned_count = 0 THEN
        RAISE_APPLICATION_ERROR(-20002, 'Payment was not found in this organisation.');
    END IF;

    IF UPPER(NVL(v_status, 'PENDING')) <> 'VERIFICATION PENDING' THEN
        RAISE_APPLICATION_ERROR(-20003, 'Only a parent-submitted Verification Pending payment can be confirmed.');
    END IF;

    IF NVL(v_current_amount, 0) <> p_amount THEN
        RAISE_APPLICATION_ERROR(-20001, 'The charge amount cannot be changed during payment verification.');
    END IF;

    SELECT COUNT(*)
      INTO v_accepted_count
      FROM PAYS py
      JOIN SERVICE_ASSIGNMENT sa
        ON sa.RECORD_ID = py.RECORD_ID
     WHERE py.PAYMENT_ID = p_payment_id
       AND UPPER(NVL(sa.STATUS, 'PENDING')) = 'ACTIVE'
       AND sa.ASSIGNMENT_ID = (
           SELECT MAX(sa2.ASSIGNMENT_ID)
             FROM SERVICE_ASSIGNMENT sa2
            WHERE sa2.RECORD_ID = sa.RECORD_ID
       );

    IF v_accepted_count = 0 THEN
        RAISE_APPLICATION_ERROR(-20003, 'The assigned provider must accept the service before payment confirmation.');
    END IF;

    UPDATE PAYMENT
       SET PAYMENT_DATE = SYSDATE,
           METHOD = TRIM(p_method),
           STATUS = 'Paid'
     WHERE PAYMENT_ID = p_payment_id;

    UPDATE CHILD_SERVICE_RECORD csr
       SET STATUS = 'Active'
     WHERE EXISTS (
         SELECT 1
           FROM PAYS py
           JOIN SERVICE_ASSIGNMENT sa
             ON sa.RECORD_ID = py.RECORD_ID
          WHERE py.PAYMENT_ID = p_payment_id
            AND py.RECORD_ID = csr.RECORD_ID
            AND UPPER(NVL(sa.STATUS, 'PENDING')) = 'ACTIVE'
     );
END PR_CONFIRM_PAYMENT;
/
-- Result: payment becomes Paid, the current date and method are saved,
-- and the related child service becomes Active.
-- Called by the provider assignment-response route.

-- Accepts or declines an assignment and creates a pending charge when required.
CREATE OR REPLACE PROCEDURE PR_PROVIDER_RESPOND_ASSIGNMENT (
-- OBJECT: PR_PROVIDER_RESPOND_ASSIGNMENT
-- CALLED FROM: autism-parent-backend/routes/providerRoutes.js assignment response route.
-- EXACT BACKEND CALL: PR_PROVIDER_RESPOND_ASSIGNMENT(:providerId, :assignmentId, :action, :paymentCreated, :paymentRequired);
-- DECLINE: Assignment Declined kore.
-- ACCEPT: Assignment Active kore and service fee/payment state check kore.
-- PAYMENT NAI: PAYMENT and PAYS automatically create kore; child service Pending.
-- PAYMENT LAGE NA/PAID: Child service Active kore.
    p_provider_id      IN NUMBER,
    p_assignment_id    IN NUMBER,
    p_action           IN VARCHAR2,
    p_payment_created  OUT NUMBER,
    p_payment_required OUT NUMBER
)
AUTHID DEFINER
IS
    v_record_id     SERVICE_ASSIGNMENT.RECORD_ID%TYPE;
    v_status        SERVICE_ASSIGNMENT.STATUS%TYPE;
    v_org_ser_id    CHILD_SERVICE_RECORD.ORG_SER_ID%TYPE;
    v_parent_id     CHILD_PROFILE.PARENT_ID%TYPE;
    v_fee           ORGANISATION_SERVICE.FEE%TYPE;
    v_paid_count    NUMBER;
    v_pending_count NUMBER;
    v_payment_id    PAYMENT.PAYMENT_ID%TYPE;
    v_action        VARCHAR2(20) := UPPER(TRIM(p_action));
BEGIN
    p_payment_created := 0;
    p_payment_required := 0;

    IF v_action IS NULL OR v_action NOT IN ('ACCEPT', 'DECLINE') THEN
        RAISE_APPLICATION_ERROR(-20004, 'Assignment action must be ACCEPT or DECLINE.');
    END IF;

    SELECT sa.RECORD_ID, sa.STATUS, csr.ORG_SER_ID, c.PARENT_ID, NVL(os.FEE, 0)
      INTO v_record_id, v_status, v_org_ser_id, v_parent_id, v_fee
      FROM SERVICE_ASSIGNMENT sa
      JOIN CHILD_SERVICE_RECORD csr ON csr.RECORD_ID = sa.RECORD_ID
      JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
      JOIN ORGANISATION_SERVICE os ON os.ORG_SER_ID = csr.ORG_SER_ID
      JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sa.PROVIDER_ID
     WHERE sa.ASSIGNMENT_ID = p_assignment_id
       AND sa.PROVIDER_ID = p_provider_id
       AND UPPER(NVL(e.STATUS, 'ACTIVE')) = 'ACTIVE'
       FOR UPDATE OF sa.STATUS;

    IF UPPER(NVL(v_status, 'PENDING')) <> 'PENDING' THEN
        RAISE_APPLICATION_ERROR(-20005, 'This assignment has already been responded to.');
    END IF;

    IF v_action = 'DECLINE' THEN
        UPDATE SERVICE_ASSIGNMENT SET STATUS = 'Declined'
         WHERE ASSIGNMENT_ID = p_assignment_id;
        RETURN;
    END IF;

    UPDATE SERVICE_ASSIGNMENT SET STATUS = 'Active'
     WHERE ASSIGNMENT_ID = p_assignment_id;

    SELECT COUNT(*) INTO v_paid_count
      FROM PAYS py
      JOIN PAYMENT p ON p.PAYMENT_ID = py.PAYMENT_ID
     WHERE py.RECORD_ID = v_record_id
       AND UPPER(NVL(p.STATUS, 'PENDING')) = 'PAID';

    IF v_fee > 0 AND v_paid_count = 0 THEN
        p_payment_required := 1;
        SELECT COUNT(*) INTO v_pending_count
          FROM PAYS py
          JOIN PAYMENT p ON p.PAYMENT_ID = py.PAYMENT_ID
         WHERE py.RECORD_ID = v_record_id
           AND UPPER(NVL(p.STATUS, 'PENDING')) IN ('PENDING', 'VERIFICATION PENDING');

        IF v_pending_count = 0 THEN
            INSERT INTO PAYMENT (PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
            VALUES (SEQ_PAYMENT_ID.NEXTVAL, v_org_ser_id, v_fee, NULL, NULL, 'Pending')
            RETURNING PAYMENT_ID INTO v_payment_id;

            INSERT INTO PAYS (PAYMENT_ID, PARENT_ID, RECORD_ID)
            VALUES (v_payment_id, v_parent_id, v_record_id);
            p_payment_created := 1;
        END IF;
        UPDATE CHILD_SERVICE_RECORD SET STATUS = 'Pending' WHERE RECORD_ID = v_record_id;
    ELSE
        UPDATE CHILD_SERVICE_RECORD SET STATUS = 'Active' WHERE RECORD_ID = v_record_id;
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20006, 'Assignment was not found for this active provider.');
END PR_PROVIDER_RESPOND_ASSIGNMENT;
/

-- Cancelling a service closes its assignment and requests a refund when needed.

-- Called by the parent service-cancellation route.

CREATE OR REPLACE PROCEDURE PR_CANCEL_SERVICE (
-- OBJECT: PR_CANCEL_SERVICE
-- CALLED FROM: autism-parent-backend/routes/parentRoutes.js cancellation route.
-- EXACT BACKEND CALL: PR_CANCEL_SERVICE(:parentId, :recordId, :cancelReason, :refundRequested);
-- CHECKS: Service parent-er kina and already closed kina.
-- ACTION: Service/assignment Cancelled; reason and cancellation date save.
-- PAYMENT: Paid hole Refund Requested; unpaid pending charge hole Cancelled.
    p_parent_id        IN NUMBER,
    p_record_id        IN NUMBER,
    p_cancel_reason    IN VARCHAR2,
    p_refund_requested OUT NUMBER
)
AUTHID DEFINER
IS
    v_status CHILD_SERVICE_RECORD.STATUS%TYPE;
BEGIN
    p_refund_requested := 0;

    SELECT csr.STATUS
      INTO v_status
      FROM CHILD_SERVICE_RECORD csr
      JOIN CHILD_PROFILE c ON c.CHILD_ID = csr.CHILD_ID
     WHERE csr.RECORD_ID = p_record_id
       AND c.PARENT_ID = p_parent_id
     FOR UPDATE OF csr.STATUS;

    IF UPPER(NVL(v_status, 'PENDING')) IN ('COMPLETED', 'INACTIVE', 'CANCELLED') THEN
        RAISE_APPLICATION_ERROR(-20007, 'Completed, inactive or already cancelled services cannot be cancelled.');
    END IF;

    UPDATE CHILD_SERVICE_RECORD
       SET STATUS = 'Cancelled',
           CANCEL_REASON = SUBSTR(TRIM(p_cancel_reason), 1, 500),
           CANCELLED_AT = SYSDATE
     WHERE RECORD_ID = p_record_id;

    UPDATE SERVICE_ASSIGNMENT
       SET STATUS = 'Cancelled'
     WHERE RECORD_ID = p_record_id
       AND UPPER(NVL(STATUS, 'PENDING')) IN ('PENDING', 'ACTIVE');

    UPDATE PAYMENT p
       SET p.STATUS = 'Cancelled'
     WHERE UPPER(NVL(p.STATUS, 'PENDING')) IN ('PENDING', 'VERIFICATION PENDING')
       AND EXISTS (
           SELECT 1 FROM PAYS py
            WHERE py.PAYMENT_ID = p.PAYMENT_ID
              AND py.PARENT_ID = p_parent_id
              AND py.RECORD_ID = p_record_id
       );

    UPDATE PAYMENT p
       SET p.STATUS = 'Refund Requested'
     WHERE UPPER(NVL(p.STATUS, 'PENDING')) = 'PAID'
       AND p.PAYMENT_ID = (
           SELECT MAX(py2.PAYMENT_ID)
             FROM PAYS py2
             JOIN PAYMENT p2 ON p2.PAYMENT_ID = py2.PAYMENT_ID
            WHERE py2.PARENT_ID = p_parent_id
              AND py2.RECORD_ID = p_record_id
              AND UPPER(NVL(p2.STATUS, 'PENDING')) = 'PAID'
       )
       AND EXISTS (
           SELECT 1 FROM PAYS py
            WHERE py.PAYMENT_ID = p.PAYMENT_ID
              AND py.PARENT_ID = p_parent_id
              AND py.RECORD_ID = p_record_id
       );

    IF SQL%ROWCOUNT > 0 THEN
        p_refund_requested := 1;
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20008, 'Service record was not found for this parent.');
END PR_CANCEL_SERVICE;
/
