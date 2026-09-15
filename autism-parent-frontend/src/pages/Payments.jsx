import { CreditCard, Download, ReceiptText, RefreshCcw } from 'lucide-react'
import { useState } from 'react'
import { PageHeader, StatCard, StatusBadge } from '../components/UI'
import { useParentPortal } from '../contexts/ParentPortalContext'
import { submitParentPayment } from '../utils/parentApi'
import { formatDate } from '../utils/parentDisplay'

function downloadReceipt(payment) {
  const lines = [
    'AURA Payment Receipt',
    `Payment ID: ${payment.id}`,
    `Date: ${formatDate(payment.date)}`,
    ...(payment.refundDate ? [`Refund date: ${formatDate(payment.refundDate)}`] : []),
    `Child: ${payment.childName || '-'}`,
    `Service: ${payment.service}`,
    `Organisation: ${payment.organisation}`,
    `Method: ${payment.method || '-'}`,
    `Amount: BDT ${payment.amount}`,
    `Status: ${payment.status}`,
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `AURA-receipt-${payment.id}.txt`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export default function Payments() {
  const { parentId, payments, loading, error, refresh } = useParentPortal()
  const [workingId, setWorkingId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

  const paid = payments.filter((p) => String(p.status).toLowerCase() === 'paid').reduce((a, p) => a + Number(p.amount || 0), 0)
  const pending = payments.filter((p) => String(p.status).toLowerCase() === 'pending').reduce((a, p) => a + Number(p.amount || 0), 0)
  const underReview = payments.filter((p) => String(p.status).toLowerCase() === 'verification pending').reduce((a, p) => a + Number(p.amount || 0), 0)
  const refundRequested = payments.filter((p) => String(p.status).toLowerCase() === 'refund requested').reduce((a, p) => a + Number(p.amount || 0), 0)
  const refunded = payments.filter((p) => String(p.status).toLowerCase() === 'refunded').reduce((a, p) => a + Number(p.amount || 0), 0)

  const submitPayment = async (payment) => {
    const confirmed = window.confirm(
      `Confirm that you have completed the payment of ৳ ${payment.amount} for ${payment.service}? An employee will verify it and record the payment method.`
    )
    if (!confirmed) return

    setWorkingId(payment.id)
    setActionError('')
    setSuccess('')
    try {
      const result = await submitParentPayment(parentId, payment.id)
      setSuccess(result.message || 'Payment submitted for employee verification.')
      await refresh()
    } catch (err) {
      setActionError(err.message || 'Could not submit this payment.')
    } finally {
      setWorkingId(null)
    }
  }

  if (loading) return <section className="panel empty-state"><h3>Loading payments...</h3></section>
  if (error) return <section className="panel empty-state"><h3>Could not load payments</h3><p>{error}</p></section>

  return (
    <>
      <PageHeader eyebrow="BILLING" title="Payments" description="Complete the payment, then submit it here for verification. An authorised employee records the actual method and confirms the payment." icon={<CreditCard size={24} />} />
      {actionError && <div className="form-message error">{actionError}</div>}
      {success && <div className="form-message success">{success}</div>}
      <div className="stats-grid four">
        <StatCard icon={<CreditCard size={20} />} label="Paid" value={`৳ ${paid}`} helper="Recorded transactions" tone="green" />
        <StatCard icon={<ReceiptText size={20} />} label="Payment Due" value={`৳ ${pending}`} helper="Submit after completing payment" tone="amber" />
        <StatCard icon={<RefreshCcw size={20} />} label="Under Review" value={`৳ ${underReview}`} helper="Awaiting employee verification" tone="amber" />
        <StatCard icon={<RefreshCcw size={20} />} label="Refund Requested" value={`৳ ${refundRequested}`} helper="Waiting for HR review" tone="amber" />
        <StatCard icon={<RefreshCcw size={20} />} label="Refunded" value={`৳ ${refunded}`} helper="Refund completed by HR" tone="green" />
      </div>
      <section className="panel top-gap">
        <div className="panel-head"><div><h2>Payment History</h2><p>For a Pending charge, complete the payment and submit it for verification. You never choose or record the payment method.</p></div></div>
        {payments.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Payment ID</th><th>Payment date</th><th>Refund date</th><th>Child</th><th>Service</th><th>Method</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {payments.map((payment) => {
                  const paymentStatus = String(payment.status || '').toUpperCase()
                  const hasReceipt = ['PAID', 'REFUND REQUESTED', 'REFUNDED'].includes(paymentStatus)
                  return (
                    <tr key={payment.id}>
                      <td>{payment.id}</td>
                      <td>{formatDate(payment.date)}</td>
                      <td>{payment.refundDate ? formatDate(payment.refundDate) : '—'}</td>
                      <td>{payment.childName}</td>
                      <td>{payment.service}</td>
                      <td>{payment.method || 'Not recorded'}</td>
                      <td>৳ {payment.amount}</td>
                      <td><StatusBadge>{payment.status}</StatusBadge></td>
                      <td>
                        {paymentStatus === 'PENDING' ? (
                          <button className="btn btn-primary payment-submit-button" type="button" disabled={workingId === payment.id} onClick={() => submitPayment(payment)}>
                            <CreditCard size={15} /> {workingId === payment.id ? 'Submitting…' : 'Submit payment'}
                          </button>
                        ) : paymentStatus === 'VERIFICATION PENDING' ? (
                          <span className="read-only-label">Employee verification pending</span>
                        ) : paymentStatus === 'REFUNDED' ? (
                          <span className="read-only-label">Refund received from HR</span>
                        ) : hasReceipt ? (
                          <button className="table-action" onClick={() => downloadReceipt(payment)}><Download size={15} /> Receipt</button>
                        ) : <span className="read-only-label">No action available</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : <div className="empty-state compact"><h3>No payment history</h3><p>A payment will appear after a requested service is assigned to and accepted by a provider.</p></div>}
      </section>
    </>
  )
}
