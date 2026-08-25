import { CalendarClock, Flag, HeartPulse, Target } from 'lucide-react'
import { PageHeader, ProgressBar, StatusBadge } from '../components/UI'
import { useParentPortal } from '../contexts/ParentPortalContext'
import { formatDate, progressPercent } from '../utils/parentDisplay'

export default function Progress() {
  const { primaryChild: child, enrollments, attendance, summary, loading, error } = useParentPortal()
  const progressLabel = summary?.progressLabel || 'Not Started'
  const progressMap = {
    'Not Started': 0,
    'Beginning': 25,
    'Developing': 50,
    'Improving': 75,
    'Achieved': 100,
  }
  const progressPercentage = progressMap[progressLabel] ?? 0

  if (loading) return <section className="panel empty-state"><h3>Loading progress...</h3></section>
  if (error) return <section className="panel empty-state"><h3>Could not load progress</h3><p>{error}</p></section>

  return (
    <>
      <PageHeader eyebrow="DEVELOPMENT" title="Progress" description="Assessment summaries, goals and progress levels recorded by service providers." icon={<Target size={24} />} />
      <div className="progress-overview panel">
        <div className="progress-summary-indicator">
          <div className="progress-circle">
            <strong>{progressPercentage}%</strong>
          </div>
          <div className="progress-current-stage">
            <strong>{progressLabel}</strong>
            <span>Current stage</span>
          </div>
        </div>
        <div className="progress-copy">
          <h2>Assessment Summary</h2>
          <p>{enrollments.some((item) => item.assessmentSummary) ? `Current service assessments for ${child?.name || 'your child'} are shown below.` : `No provider assessment has been recorded for ${child?.name || 'your child'} yet.`}</p>
          <div className="goal-tags"><span><Target size={15} /> Service goals</span><span><Flag size={15} /> Provider progress notes</span></div>
        </div>
      </div>

      {enrollments.length ? (
        <div className="enrollment-grid top-gap">
          {enrollments.map((item) => (
            <div className="panel" key={item.recordId}>
              <div className="panel-head"><div><h2>{item.service}</h2><p>{item.childName} · {item.organisation}</p></div><StatusBadge>{item.status}</StatusBadge></div>
              <div className="progress-label"><span>Progress level</span><strong>{item.progressLevel || 'Not Started'}</strong></div>
              <ProgressBar value={progressPercent(item.progressLevel)} />
              <div className="snapshot-list compact top-gap">
                <div><span>Assessment</span><strong>{item.assessmentSummary || 'Not recorded yet'}</strong></div>
                <div><span>Service goal</span><strong>{item.serviceGoal || 'Not recorded yet'}</strong></div>
                <div><span>Last session</span><strong>{item.lastSession ? formatDate(item.lastSession) : 'No session yet'}</strong></div>
                <div><span>Provider</span><strong>{item.therapist || 'Not assigned'}</strong></div>
              </div>
              <div className="service-activity-timeline">
                <div className="service-activity-title"><CalendarClock size={15} /><strong>Recent service activity</strong></div>
                {attendance.filter((entry) => Number(entry.recordId) === Number(item.recordId)).slice(0, 3).map((entry) => (
                  <div className="service-activity-row" key={`${entry.recordId}-${entry.date}`}>
                    <span>{formatDate(entry.date)}</span><strong>Attendance: {entry.status}</strong>
                  </div>
                ))}
                {!attendance.some((entry) => Number(entry.recordId) === Number(item.recordId)) && <small>No session activity has been recorded yet.</small>}
                
              </div>
            </div>
          ))}
        </div>
      ) : <section className="panel top-gap empty-state"><HeartPulse size={24} /><h3>No progress records</h3><p>Request a service first. Progress will appear after a provider updates the service record.</p></section>}

      <section className="panel top-gap followup-row"><div className="row-icon"><CalendarClock size={20} /></div><div><span>Latest Session</span><strong>{enrollments.find((item) => item.lastSession)?.lastSession ? formatDate(enrollments.find((item) => item.lastSession).lastSession) : 'Not recorded'}</strong></div></section>
    </>
  )
}
