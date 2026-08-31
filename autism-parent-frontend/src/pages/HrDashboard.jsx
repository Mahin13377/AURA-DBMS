import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  BellRing,
  BriefcaseBusiness,
  Building2,
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
  UsersRound,
} from 'lucide-react'
import { getHrDashboard } from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { StatusBadge } from '../components/UI'

function MetricCard({ icon: Icon, label, value, helper, tone }) {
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

export default function HrDashboard() {
  const navigate = useNavigate()
  const session = getEmployeeSession()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getHrDashboard(session.employeeId)
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message))
    return () => { active = false }
  }, [session.employeeId])

  const stats = data?.stats || {}
  const profile = data?.profile || {}

  return (
    <div className="employee-dashboard-page">
      <section className="employee-dashboard-hero hr-hero">
        <div>
          <div className="employee-dashboard-title-row">
            <div className="employee-heading-icon employee-dashboard-heading-icon"><LayoutDashboard size={27} /></div>
            <div>
              <div className="employee-eyebrow">HR ADMINISTRATION</div>
              <h1>Good morning, {session.name?.split(' ')[0] || 'Admin'}.</h1>
            </div>
          </div>
          <p>Monitor staff, services, referrals, and care activity from one workspace.</p>
          <div className="employee-hero-badges">
            <span><ShieldCheck size={16} /> {session.permissionLevel || 'Authorized'} access</span>
            <span><Building2 size={16} /> {session.organisation}</span>
          </div>
        </div>
        <div className="employee-hero-orb">
          <ShieldCheck size={42} />
          <strong>{session.department || 'HR'}</strong>
          <span>Secure operational access</span>
        </div>
      </section>

      {error && <div className="employee-alert">{error}</div>}

      <section className="employee-metrics-grid">
        <MetricCard icon={UsersRound} label="Employees" value={stats.EMPLOYEES} helper="Active staff accounts" tone="olive" />
        <MetricCard icon={Stethoscope} label="Service Providers" value={stats.PROVIDERS} helper="Clinical & support staff" tone="sage" />
        <MetricCard icon={BriefcaseBusiness} label="Services" value={stats.SERVICES} helper="Organisation services" tone="clay" />
        <MetricCard icon={BellRing} label="Requests to Assign" value={stats.PENDING_SERVICE_REQUESTS} helper="Waiting for HR provider selection" tone="amber" />
        <MetricCard icon={BellRing} label="Provider Responses" value={stats.PENDING_PROVIDER_RESPONSES} helper="Assignments waiting for provider response" tone="amber" />
        <MetricCard icon={BellRing} label="Needs Reassignment" value={stats.DECLINED_NEEDS_REASSIGNMENT} helper="Latest provider declined" tone="amber" />
        <MetricCard icon={ClipboardList} label="Pending Referrals" value={stats.PENDING_REFERRALS} helper="Need administrative review" tone="amber" />
      </section>

      <section className="employee-dashboard-grid employee-dashboard-grid-wide">
        <div className="employee-panel">
          <div className="employee-panel-head">
            <div>
              <div className="employee-section-kicker">STAFF DIRECTORY</div>
              <h2>Recent staff</h2>
              <p>Review recently listed employees and their roles.</p>
            </div>
            <button className="employee-soft-button" type="button" onClick={() => navigate('/employee/hr/employees')}>View employees <ArrowUpRight size={16} /></button>
          </div>

          <div className="employee-table-wrap">
            <table className="employee-table">
              <thead>
                <tr><th>Name</th><th>Role</th><th>Email</th><th>Status</th></tr>
              </thead>
              <tbody>
                {(data?.recentStaff || []).map((person) => (
                  <tr key={person.USER_ID}>
                    <td><strong>{person.NAME}</strong></td>
                    <td>{person.ROLE_LABEL}</td>
                    <td>{person.EMAIL}</td>
                    <td><StatusBadge>{person.STATUS}</StatusBadge></td>
                  </tr>
                ))}
                {!data?.recentStaff?.length && (
                  <tr><td colSpan="4" className="employee-empty-cell">Loading staff…</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="employee-panel organisation-card">
          <div className="employee-panel-head compact">
            <div>
              <div className="employee-section-kicker">ORGANISATION</div>
              <h2>Workspace profile</h2>
            </div>
            <div className="employee-round-icon"><Building2 size={20} /></div>
          </div>
          <div className="employee-org-mark">A</div>
          <h3>{profile.ORGANISATION_NAME || session.organisation}</h3>
          <div className="employee-org-details">
            <div><span>Department</span><strong>{profile.DEPARTMENT || session.department || 'Administration'}</strong></div>
            <div><span>Official Email</span><strong>{profile.OFFICIAL_EMAIL || '—'}</strong></div>
            <div><span>Contact</span><strong>{profile.CONTACT || '—'}</strong></div>
            <div><span>Operating Hours</span><strong>{profile.OPERATING_HOUR || '—'}</strong></div>
          </div>
        </aside>
      </section>

      <section className="employee-dashboard-grid employee-dashboard-grid-wide">
        <div className="employee-panel">
          <div className="employee-panel-head compact">
            <div>
              <div className="employee-section-kicker">ORACLE CURSOR REPORT</div>
              <h2>Provider workload</h2>
              <p>Live assignment totals returned by PR_GET_PROVIDER_WORKLOAD.</p>
            </div>
          </div>
          <div className="employee-table-wrap">
            <table className="employee-table">
              <thead><tr><th>Provider</th><th>Pending</th><th>Active</th><th>Completed</th><th>Schedules</th></tr></thead>
              <tbody>
                {(data?.providerWorkload || []).map((provider) => (
                  <tr key={provider.PROVIDER_ID}>
                    <td><strong>{provider.PROVIDER_NAME}</strong><small>{provider.SPECIALIZATION}</small></td>
                    <td>{provider.PENDING_ASSIGNMENTS}</td>
                    <td>{provider.ACTIVE_ASSIGNMENTS}</td>
                    <td>{provider.COMPLETED_ASSIGNMENTS}</td>
                    <td>{provider.ACTIVE_SCHEDULES}</td>
                  </tr>
                ))}
                {data && !data.providerWorkload?.length && <tr><td colSpan="5" className="employee-empty-cell">No provider workload found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="employee-panel">
          <div className="employee-panel-head compact">
            <div>
              <div className="employee-section-kicker">GROUP BY / HAVING</div>
              <h2>Capacity alerts</h2>
              <p>Services with five or fewer available places.</p>
            </div>
          </div>
          <div className="employee-table-wrap">
            <table className="employee-table">
              <thead><tr><th>Service</th><th>Enrolled</th><th>Capacity</th><th>Slots left</th></tr></thead>
              <tbody>
                {(data?.capacityAlerts || []).map((service) => (
                  <tr key={service.ORG_SER_ID}>
                    <td><strong>{service.SERVICE_NAME}</strong></td>
                    <td>{service.OPEN_ENROLLMENTS}</td>
                    <td>{service.CAPACITY ?? '—'}</td>
                    <td>{service.AVAILABLE_SLOTS ?? '—'}</td>
                  </tr>
                ))}
                {data && !data.capacityAlerts?.length && <tr><td colSpan="4" className="employee-empty-cell">No low-capacity services.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="employee-panel">
        <div className="employee-panel-head compact">
          <div>
            <div className="employee-section-kicker">AGGREGATE PAYMENT REPORT</div>
            <h2>Monthly payment summary</h2>
            <p>COUNT, SUM and AVG results grouped by payment month.</p>
          </div>
        </div>
        <div className="employee-table-wrap">
          <table className="employee-table">
            <thead><tr><th>Month</th><th>Transactions</th><th>Paid</th><th>Refunded</th><th>Average paid</th></tr></thead>
            <tbody>
              {(data?.paymentSummary || []).map((month) => (
                <tr key={month.PAYMENT_MONTH}>
                  <td><strong>{month.PAYMENT_MONTH}</strong></td>
                  <td>{month.TRANSACTION_COUNT}</td>
                  <td>৳ {Number(month.PAID_AMOUNT || 0).toLocaleString()}</td>
                  <td>৳ {Number(month.REFUNDED_AMOUNT || 0).toLocaleString()}</td>
                  <td>৳ {Number(month.AVERAGE_PAID_AMOUNT || 0).toLocaleString()}</td>
                </tr>
              ))}
              {data && !data.paymentSummary?.length && <tr><td colSpan="5" className="employee-empty-cell">No dated payment transactions yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="employee-panel">
        <div className="employee-panel-head compact">
          <div>
            <div className="employee-section-kicker">SERVICE ATTENDANCE REPORT</div>
            <h2>Attendance by service</h2>
            <p>Present, late, absent and excused totals from VW_SERVICE_ATTENDANCE_REPORT.</p>
          </div>
        </div>
        <div className="employee-table-wrap">
          <table className="employee-table">
            <thead>
              <tr><th>Service</th><th>Sessions</th><th>Present</th><th>Late</th><th>Absent</th><th>Excused</th><th>Rate</th></tr>
            </thead>
            <tbody>
              {(data?.attendanceReport || []).map((service) => (
                <tr key={service.ORG_SER_ID}>
                  <td><strong>{service.SERVICE_NAME}</strong></td>
                  <td>{service.TOTAL_SESSIONS}</td>
                  <td>{service.PRESENT_COUNT}</td>
                  <td>{service.LATE_COUNT}</td>
                  <td>{service.ABSENT_COUNT}</td>
                  <td>{service.EXCUSED_COUNT}</td>
                  <td>{Number(service.ATTENDANCE_RATE || 0).toFixed(1)}%</td>
                </tr>
              ))}
              {data && !data.attendanceReport?.length && (
                <tr><td colSpan="7" className="employee-empty-cell">No attendance records yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="employee-panel employee-referral-panel">
        <div className="employee-panel-head">
          <div>
            <div className="employee-section-kicker">CARE TRANSFER</div>
            <h2>Referral activity</h2>
            <p>Track recent referral requests and their current status.</p>
          </div>
        </div>
        <div className="employee-referral-list">
          {(data?.referrals || []).map((referral) => (
            <div className="employee-referral-row" key={referral.REFERRAL_ID}>
              <div className="employee-round-icon soft"><ClipboardList size={18} /></div>
              <div>
                <strong>{referral.CHILD_NAME || `Referral #${referral.REFERRAL_ID}`}</strong>
                <span>{referral.TO_ORGANISATION || 'Destination organisation'}</span>
              </div>
              <p>{referral.REASON}</p>
              <StatusBadge>{referral.STATUS}</StatusBadge>
            </div>
          ))}
          {data && !data.referrals?.length && <div className="employee-empty-state">No referral activity for this organisation yet.</div>}
        </div>
      </section>
    </div>
  )
}
