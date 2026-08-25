import { CreditCard, Download, ReceiptText, RefreshCcw } from 'lucide-react'
import { PageHeader, StatCard, StatusBadge } from '../components/UI'
import { useParentPortal } from '../contexts/ParentPortalContext'
import { formatDate } from '../utils/parentDisplay'

function downloadReceipt(payment) {
  const lines = [
    'AURA Payment Receipt',
    `Payment ID: ${payment.id}`,
    `Date: ${formatDate(payment.date)}`,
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
  const { payments, loading, error } = useParentPortal()

  const paid = payments.filter((p) => String(p.status).toLowerCase() === 'paid').reduce((a, p) => a + Number(p.amount || 0), 0)
  const pending = payments.filter((p) => String(p.status).toLowerCase() === 'pending').reduce((a, p) => a + Number(p.amount || 0), 0)
  const refundRequested = payments.filter((p) => String(p.status).toLowerCase() === 'refund requested').reduce((a, p) => a + Number(p.amount || 0), 0)

  if (loading) return <section className="panel empty-state"><h3>Loading payments...</h3></section>
  if (error) return <section className="panel empty-state"><h3>Could not load payments</h3><p>{error}</p></section>

  return (
    <>
      <PageHeader eyebrow="BILLING" title="Payments" description="Payment records are read-only here. After receiving payment, an authorised employee records the method and confirms the status." icon={<CreditCard size={24} />} />
      <div className="stats-grid three">
        <StatCard icon={<CreditCard size={20} />} label="Paid" value={`৳ ${paid}`} helper="Recorded transactions" tone="green" />
        <StatCard icon={<ReceiptText size={20} />} label="Pending" value={`৳ ${pending}`} helper="Awaiting employee confirmation" tone="amber" />
        <StatCard icon={<RefreshCcw size={20} />} label="Refund Requested" value={`৳ ${refundRequested}`} helper="Waiting for HR review" tone="amber" />
      </div>
      <section className="panel top-gap">
        <div className="panel-head"><div><h2>Payment History</h2><p>An authorised employee records the payment method and marks the charge Paid after payment is received.</p></div></div>
        {payments.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Payment ID</th><th>Date</th><th>Child</th><th>Service</th><th>Method</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {payments.map((payment) => {
                  const paymentStatus = String(payment.status || '').toUpperCase()
                  const hasReceipt = ['PAID', 'REFUND REQUESTED', 'REFUNDED'].includes(paymentStatus)
                  return (
                    <tr key={payment.id}>
                      <td>{payment.id}</td>
                      <td>{formatDate(payment.date)}</td>
                      <td>{payment.childName}</td>
                      <td>{payment.service}</td>
                      <td>{payment.method || 'Not recorded'}</td>
                      <td>৳ {payment.amount}</td>
                      <td><StatusBadge>{payment.status}</StatusBadge></td>
                      <td>
                        {hasReceipt ? (
                          <button className="table-action" onClick={() => downloadReceipt(payment)}><Download size={15} /> Receipt</button>
                        ) : <span className="read-only-label">Employee update pending</span>}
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
