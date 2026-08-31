import { CheckCircle2, CircleMinus, Clock3, XCircle } from 'lucide-react'
import { PageHeader, StatCard, StatusBadge } from '../components/UI'
import { useParentPortal } from '../contexts/ParentPortalContext'
import { formatDate } from '../utils/parentDisplay'

export default function Attendance() {
  const { attendance, loading, error } = useParentPortal()
  const present = attendance.filter((a) => String(a.status).toLowerCase() === 'present').length
  const absent = attendance.filter((a) => String(a.status).toLowerCase() === 'absent').length
  const late = attendance.filter((a) => String(a.status).toLowerCase() === 'late').length
  const excused = attendance.filter((a) => String(a.status).toLowerCase() === 'excused').length

  if (loading) return <section className="panel empty-state"><h3>Loading attendance...</h3></section>
  if (error) return <section className="panel empty-state"><h3>Could not load attendance</h3><p>{error}</p></section>

  return (
    <>
      <PageHeader eyebrow="SESSION HISTORY" title="Attendance" description="Real attendance recorded by service providers in Oracle." icon={<CheckCircle2 size={24} />} />
      <div className="stats-grid four">
        <StatCard icon={<CheckCircle2 size={20} />} label="Present" value={present} helper="Recorded sessions" tone="green" />
        <StatCard icon={<XCircle size={20} />} label="Absent" value={absent} helper="Recorded sessions" tone="rose" />
        <StatCard icon={<Clock3 size={20} />} label="Late" value={late} helper="Recorded sessions" tone="amber" />
        <StatCard icon={<CircleMinus size={20} />} label="Excused" value={excused} helper="Recorded sessions" tone="purple" />
      </div>
      <section className="panel top-gap">
        <div className="panel-head"><div><h2>Session-wise Attendance</h2><p>ATTENDANCE joined with the child's service records</p></div></div>
        {attendance.length ? (
          <div className="table-wrap">
            <table><thead><tr><th>Date</th><th>Child</th><th>Service</th><th>Organisation</th><th>Status</th></tr></thead><tbody>
              {attendance.map((a) => <tr key={`${a.recordId}-${a.date}`}><td>{formatDate(a.date)}</td><td>{a.childName}</td><td>{a.service}</td><td>{a.organisation}</td><td><StatusBadge>{a.status}</StatusBadge></td></tr>)}
            </tbody></table>
          </div>
        ) : <div className="empty-state compact"><h3>No attendance records</h3><p>Attendance will appear after a service provider records a session.</p></div>}
      </section>
    </>
  )
}
