import { Edit3, HeartPulse } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/UI'
import { useParentPortal } from '../contexts/ParentPortalContext'
import { ageFromDateOfBirth, formatDate } from '../utils/parentDisplay'

export default function MyChild() {
  const navigate = useNavigate()
  const { primaryChild: child, children, enrollments, loading, error } = useParentPortal()

  if (loading) return <section className="panel empty-state"><h3>Loading child profile...</h3></section>
  if (error) return <section className="panel empty-state"><h3>Could not load child profile</h3><p>{error}</p></section>

  if (!child) {
    return (
      <>
        <PageHeader eyebrow="CHILD PROFILE" title="My Child" description="No child has been registered for this parent account yet." icon={<HeartPulse size={24} />} />
        <section className="panel empty-state"><h3>No child profile</h3><p>Register a child to continue.</p><button className="btn btn-primary" onClick={() => navigate('/register-child')}>Register Child</button></section>
      </>
    )
  }

  const childEnrollments = enrollments.filter((item) => item.childId === child.childId)
  const latest = childEnrollments.find((item) => item.lastSession) || childEnrollments[0]
  const age = ageFromDateOfBirth(child.dateOfBirth)

  return (
    <>
      <PageHeader eyebrow="CHILD PROFILE" title={child.name} description={children.length > 1 ? `Showing the primary child profile. ${children.length} children are registered to this parent.` : 'Core profile and support information for your child.'} icon={<HeartPulse size={24} />} action={<button className="btn btn-primary" onClick={() => navigate('/register-child')}><Edit3 size={16} /> Edit Profile</button>} />
      <div className="two-col-grid">
        <section className="panel">
          <div className="panel-head"><h2>Basic Information</h2></div>
          <div className="detail-grid">
            <div><span>Age</span><strong>{age == null ? 'Not provided' : `${age} years`}</strong></div>
            <div><span>Date of Birth</span><strong>{formatDate(child.dateOfBirth)}</strong></div>
            <div><span>Gender</span><strong>{child.gender || 'Not provided'}</strong></div>
            <div><span>Blood Group</span><strong>{child.bloodGroup || 'Not provided'}</strong></div>
            <div><span>Registration Date</span><strong>{formatDate(child.registrationDate)}</strong></div>
            <div><span>Status</span><strong>{child.status || 'Active'}</strong></div>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Development Summary</h2><HeartPulse size={18} /></div>
          <div className="snapshot-list compact">
            <div><span>Enrolled services</span><strong>{childEnrollments.length}</strong></div>
            <div><span>Progress level</span><strong>{latest?.progressLevel || 'Not started'}</strong></div>
            <div><span>Last session</span><strong>{latest?.lastSession ? formatDate(latest.lastSession) : 'No session yet'}</strong></div>
            <div><span>Provider</span><strong>{latest?.therapist || 'Not assigned'}</strong></div>
          </div>
        </section>
      </div>

      <section className="panel top-gap">
        <div className="panel-head"><div><h2>Clinical & Support Details</h2><p>Information stored in CHILD_PROFILE</p></div></div>
        <div className="detail-grid three">
          <div><span>Diagnosis Type</span><strong>{child.diagnosisType || 'Not provided'}</strong></div>
          <div><span>Severity Level</span><strong>{child.severityLevel || 'Not provided'}</strong></div>
          <div><span>Communication Type</span><strong>{child.communicationType || 'Not provided'}</strong></div>
          <div className="wide-detail"><span>Medical History</span><strong>{child.medicalHistory || 'Not provided'}</strong></div>
          <div className="wide-detail"><span>Special Need</span><strong>{child.specialNeed || 'Not provided'}</strong></div>
        </div>
      </section>
    </>
  )
}
