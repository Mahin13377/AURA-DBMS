import { CalendarDays, Check, Circle, Clock3, CreditCard, Search, UserRound, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader, ProgressBar, StatusBadge } from '../components/UI'
import { useParentPortal } from '../contexts/ParentPortalContext'
import { cancelParentEnrollment } from '../utils/parentApi'
import { progressPercent } from '../utils/parentDisplay'

function journeyFor(item, payment) {
  const recordStatus = String(item.status || '').toUpperCase()
  const assignmentStatus = String(item.assignmentStatus || '').toUpperCase()
  const paymentStatus = String(payment?.status || '').toUpperCase()
  const feeRequired = Number(item.fee || 0) > 0

  const assigned = Boolean(item.assignmentId)
  const providerAccepted = assignmentStatus === 'ACTIVE'
  const paymentDone = !feeRequired || paymentStatus === 'PAID'
  const serviceActive = recordStatus === 'ACTIVE' || recordStatus === 'COMPLETED'
  const completed = recordStatus === 'COMPLETED'

  return [
    { label: 'Request submitted', done: true },
    { label: 'Provider assigned', done: assigned },
    { label: 'Provider accepted', done: providerAccepted },
    { label: feeRequired ? 'Payment completed' : 'No payment required', done: paymentDone },
    { label: 'Service active', done: serviceActive },
    { label: 'Achieved', done: completed },
  ]
}

function displayStatusFor(item, payment) {
  const assignmentStatus = String(item.assignmentStatus || '').toUpperCase()
  const recordStatus = String(item.status || '').toUpperCase()
  const paymentStatus = String(payment?.status || '').toUpperCase()

  if (recordStatus === 'CANCELLED' && paymentStatus === 'REFUND REQUESTED') return 'Cancelled · Refund requested'
  if (recordStatus === 'CANCELLED') return 'Cancelled'
  if (recordStatus === 'COMPLETED') return 'Achieved'
  if (recordStatus === 'ACTIVE') return 'Active'
  if (payment && paymentStatus === 'PENDING' && assignmentStatus === 'ACTIVE') return 'Payment required'
  if (assignmentStatus === 'PENDING') return 'Provider acceptance pending'
  if (assignmentStatus === 'DECLINED') return 'Waiting for reassignment'
  if (recordStatus === 'PENDING') return 'Waiting for HR approval'
  return item.status || 'Unknown'
}

function cancellationActionFor(item, payment) {
  const assignmentStatus = String(item.assignmentStatus || '').toUpperCase()
  const paymentStatus = String(payment?.status || '').toUpperCase()
  if (paymentStatus === 'PAID') return { label: 'Cancel service', confirmation: `Cancel ${item.service} for ${item.childName}? The paid charge will be marked Refund Requested for HR review.` }
  if (assignmentStatus === 'ACTIVE') return { label: 'Reject service', confirmation: `Reject and cancel ${item.service} for ${item.childName}? The provider assignment and any pending charge will be cancelled.` }
  if (item.assignmentId) return { label: 'Cancel request', confirmation: `Cancel the ${item.service} request for ${item.childName}? The provider assignment will also be cancelled.` }
  return { label: 'Withdraw request', confirmation: `Withdraw the ${item.service} request for ${item.childName}?` }
}

