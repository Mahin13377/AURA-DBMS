import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { DollarSign, Edit3, Eye, PhoneCall, Plus, RefreshCw, Save, Search, Stethoscope, Trash2, UserCheck, UserRound, UserX, X } from 'lucide-react'
import { StatusBadge } from '../components/UI'
import {
  createHrPayment,
  decideHrRefund,
  deleteHrParent,
  getHrParentDetails,
  getHrParents,
  updateHrChildMedical,
  updateHrChildStatus,
  updateHrParentStatus,
  updateHrPayment,
} from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { getHrAccess } from '../utils/hrPermissions'

function safeText(value, fallback = '—') {
  return value == null || value === '' ? fallback : value
}

const blankPayment = { amount: '', method: '', status: 'Pending', paymentDate: '' }

export default function HrParents() {
  const session = getEmployeeSession()
  const access = getHrAccess(session)
  const location = useLocation()
  const navigate = useNavigate()
  const handledPaymentReview = useRef('')
  const [parents, setParents] = useState([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [details, setDetails] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [workingId, setWorkingId] = useState(null)
  const [childWorkingId, setChildWorkingId] = useState(null)
  const [medicalEditId, setMedicalEditId] = useState(null)
  const [medicalForm, setMedicalForm] = useState({ diagnosisType: '', severityLevel: '', medicalHistory: '' })
  const [medicalSaving, setMedicalSaving] = useState(false)
  const [canDelete, setCanDelete] = useState(false)
  const [chargeRecord, setChargeRecord] = useState(null)
  const [chargeForm, setChargeForm] = useState(blankPayment)
  const [paymentEdit, setPaymentEdit] = useState(null)
  const [paymentForm, setPaymentForm] = useState(blankPayment)
  const [paymentSaving, setPaymentSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getHrParents(session.employeeId)
      setParents(data.parents || [])
      setCanDelete(Boolean(data.canDelete))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return parents.filter((parent) => {
      const matchesStatus = statusFilter === 'ALL' || String(parent.PARENT_STATUS || 'Active').toUpperCase() === statusFilter
      if (!matchesStatus) return false
      if (!q) return true
      return [parent.NAME, parent.EMAIL, parent.PHONE, parent.NID, parent.OCCUPATION, parent.AREA, parent.DISTRICT, parent.PARENT_STATUS]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    })
  }, [parents, query, statusFilter])

  const openDetails = async (parentId, preserveForms = false, scrollToTop = false) => {
    setDetailsLoading(true)
    setError('')
    if (!preserveForms) {
      setChargeRecord(null)
      setPaymentEdit(null)
      setMedicalEditId(null)
    }
    try {
      const data = await getHrParentDetails(session.employeeId, parentId)
      setDetails(data)
      setCanDelete(Boolean(data.canDelete))
      if (scrollToTop) {
        requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        })
      }
      return data
    } catch (err) {
      setError(err.message)
      return null
    } finally {
      setDetailsLoading(false)
    }
  }

  const changeStatus = async (parent) => {
    const current = String(parent.PARENT_STATUS || 'Active').toUpperCase()
    const next = current === 'ACTIVE' ? 'Inactive' : 'Active'
    const action = next === 'Inactive' ? 'deactivate' : 'reactivate'
    if (!window.confirm(`Are you sure you want to ${action} ${parent.NAME}'s parent account?`)) return

    setWorkingId(parent.USER_ID)
    setError('')
    setMessage('')
    try {
      const result = await updateHrParentStatus(session.employeeId, parent.USER_ID, next)
      setMessage(result.message)
      await load()
      if (details?.parent?.USER_ID === parent.USER_ID) await openDetails(parent.USER_ID, true)
    } catch (err) {
      setError(err.message)
    } finally {
      setWorkingId(null)
    }
  }

  const changeChildStatus = async (child) => {
    if (!details?.parent?.USER_ID) return
    const current = String(child.STATUS || 'Active').toUpperCase()
    const next = current === 'ACTIVE' ? 'Inactive' : 'Active'
    if (!window.confirm(`${next === 'Inactive' ? 'Deactivate' : 'Reactivate'} ${child.NAME}'s child profile?`)) return

    setChildWorkingId(child.CHILD_ID)
    setError('')
    setMessage('')
    try {
      const result = await updateHrChildStatus(session.employeeId, details.parent.USER_ID, child.CHILD_ID, next)
      setMessage(result.message)
      await openDetails(details.parent.USER_ID, true)
    } catch (err) {
      setError(err.message)
    } finally {
      setChildWorkingId(null)
    }
  }

  const startMedicalEdit = (child) => {
    setMedicalEditId(child.CHILD_ID)
    setMedicalForm({
      diagnosisType: child.DIAGNOSIS_TYPE || '',
      severityLevel: child.SEVERITY_LEVEL || '',
      medicalHistory: child.MEDICAL_HISTORY || '',
    })
    setError('')
    setMessage('')
  }

  const cancelMedicalEdit = () => {
    setMedicalEditId(null)
    setMedicalForm({ diagnosisType: '', severityLevel: '', medicalHistory: '' })
  }

  const saveMedicalAssessment = async (event, child) => {
    event.preventDefault()
    if (!details?.parent?.USER_ID) return
    setMedicalSaving(true)
    setError('')
    setMessage('')
    try {
      const result = await updateHrChildMedical(session.employeeId, child.CHILD_ID, medicalForm)
      setMessage(result.message || 'Child medical assessment updated.')
      cancelMedicalEdit()
      await openDetails(details.parent.USER_ID, true)
    } catch (err) {
      setError(err.message)
    } finally {
      setMedicalSaving(false)
    }
  }

  const startCharge = (row) => {
    setPaymentEdit(null)
    setChargeRecord(row)
    setChargeForm({ ...blankPayment, amount: row.FEE == null ? '' : String(row.FEE) })
    setError('')
    setMessage('')
  }

  const saveCharge = async (e) => {
    e.preventDefault()
    if (!details?.parent?.USER_ID || !chargeRecord) return
    setPaymentSaving(true)
    setError('')
    setMessage('')
    try {
      const result = await createHrPayment(session.employeeId, details.parent.USER_ID, {
        recordId: chargeRecord.RECORD_ID,
        amount: Number(chargeForm.amount),
      })
      setMessage(result.message)
      setChargeRecord(null)
      await openDetails(details.parent.USER_ID, true)
    } catch (err) {
      setError(err.message)
    } finally {
      setPaymentSaving(false)
    }
  }

  const startPaymentEdit = (payment, confirmSubmittedPayment = false) => {
    const submittedForVerification = String(payment.STATUS || '').toUpperCase() === 'VERIFICATION PENDING'
    setChargeRecord(null)
    setPaymentEdit(payment)
    setPaymentForm({
      amount: payment.AMOUNT == null ? '' : String(payment.AMOUNT),
      method: payment.METHOD || '',
      status: confirmSubmittedPayment && submittedForVerification ? 'Paid' : payment.STATUS || 'Pending',
      paymentDate: payment.PAYMENT_DATE || '',
    })
    setError('')
    setMessage('')
  }

  const openPaymentReview = async (parentId, paymentId) => {
    const data = await openDetails(parentId, false, false)
    if (!data) return

    const payment = (data.payments || []).find((row) => Number(row.PAYMENT_ID) === Number(paymentId))
    if (!payment) {
      setError('The submitted payment could not be found for this parent. It may already have been updated.')
      return
    }
    if (!data.canManagePayments || Number(payment.ORG_ID) !== Number(data.organisationId)) {
      setError('You do not have permission to review this organisation\'s payment.')
      return
    }

    startPaymentEdit(payment, true)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.getElementById(`payment-review-${payment.PAYMENT_ID}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    })
  }

  useEffect(() => {
    const review = location.state
    const parentId = Number(review?.parentId)
    const paymentId = Number(review?.paymentId)
    if (!review?.reviewPayment || !Number.isFinite(parentId) || !Number.isFinite(paymentId)) return

    const reviewKey = `${parentId}:${paymentId}`
    if (handledPaymentReview.current === reviewKey) return
    handledPaymentReview.current = reviewKey

    openPaymentReview(parentId, paymentId).finally(() => {
      navigate(location.pathname, { replace: true, state: null })
    })
  }, [location.state])

  const savePayment = async (e) => {
    e.preventDefault()
    if (!paymentEdit || !details?.parent?.USER_ID) return
    setPaymentSaving(true)
    setError('')
    setMessage('')
    try {
      const result = await updateHrPayment(session.employeeId, paymentEdit.PAYMENT_ID, {
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        status: paymentForm.status,
        paymentDate: paymentForm.paymentDate || null,
      })
      setMessage(result.message)
      setPaymentEdit(null)
      await openDetails(details.parent.USER_ID, true)
    } catch (err) {
      setError(err.message)
    } finally {
      setPaymentSaving(false)
    }
  }

  const saveRefundDecision = async (decision) => {
    if (!paymentEdit || !details?.parent?.USER_ID) return
    const approving = decision === 'Approve'
    const confirmation = approving
      ? 'Confirm that the money has actually been returned to the parent? This will mark the payment as Refunded.'
      : 'Reject this refund request? The payment will return to Paid, but the cancelled service will remain cancelled.'
    if (!window.confirm(confirmation)) return

    setPaymentSaving(true)
    setError('')
    setMessage('')
    try {
      const result = await decideHrRefund(session.employeeId, paymentEdit.PAYMENT_ID, decision)
      setMessage(result.message)
      setPaymentEdit(null)
      await openDetails(details.parent.USER_ID, true)
    } catch (err) {
      setError(err.message)
    } finally {
      setPaymentSaving(false)
    }
  }

  const chargeActionFor = (row) => {
    const currentStatuses = new Set(['PENDING', 'VERIFICATION PENDING', 'PAID', 'REFUND REQUESTED'])
    const hasCurrentPayment = (details?.payments || []).some((payment) => (
      Number(payment.RECORD_ID) === Number(row.RECORD_ID)
      && currentStatuses.has(String(payment.STATUS || 'Pending').toUpperCase())
    ))
    const serviceCanBeCharged = ['PENDING', 'ACTIVE'].includes(String(row.STATUS || 'Pending').toUpperCase())
    const belongsToOrganisation = Number(row.ORG_ID) === Number(details?.organisationId)

    if (!belongsToOrganisation) return { allowed: false, label: 'Other organisation' }
    if (hasCurrentPayment) return { allowed: false, label: 'Current charge exists' }
    if (!serviceCanBeCharged) return { allowed: false, label: 'Unavailable' }
    return { allowed: Boolean(details?.canManagePayments), label: details?.canManagePayments ? 'Create charge' : 'View only' }
  }

  const permanentlyDelete = async (parent) => {
    const confirmation = window.confirm(
      `PERMANENT DELETE\n\nDelete ${parent.NAME} and all of this parent's children, enrollments, attendance, assignments, referrals and linked payment history?\n\nThis cannot be undone.`
    )
    if (!confirmation) return

    setWorkingId(parent.USER_ID)
    setError('')
    setMessage('')
    try {
      const result = await deleteHrParent(session.employeeId, parent.USER_ID)
      setMessage(result.message)
      if (details?.parent?.USER_ID === parent.USER_ID) setDetails(null)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setWorkingId(null)
    }
  }

  return (
    <div className="employee-page employee-functional-page hr-parents-page">
      <section className="employee-section-heading functional-heading-action">
        <div className="employee-round-icon"><UserRound size={23} /></div>
        <div>
          <div className="employee-section-kicker">HR WORKSPACE</div>
          <h1>Parents</h1>
          <p>Review parent accounts, emergency contacts, linked children, service history, payments, and account status.</p>
        </div>
        <div className="functional-source-chip">Oracle · PARENT</div>
      </section>

      {!access.canManageParents && <div className="employee-permission-note">Low permission: parent accounts are read-only.</div>}
      {error && <div className="employee-inline-error">{error}</div>}
      {message && <div className="employee-inline-success">{message}</div>}

      {detailsLoading && <section className="employee-panel functional-panel"><div className="employee-empty-state">Loading parent details…</div></section>}

      {details && !detailsLoading && (
        <section className="employee-panel functional-panel parent-detail-panel">
          <div className="parent-detail-heading">
            <div>
              <div className="employee-section-kicker">PARENT DETAILS</div>
              <h2>{details.parent.NAME}</h2>
              <p>{details.parent.EMAIL} · Parent #{details.parent.USER_ID}</p>
            </div>
            <div className="parent-detail-actions">
              <StatusBadge>{details.parent.PARENT_STATUS || 'Active'}</StatusBadge>
              <button className="icon-close-button" type="button" onClick={() => setDetails(null)} aria-label="Close parent details"><X size={17} /></button>
            </div>
          </div>

          <div className="parent-detail-summary-grid">
            <div><span>NID</span><strong>{safeText(details.parent.NID)}</strong></div>
            <div><span>Phone</span><strong>{safeText(details.parent.PHONE)}</strong></div>
            <div><span>Relationship</span><strong>{safeText(details.parent.RELATIONSHIP_TO_CHILD)}</strong></div>
            <div><span>Occupation</span><strong>{safeText(details.parent.OCCUPATION)}</strong></div>
            <div><span>Gender</span><strong>{safeText(details.parent.GENDER)}</strong></div>
            <div><span>Location</span><strong>{[details.parent.AREA, details.parent.DISTRICT].filter(Boolean).join(', ') || '—'}</strong></div>
          </div>

          <div className="parent-detail-section">
            <h3>Emergency Contacts <span>{details.emergencyContacts?.length || 0}</span></h3>
            <div className="hr-emergency-list">
              {(details.emergencyContacts || []).map((contact) => <div key={contact}><PhoneCall size={15} /><strong>{contact}</strong></div>)}
              {!details.emergencyContacts?.length && <div className="employee-empty-state compact">No emergency contacts recorded.</div>}
            </div>
          </div>

          <div className="parent-detail-section">
            <h3>Children <span>{details.children?.length || 0}</span></h3>
            <div className="parent-mini-grid">
              {(details.children || []).map((child) => (
                <article key={child.CHILD_ID} className={`parent-mini-card ${medicalEditId === child.CHILD_ID ? 'medical-editing' : ''}`}>
                  <div className="parent-child-card-heading"><div><strong>{child.NAME}</strong><small>Child #{child.CHILD_ID}</small></div><Stethoscope size={16} /></div>
                  <div className="parent-child-clinical"><span>Blood group</span><strong>{safeText(child.BLOOD_GROUP, 'Not recorded')}</strong><span>Diagnosis</span><strong>{safeText(child.DIAGNOSIS_TYPE, 'Awaiting assessment')}</strong><span>Severity</span><strong>{safeText(child.SEVERITY_LEVEL, 'Not assessed')}</strong><span>Medical history</span><strong>{safeText(child.MEDICAL_HISTORY, 'Not recorded')}</strong></div>
                  <div className="child-status-row"><StatusBadge>{child.STATUS || 'Active'}</StatusBadge>
                    {details.canManageChildren && <button className="table-status-button" type="button" disabled={childWorkingId === child.CHILD_ID} onClick={() => changeChildStatus(child)}>{String(child.STATUS || 'Active').toUpperCase() === 'ACTIVE' ? <UserX size={13} /> : <UserCheck size={13} />} {String(child.STATUS || 'Active').toUpperCase() === 'ACTIVE' ? 'Set Inactive' : 'Set Active'}</button>}
                  </div>
                  {details.canManageChildren && medicalEditId !== child.CHILD_ID && <button className="table-edit-button child-medical-edit-button" type="button" onClick={() => startMedicalEdit(child)}><Edit3 size={14} /> Edit medical assessment</button>}
                  {medicalEditId === child.CHILD_ID && <form className="medical-assessment-form hr-medical-assessment-form" onSubmit={(event) => saveMedicalAssessment(event, child)}>
                    <label><span>Diagnosis type</span><input maxLength="100" value={medicalForm.diagnosisType} onChange={(event) => setMedicalForm({ ...medicalForm, diagnosisType: event.target.value })} placeholder="Enter the professional diagnosis" /></label>
                    <label><span>Severity level</span><select value={medicalForm.severityLevel} onChange={(event) => setMedicalForm({ ...medicalForm, severityLevel: event.target.value })}><option value="">Not assessed</option><option>Not Applicable</option><option>Level 1 - Mild</option><option>Level 2 - Moderate</option><option>Level 3 - High support</option></select></label>
                    <label className="medical-form-wide"><span>Medical history</span><textarea rows="3" maxLength="500" value={medicalForm.medicalHistory} onChange={(event) => setMedicalForm({ ...medicalForm, medicalHistory: event.target.value })} placeholder="Add relevant clinical history" /></label>
                    <div className="medical-form-actions"><button className="attendance-secondary-button" type="button" onClick={cancelMedicalEdit} disabled={medicalSaving}><X size={15} /> Cancel</button><button className="attendance-save-button" type="submit" disabled={medicalSaving}><Save size={15} /> {medicalSaving ? 'Saving…' : 'Save assessment'}</button></div>
                  </form>}
                </article>
              ))}
              {!details.children?.length && <div className="employee-empty-state compact">No child profiles registered.</div>}
            </div>
          </div>

          <div className="parent-detail-section">
            <h3>Service Records <span>{details.enrollments?.length || 0}</span></h3>
            <div className="functional-table-wrap"><table className="functional-table parent-detail-table"><thead><tr><th>Child</th><th>Service</th><th>Organisation</th><th>Progress</th><th>Status</th><th>Charge</th></tr></thead><tbody>
              {(details.enrollments || []).map((row) => {
                const chargeAction = chargeActionFor(row)
                return <tr key={row.RECORD_ID}><td><strong>{row.CHILD_NAME}</strong><small>Record #{row.RECORD_ID}</small></td><td>{row.SERVICE_NAME}<small>{row.FEE == null ? 'Fee not set' : `৳ ${row.FEE} / session`}</small></td><td>{row.ORGANISATION_NAME}</td><td>{safeText(row.PROGRESS_LEVEL)}</td><td><StatusBadge>{row.STATUS || 'Pending'}</StatusBadge></td><td>{chargeAction.allowed ? <button className="table-edit-button" type="button" onClick={() => startCharge(row)}><Plus size={14} /> Create charge</button> : <span className="read-only-label">{chargeAction.label}</span>}</td></tr>
              })}
              {!details.enrollments?.length && <tr><td colSpan="6" className="employee-empty-cell">No service records.</td></tr>}
            </tbody></table></div>

            {chargeRecord && <form className="payment-management-form" onSubmit={saveCharge}>
              <div className="payment-form-heading"><div><strong>Create charge</strong><small>Record #{chargeRecord.RECORD_ID} · {chargeRecord.SERVICE_NAME}</small></div><button className="icon-close-button" type="button" onClick={() => setChargeRecord(null)}><X size={16} /></button></div>
              <label><span>Amount *</span><input type="number" min="0.01" step="0.01" value={chargeForm.amount} onChange={(e) => setChargeForm({ ...chargeForm, amount: e.target.value })} required /></label>
              <p className="field-help">The new charge is Pending. The parent must submit it for verification; only then can HR record method/date and confirm it as Paid.</p>
              <button className="attendance-save-button" disabled={paymentSaving}><DollarSign size={15} /> {paymentSaving ? 'Saving…' : 'Create charge'}</button>
            </form>}
          </div>

          <div className="parent-detail-section">
            <h3>Payments <span>{details.payments?.length || 0}</span></h3>
            <div className="functional-table-wrap"><table className="functional-table parent-detail-table"><thead><tr><th>ID</th><th>Service</th><th>Amount</th><th>Date</th><th>Method</th><th>Status</th><th>Action</th></tr></thead><tbody>
              {(details.payments || []).map((row) => {
                const paymentStatus = String(row.STATUS || '').toUpperCase()
                const awaitingVerification = paymentStatus === 'VERIFICATION PENDING'
                const awaitingRefund = paymentStatus === 'REFUND REQUESTED'
                const editablePending = paymentStatus === 'PENDING'
                const canAct = details.canManagePayments
                  && Number(row.ORG_ID) === Number(details.organisationId)
                  && (editablePending || awaitingVerification || awaitingRefund)
                return <tr key={row.PAYMENT_ID}><td>#{row.PAYMENT_ID}</td><td>{row.SERVICE_NAME}<small>{row.ORGANISATION_NAME}</small></td><td>৳ {row.AMOUNT ?? 0}</td><td>{row.PAYMENT_DATE || '—'}</td><td>{row.METHOD || '—'}</td><td><StatusBadge>{row.STATUS || 'Pending'}</StatusBadge></td><td>{canAct ? <button className={`table-edit-button ${awaitingVerification ? 'payment-verify-button' : ''} ${awaitingRefund ? 'payment-refund-button' : ''}`} type="button" onClick={() => startPaymentEdit(row, awaitingVerification)}>{awaitingRefund || awaitingVerification ? <DollarSign size={14} /> : <Edit3 size={14} />} {awaitingRefund ? 'Review refund' : awaitingVerification ? 'Verify payment' : 'Edit pending charge'}</button> : <span className="read-only-label">Read only</span>}</td></tr>
              })}
              {!details.payments?.length && <tr><td colSpan="7" className="employee-empty-cell">No payment records.</td></tr>}
            </tbody></table></div>

            {paymentEdit && <form id={`payment-review-${paymentEdit.PAYMENT_ID}`} className={`payment-management-form ${String(paymentEdit.STATUS || '').toUpperCase() === 'VERIFICATION PENDING' ? 'payment-verification-form' : ''} ${String(paymentEdit.STATUS || '').toUpperCase() === 'REFUND REQUESTED' ? 'payment-refund-form' : ''}`} onSubmit={String(paymentEdit.STATUS || '').toUpperCase() === 'REFUND REQUESTED' ? (event) => event.preventDefault() : savePayment}>
              <div className="payment-form-heading"><div><strong>{String(paymentEdit.STATUS || '').toUpperCase() === 'REFUND REQUESTED' ? 'Review refund for' : String(paymentEdit.STATUS || '').toUpperCase() === 'VERIFICATION PENDING' ? 'Verify' : 'Edit'} payment #{paymentEdit.PAYMENT_ID}</strong><small>{paymentEdit.SERVICE_NAME}</small></div><button className="icon-close-button" type="button" onClick={() => setPaymentEdit(null)}><X size={16} /></button></div>
              {String(paymentEdit.STATUS || '').toUpperCase() === 'REFUND REQUESTED' ? <>
                <p className="payment-refund-note">Only confirm the refund after the money has actually been returned. Rejecting the request keeps the payment as Paid; it does not reactivate the cancelled service.</p>
                <div className="refund-review-summary"><div><span>Amount</span><strong>৳ {paymentEdit.AMOUNT ?? 0}</strong></div><div><span>Original method</span><strong>{paymentEdit.METHOD || 'Not recorded'}</strong></div><div><span>Payment date</span><strong>{paymentEdit.PAYMENT_DATE || 'Not recorded'}</strong></div><div><span>Current status</span><StatusBadge>{paymentEdit.STATUS}</StatusBadge></div></div>
                <div className="refund-decision-actions"><button className="attendance-secondary-button" type="button" disabled={paymentSaving} onClick={() => saveRefundDecision('Reject')}><X size={15} /> Reject refund (keep Paid)</button><button className="attendance-save-button refund-confirm-button" type="button" disabled={paymentSaving} onClick={() => saveRefundDecision('Approve')}><DollarSign size={15} /> {paymentSaving ? 'Saving…' : 'Confirm refunded'}</button></div>
              </> : <>
                {String(paymentEdit.STATUS || '').toUpperCase() === 'VERIFICATION PENDING' && <p className="payment-verification-note">The parent submitted this payment. Select the method you received, check the payment date, then save it as Paid. Confirming it activates the enrolled service.</p>}
                <label><span>Amount *</span><input type="number" min="0.01" step="0.01" value={paymentForm.amount} disabled={String(paymentEdit.STATUS || '').toUpperCase() === 'VERIFICATION PENDING'} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} required /></label>
                {String(paymentEdit.STATUS || '').toUpperCase() === 'VERIFICATION PENDING' && <>
                  <label><span>Payment method *</span><select required value={paymentForm.method} onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}><option value="">Select payment method</option><option>Cash</option><option>Mobile Banking</option><option>Bank Transfer</option><option>Card</option></select></label>
                  <label><span>Status</span><input value="Paid" disabled /></label>
                  <label><span>Payment date</span><input type="date" value={paymentForm.paymentDate} onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })} /></label>
                </>}
                {String(paymentEdit.STATUS || '').toUpperCase() === 'PENDING' && <>
                  <label><span>Status</span><input value="Pending" disabled /></label>
                  <p className="field-help">Only the charge amount can be corrected while Pending. The parent must submit payment before HR can record method/date and confirm Paid.</p>
                </>}
                <button className="attendance-save-button" disabled={paymentSaving}><Save size={15} /> {paymentSaving ? 'Saving…' : 'Save payment'}</button>
              </>}
            </form>}
          </div>

          <div className="parent-detail-section">
            <h3>Account Actions</h3>
            <div className="parent-account-actions">
              {access.canManageParents && <button className="parent-status-button" type="button" disabled={workingId === details.parent.USER_ID} onClick={() => changeStatus(details.parent)}>
                {String(details.parent.PARENT_STATUS || 'Active').toUpperCase() === 'ACTIVE' ? <UserX size={16} /> : <UserCheck size={16} />}
                {String(details.parent.PARENT_STATUS || 'Active').toUpperCase() === 'ACTIVE' ? 'Deactivate account' : 'Reactivate account'}
              </button>}
              {canDelete && <button className="parent-delete-button" type="button" disabled={workingId === details.parent.USER_ID} onClick={() => permanentlyDelete(details.parent)}><Trash2 size={16} /> Permanently delete</button>}
            </div>
            {!canDelete && <p className="parent-delete-note">Permanent deletion is restricted to a High-permission HR administrator.</p>}
          </div>
        </section>
      )}

      <section className="employee-panel functional-panel">
        <div className="functional-toolbar">
          <label className="assigned-search-box"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search parent, email, NID, occupation, area or district" /></label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select>
          <button className="attendance-refresh-button" type="button" onClick={load} disabled={loading}><RefreshCw size={15} /> {loading ? 'Loading…' : 'Refresh'}</button>
        </div>

        <div className="functional-table-wrap"><table className="functional-table"><thead><tr><th>Parent</th><th>Contact</th><th>NID</th><th>Children</th><th>Records</th><th>Status</th><th /></tr></thead><tbody>
          {filtered.map((parent) => (
            <tr key={parent.USER_ID}>
              <td><strong>{parent.NAME}</strong><small>#{parent.USER_ID} · {safeText(parent.OCCUPATION, 'Occupation not set')} · {[parent.AREA, parent.DISTRICT].filter(Boolean).join(', ') || 'Location not set'}</small></td>
              <td>{parent.EMAIL}<small>{parent.PHONE || 'No phone'}</small></td>
              <td>{parent.NID}</td>
              <td>{Number(parent.CHILD_COUNT || 0)}</td>
              <td><strong>{Number(parent.ENROLLMENT_COUNT || 0)} service</strong><small>{Number(parent.PAYMENT_COUNT || 0)} payments · {Number(parent.REFERRAL_COUNT || 0)} referrals</small></td>
              <td><StatusBadge>{parent.PARENT_STATUS || 'Active'}</StatusBadge></td>
              <td><button className="table-edit-button" type="button" onClick={() => openDetails(parent.USER_ID, false, true)}><Eye size={14} /> View</button></td>
            </tr>
          ))}
          {!loading && !filtered.length && <tr><td colSpan="7" className="employee-empty-cell">No parent accounts match the current filters.</td></tr>}
          {loading && <tr><td colSpan="7" className="employee-empty-cell">Loading parent accounts…</td></tr>}
        </tbody></table></div>
      </section>
    </div>
  )
}
