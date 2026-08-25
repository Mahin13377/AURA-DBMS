import { useEffect, useState } from 'react'
import {
  BellRing,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  HeartHandshake,
  LayoutDashboard,
  Stethoscope,
  UsersRound,
} from 'lucide-react'
import { getProviderDashboard } from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { StatusBadge } from '../components/UI'

function ProviderMetric({ icon: Icon, label, value, helper, tone }) {
  return (
    <div className="employee-metric-card">
      <div className={`employee-metric-icon ${tone}`}><Icon size={22} /></div>
      <div>
        <span>{label}</span>
        <strong>{value ?? '—'}</strong>
        <small>{helper}</small>
      </div>
    </div>
  )
}

function formatDate(value) {
  if (!value) return 'No session yet'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function ProviderDashboard() {
  const session = getEmployeeSession()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getProviderDashboard(session.employeeId)
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message))
    return () => { active = false }
  }, [session.employeeId])

  const stats = data?.stats || {}

  return (
    <div className="employee-dashboard-page">
      <section className="employee-dashboard-hero provider-hero">
        <div>
          <div className="employee-dashboard-title-row">
            <div className="employee-heading-icon employee-dashboard-heading-icon"><LayoutDashboard size={27} /></div>
            <div>
              <div className="employee-eyebrow">SERVICE PROVIDER</div>
              <h1>Welcome back, {session.name?.split(' ')[0] || 'Provider'}.</h1>
            </div>
          </div>
          <p>Your assigned children, active services and working schedule are collected here.</p>
          <div className="employee-hero-badges">
            <span><Stethoscope size={16} /> {session.specialization || 'Service Provider'}</span>
            <span><HeartHandshake size={16} /> {session.organisation}</span>
          </div>
        </div>
        <div className="employee-hero-orb provider-orb">
          <Stethoscope size={42} />
          <strong>Care Workspace</strong>
          <span>Sessions • Progress • Support</span>
        </div>
      </section>

      {error && <div className="employee-alert">{error}</div>}

      <section className="employee-metrics-grid">
        <ProviderMetric icon={BellRing} label="Pending Assignments" value={stats.PENDING_ASSIGNMENTS} helper="Need your acceptance" tone="amber" />
        <ProviderMetric icon={ClipboardCheck} label="Active Assignments" value={stats.ACTIVE_ASSIGNMENTS} helper="Services under your care" tone="olive" />
        <ProviderMetric icon={UsersRound} label="Assigned Children" value={stats.ASSIGNED_CHILDREN} helper="Children in your workload" tone="sage" />
        <ProviderMetric icon={CalendarDays} label="Active Schedules" value={stats.ACTIVE_SCHEDULES} helper="Recurring schedule slots" tone="clay" />
        <ProviderMetric icon={CheckCircle2} label="Recorded Sessions" value={stats.RECORDED_SESSIONS} helper="Attendance records linked to you" tone="amber" />
      </section>

      <section className="employee-dashboard-grid employee-dashboard-grid-provider">
        <div className="employee-panel">
          <div className="employee-panel-head">
            <div>
              <div className="employee-section-kicker">MY SCHEDULE</div>
              <h2>Working schedule</h2>
              <p>Your active service slots from the AURA database.</p>
            </div>
            <div className="employee-round-icon"><CalendarClock size={20} /></div>
          </div>

          <div className="provider-schedule-list">
            {(data?.schedule || []).map((item) => (
              <div className="provider-schedule-row" key={item.SCH_ID}>
                <div className="schedule-day"><span>{item.AVAILABLE_DAY}</span><strong>{item.START_TIME}</strong></div>
                <div className="schedule-line"><Clock3 size={17} /><span>{item.START_TIME} – {item.END_TIME}</span></div>
                <div className="schedule-service"><strong>{item.SERVICE_NAME}</strong><StatusBadge>{item.STATUS}</StatusBadge></div>
              </div>
            ))}
            {data && !data.schedule?.length && <div className="employee-empty-state">No schedule has been assigned yet.</div>}
          </div>
        </div>

        <aside className="employee-panel provider-profile-card">
          <div className="employee-panel-head compact">
            <div>
              <div className="employee-section-kicker">MY ROLE</div>
              <h2>Provider profile</h2>
            </div>
            <div className="employee-round-icon"><Stethoscope size={20} /></div>
          </div>
          <div className="provider-profile-illustration"><Stethoscope size={34} /></div>
          <h3>{session.specialization || 'Service Provider'}</h3>
          <p>{session.organisation}</p>
          <div className="employee-org-details">
            <div><span>Employee</span><strong>{session.name}</strong></div>
            <div><span>Email</span><strong>{session.email}</strong></div>
            <div><span>Status</span><strong>{session.employeeStatus || 'Active'}</strong></div>
          </div>
        </aside>
      </section>

      <section className="employee-panel assigned-children-panel">
        <div className="employee-panel-head">
          <div>
            <div className="employee-section-kicker">ASSIGNED CHILDREN</div>
            <h2>Current caseload</h2>
            <p>Children linked to you through service assignments.</p>
          </div>
        </div>
        <div className="assigned-child-grid">
          {(data?.assignments || []).map((assignment) => (
            <article className="assigned-child-card" key={assignment.ASSIGNMENT_ID}>
              <div className="assigned-child-top">
                <div className="assigned-child-avatar">{assignment.CHILD_NAME?.[0] || 'C'}</div>
                <StatusBadge>{assignment.ASSIGNMENT_STATUS}</StatusBadge>
              </div>
              <h3>{assignment.CHILD_NAME}</h3>
              <p>{assignment.SERVICE_NAME}</p>
              <div className="assigned-child-meta">
                <div><span>Diagnosis</span><strong>{assignment.DIAGNOSIS_TYPE || 'Not provided'}</strong></div>
                <div><span>Progress</span><strong>{assignment.PROGRESS_LEVEL || 'Not recorded'}</strong></div>
                <div><span>Last session</span><strong>{formatDate(assignment.LAST_SESSION)}</strong></div>
              </div>
            </article>
          ))}
          {data && !data.assignments?.length && <div className="employee-empty-state">No child assignments yet.</div>}
        </div>
      </section>
    </div>
  )
}