export default function Enrollments() {
  const { parentId, enrollments, payments, loading, error, refresh } = useParentPortal()
  const [workingId, setWorkingId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

  const cancelService = async (item, payment) => {
    const action = cancellationActionFor(item, payment)
    const confirmed = window.confirm(action.confirmation)
    if (!confirmed) return

    setWorkingId(item.recordId)
    setActionError('')
    setSuccess('')
    try {
      const result = await cancelParentEnrollment(parentId, item.recordId)
      setSuccess(result.message || 'Service cancelled successfully.')
      await refresh()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setWorkingId(null)
    }
  }

  if (loading) return <section className="panel empty-state"><h3>Loading enrollments...</h3></section>
  if (error) return <section className="panel empty-state"><h3>Could not load enrollments</h3><p>{error}</p></section>

  return (
    <>
      <PageHeader eyebrow="SERVICE JOURNEY" title="My Enrollments" description="Follow every requested service from parent request through provider assignment, payment, active care and completion." icon={<CalendarDays size={24} />} />
      {actionError && <div className="form-message error">{actionError}</div>}
      {success && <div className="form-message success">{success}</div>}

      {enrollments.length ? (
        <div className="enrollment-grid">
          {enrollments.map((item) => {
            const payment = payments.find((entry) => Number(entry.recordId) === Number(item.recordId))
            const displayStatus = displayStatusFor(item, payment)
            const journey = journeyFor(item, payment)
            const recordStatus = String(item.status || '').toUpperCase()
            const canCancel = ['PENDING', 'ACTIVE', 'INACTIVE'].includes(recordStatus)
            const cancellationAction = cancellationActionFor(item, payment)

            return (
              <article className="panel enrollment-card service-journey-card" key={item.recordId}>
                <div className="panel-head">
                  <div><h2>{item.service}</h2><p>{item.organisation} · {item.childName}</p></div>
                  <StatusBadge>{displayStatus}</StatusBadge>
                </div>

                <div className="enrollment-info">
                  <span><UserRound size={15} /> {item.therapist || 'Provider to be assigned'}</span>
                  <span><CalendarDays size={15} /> {item.schedule || 'Schedule appears after assignment'}</span>
                  <span><Clock3 size={15} /> Attendance: {item.attendance}</span>
                </div>

                <div className="service-journey">
                  {recordStatus === 'CANCELLED' ? (
                    <div className="service-journey-cancelled"><XCircle size={18} /><div><strong>Service cancelled</strong><span>{String(payment?.status || '').toUpperCase() === 'REFUND REQUESTED' ? 'The paid charge is awaiting HR refund review.' : 'The provider assignment and service are no longer active.'}</span></div></div>
                  ) : journey.map((step, index) => {
                    const previousDone = index === 0 || journey[index - 1].done
                    const isCurrent = !step.done && previousDone
                    return (
                      <div className={`service-journey-step ${step.done ? 'done' : ''} ${isCurrent ? 'current' : ''}`} key={step.label}>
                        <div className="service-journey-marker">{step.done ? <Check size={13} /> : <Circle size={10} />}</div>
                        <span>{step.label}</span>
                      </div>
                    )
                  })}
                </div>

                <div className="service-payment-summary">
                  <div><span>Service fee</span><strong>{item.fee == null ? 'Not set' : `৳ ${item.fee}`}</strong></div>
                  <div><span>Payment</span><strong>{Number(item.fee || 0) <= 0 ? 'Not required' : payment?.status || (String(item.assignmentStatus || '').toUpperCase() === 'ACTIVE' ? 'Preparing charge' : 'Not due yet')}</strong></div>
                  <div><span>Record ID</span><strong>#{item.recordId}</strong></div>
                </div>

                <div className="progress-label"><span>Progress level</span><strong>{item.progressLevel || 'Not started'}</strong></div>
                <ProgressBar value={progressPercent(item.progressLevel)} />

                <div className="card-actions enrollment-actions">
                  <Link className="btn btn-outline" to="/attendance">Attendance</Link>
                  <Link className="btn btn-outline" to="/progress">Progress</Link>
                  {payment && String(payment.status || '').toUpperCase() === 'PENDING' && (
                    <Link className="btn btn-primary" to="/payments"><CreditCard size={15} /> Pay now</Link>
                  )}
                  {canCancel && (
                    <button className="btn btn-danger-soft" type="button" disabled={workingId === item.recordId} onClick={() => cancelService(item, payment)}>
                      <XCircle size={15} /> {workingId === item.recordId ? 'Cancelling…' : cancellationAction.label}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <section className="panel empty-state"><Search size={25} /><h3>No enrollments yet</h3><p>When you request a service, its full journey will appear here.</p><Link to="/services" className="btn btn-primary">Find Services</Link></section>
      )}
    </>
  )
}
