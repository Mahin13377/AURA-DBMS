import { ArrowRight, Baby, BellRing, CalendarClock, CreditCard, FileCheck2, HeartPulse, Search, Stethoscope } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProgressBar, StatCard, StatusBadge } from '../components/UI'
import { useParentPortal } from '../contexts/ParentPortalContext'
import { formatDate, progressPercent } from '../utils/parentDisplay'

export default function Dashboard() {
  const { parent, primaryChild: child, children, enrollments, attendance, payments, summary, loading, error } = useParentPortal()

  if (loading) return <section className="panel empty-state"><h3>Loading your portal...</h3><p>Reading current data from Oracle.</p></section>
  if (error) return <section className="panel empty-state"><h3>Could not load dashboard</h3><p>{error}</p></section>

  const present = attendance.filter((a) => String(a.status).toLowerCase() === 'present').length
  const attendanceRate = attendance.length ? Math.round((present / attendance.length) * 100) : 0
  const pending = payments.filter((p) => String(p.status).toLowerCase() === 'pending').reduce((sum, p) => sum + Number(p.amount || 0), 0)
  const activeServiceCount = enrollments.filter((item) => String(item.status || '').toUpperCase() === 'ACTIVE').length
  const pendingRequestCount = enrollments.filter((item) => String(item.status || '').toUpperCase() === 'PENDING').length
  const nextEnrollment = enrollments.find((item) => String(item.status).toLowerCase() === 'active') || enrollments[0]
  const progressLabel = summary?.progressLabel || 'Not started'

  return (
    <>
      <section className="hero-banner">
        <div>
          <div className="hero-kicker light">PARENT HOME</div>
          <h1>Hello, {parent?.name || 'Parent'}</h1>
          <p>Child: <strong>{child?.name || 'No child registered'}</strong>{children.length > 1 ? ` · ${children.length} children registered` : ''}</p>
          <div className="hero-actions">
            <Link to="/services" className="btn btn-light">Find a service <ArrowRight size={16} /></Link>
            <Link to="/my-child" className="btn btn-ghost-light">View child profile</Link>
          </div>
        </div>

        <div className="next-card">
          <span>NEXT SERVICE</span>
          <strong>{nextEnrollment?.service || 'Nothing scheduled yet'}</strong>
          {nextEnrollment ? (
            <>
              <div className="next-card-time"><b>{nextEnrollment.schedule || 'To be scheduled'}</b></div>
              <small>{nextEnrollment.organisation}{nextEnrollment.childName ? ` · ${nextEnrollment.childName}` : ''}</small>
            </>
          ) : (
            <small>Use Find Services to request support for {child?.name || 'your child'}.</small>
          )}
        </div>
      </section>

      <section className="stats-grid five">
        <StatCard icon={<Stethoscope size={20} />} label="Active Services" value={activeServiceCount} helper={`${enrollments.length} total service record${enrollments.length === 1 ? '' : 's'}`} />
        <StatCard icon={<BellRing size={20} />} label="Pending Requests" value={pendingRequestCount} helper={pendingRequestCount ? 'Waiting in the service workflow' : 'No request waiting'} tone="amber" />
        <StatCard icon={<FileCheck2 size={20} />} label="Attendance" value={`${attendanceRate}%`} helper={attendance.length ? `${present} of ${attendance.length} sessions present` : 'No attendance records yet'} tone="green" />
        <StatCard icon={<HeartPulse size={20} />} label="Progress" value={progressLabel} helper="Latest recorded progress level" tone="purple" />
        <StatCard icon={<CreditCard size={20} />} label="Pending Payment" value={`৳ ${pending}`} helper={pending ? 'Awaiting employee confirmation' : 'No pending payment'} tone="amber" />
      </section>

      <section className="dashboard-grid">
        <div className="panel">
          <div className="panel-head">
            <div><h2>My Enrollments</h2><p>Services stored in CHILD_SERVICE_RECORD</p></div>
            <Link to="/enrollments" className="text-link">View all</Link>
          </div>

          {enrollments.length ? (
            <div className="stack-list">
              {enrollments.slice(0, 3).map((item) => (
                <div className="service-row" key={item.recordId}>
                  <div className="row-icon"><CalendarClock size={20} /></div>
                  <div className="row-main">
                    <div className="row-title"><strong>{item.service}</strong><StatusBadge>{item.status}</StatusBadge></div>
                    <p>{item.organisation} · {item.childName} · {item.therapist || 'Provider to be assigned'}</p>
                    <div className="mini-progress"><ProgressBar value={progressPercent(item.progressLevel)} /><span>{item.progressLevel || 'Not started'}</span></div>
                  </div>
                  <div className="row-meta"><strong>{item.schedule || 'To be scheduled'}</strong><span>Attendance {item.attendance}</span></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Search size={24} />
              <h3>No services yet</h3>
              <p>Search available organizations and request a service for your child.</p>
              <Link to="/services" className="btn btn-primary">Find Services</Link>
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-head"><div><h2>Child Snapshot</h2><p>Registered child information</p></div><Baby size={18} /></div>
          <div className="snapshot-list">
            <div><span>Diagnosis</span><strong>{child?.diagnosisType || 'Not provided'}</strong></div>
            <div><span>Severity</span><strong>{child?.severityLevel || 'Not provided'}</strong></div>
            <div><span>Communication</span><strong>{child?.communicationType || 'Not provided'}</strong></div>
            <div><span>Last session</span><strong>{nextEnrollment?.lastSession ? formatDate(nextEnrollment.lastSession) : 'No session yet'}</strong></div>
          </div>
          <Link to="/my-child" className="btn btn-soft btn-full">Open Child Profile</Link>
        </div>
      </section>

      <section className="quick-grid">
        <Link to="/services" className="quick-card"><div className="row-icon"><Search size={20} /></div><div><strong>Find Services</strong><span>Search by district, age, therapy and fee</span></div><ArrowRight /></Link>
        <Link to="/progress" className="quick-card"><div className="row-icon"><HeartPulse size={20} /></div><div><strong>Progress</strong><span>Assessment, goals and follow-up</span></div><ArrowRight /></Link>
        <Link to="/payments" className="quick-card"><div className="row-icon"><CreditCard size={20} /></div><div><strong>Payments</strong><span>Paid, pending and payment history</span></div><ArrowRight /></Link>
      </section>
    </>
  )
}
