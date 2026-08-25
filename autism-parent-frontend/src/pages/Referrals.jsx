import { ArrowRight, Building2 } from 'lucide-react'
import { useState } from 'react'
import { PageHeader, StatusBadge } from '../components/UI'
import { useParentPortal } from '../contexts/ParentPortalContext'
import { respondToReferral } from '../utils/parentApi'
import { formatDate } from '../utils/parentDisplay'

export default function Referrals() {
  const { parentId, referrals, loading, error, refresh } = useParentPortal()
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [workingId, setWorkingId] = useState(null)

  const respond = async (referralId, action) => {
    const verb = action === 'accept' ? 'accept' : 'decline'
    if (!window.confirm(`Are you sure you want to ${verb} this referral?`)) return
    try {
      setWorkingId(referralId)
      setMessage('')
      setActionError('')
      const result = await respondToReferral(parentId, referralId, action)
      setMessage(result.message)
      await refresh()
    } catch (err) {
      setActionError(err.message || 'Could not update referral.')
    } finally {
      setWorkingId(null)
    }
  }

  if (loading) return <section className="panel empty-state"><h3>Loading referrals...</h3></section>
  if (error) return <section className="panel empty-state"><h3>Could not load referrals</h3><p>{error}</p></section>

  return (
    <>
      <PageHeader eyebrow="CARE TRANSFER" title="Referrals" description="Track and respond to referral records stored in Oracle." icon={<Building2 size={24} />} />
      {message && <div className="form-message success">{message}</div>}
      {actionError && <div className="form-message error">{actionError}</div>}
      {referrals.length ? referrals.map((r) => {
        const pending = String(r.status || '').toLowerCase() === 'pending'
        return (
          <article className="panel referral-card" key={r.id}>
            <div className="panel-head"><div><h2>{r.childName || 'Referral Request'}</h2><p>Created {formatDate(r.date)} · Referral #{r.id}</p></div><StatusBadge>{r.status}</StatusBadge></div>
            <div className="referral-flow"><div><Building2 size={18} /><span>Current Organization</span><strong>{r.current}</strong></div><ArrowRight className="referral-arrow" /><div><Building2 size={18} /><span>New Organization</span><strong>{r.destination}</strong></div></div>
            <div className="reason-box"><span>Reason</span><strong>{r.reason}</strong></div>
            {pending && <div className="card-actions end"><button className="btn btn-outline" disabled={workingId === r.id} onClick={() => respond(r.id, 'decline')}>Decline</button><button className="btn btn-primary" disabled={workingId === r.id} onClick={() => respond(r.id, 'accept')}>{workingId === r.id ? 'Saving...' : 'Accept Referral'}</button></div>}
          </article>
        )
      }) : (
        <section className="panel empty-state"><Building2 size={25} /><h3>No referrals</h3><p>If an organization refers your child, the database record will appear here.</p></section>
      )}
    </>
  )
}
