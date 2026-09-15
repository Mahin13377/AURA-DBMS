import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  CheckCircle2,
  Baby,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Edit3,
  FileHeart,
  Search,
  Save,
  X,
  XCircle,
  Stethoscope,
  UsersRound,
} from 'lucide-react'
import { getProviderAssignedChildren, respondToProviderAssignment, updateProviderChildMedical } from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { StatusBadge } from '../components/UI'

function formatDate(value, fallback = 'Not recorded') {
  if (!value) return fallback
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
}

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return 'Not recorded'
  const birth = new Date(dateOfBirth)
  if (Number.isNaN(birth.getTime())) return 'Not recorded'

  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDifference = today.getMonth() - birth.getMonth()
  if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birth.getDate())) {
    age -= 1
  }
  return age >= 0 ? `${age} years` : 'Not recorded'
}

function DetailItem({ label, value }) {
  return (
    <div className="assigned-detail-item">
      <span>{label}</span>
      <strong>{value || 'Not recorded'}</strong>
    </div>
  )
}

export default function AssignedChildren() {
  const session = getEmployeeSession()
  const navigate = useNavigate()
  const [children, setChildren] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')
  const [expandedId, setExpandedId] = useState(null)
  const [actionId, setActionId] = useState(null)
  const [success, setSuccess] = useState('')
  const [medicalEditId, setMedicalEditId] = useState(null)
  const [medicalForm, setMedicalForm] = useState({ diagnosisType: '', severityLevel: '', communicationType: '', medicalHistory: '' })
  const [medicalSaving, setMedicalSaving] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const result = await getProviderAssignedChildren(session.employeeId)
      setChildren(result.children || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [session.employeeId])

  const respond = async (assignmentId, action) => {
    const assignment = children.find((item) => Number(item.ASSIGNMENT_ID) === Number(assignmentId))
    const verb = action === 'ACCEPT' ? 'accept' : 'decline'
    const confirmed = window.confirm(`Are you sure you want to ${verb} ${assignment?.CHILD_NAME || 'this child'}'s ${assignment?.SERVICE_NAME || 'service'} assignment?`)
    if (!confirmed) return
    setActionId(assignmentId)
    setError('')
    setSuccess('')
    try {
      const result = await respondToProviderAssignment(session.employeeId, assignmentId, action)
      setSuccess(result.message)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setActionId(null)
    }
  }

  const startMedicalEdit = (child) => {
    setMedicalEditId(child.RECORD_ID)
    setMedicalForm({
      diagnosisType: child.DIAGNOSIS_TYPE || '',
      severityLevel: child.SEVERITY_LEVEL || '',
      communicationType: child.COMMUNICATION_LEVEL || '',
      medicalHistory: child.MEDICAL_HISTORY || '',
    })
    setError('')
    setSuccess('')
  }

  const cancelMedicalEdit = () => {
    setMedicalEditId(null)
    setMedicalForm({ diagnosisType: '', severityLevel: '', communicationType: '', medicalHistory: '' })
  }

  const saveMedical = async (event, child) => {
    event.preventDefault()
    try {
      setMedicalSaving(child.RECORD_ID)
      setError('')
      setSuccess('')
      const result = await updateProviderChildMedical(session.employeeId, child.CHILD_ID, medicalForm)
      setSuccess(result.message || 'Medical assessment updated.')
      cancelMedicalEdit()
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setMedicalSaving(null)
    }
  }

  const filteredChildren = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return children.filter((child) => {
      const matchesStatus = status === 'ALL' || String(child.ASSIGNMENT_STATUS || '').toUpperCase() === status
      const matchesQuery = !normalizedQuery || [
        child.CHILD_NAME,
        child.SERVICE_NAME,
        child.DIAGNOSIS_TYPE,
        child.RECORD_ID,
        child.CHILD_ID,
      ].some((value) => String(value || '').toLowerCase().includes(normalizedQuery))

      return matchesStatus && matchesQuery
    })
  }, [children, query, status])

  const activeCount = children.filter((child) => String(child.ASSIGNMENT_STATUS || '').toUpperCase() === 'ACTIVE').length
  const currentAssignmentCount = children.filter((child) =>
    ['PENDING', 'ACTIVE'].includes(String(child.ASSIGNMENT_STATUS || '').toUpperCase())
  ).length
  const pendingAssignments = children.filter((child) => String(child.ASSIGNMENT_STATUS || '').toUpperCase() === 'PENDING')
  const uniqueChildCount = new Set(children.map((child) => child.CHILD_ID)).size

  return (
    <div className="employee-section-page assigned-children-page">
      <div className="employee-section-heading assigned-page-heading">
        <div className="employee-heading-icon"><UsersRound size={25} /></div>
        <div>
          <div className="employee-section-kicker">STAFF WORKSPACE</div>
          <h1>Assigned Children</h1>
          <p>Real child-service records assigned to you in Oracle through SERVICE_ASSIGNMENT.</p>
        </div>
      </div>

      {error && <div className="employee-alert">{error}</div>}
      {success && <div className="employee-success-alert">{success}</div>}

      {pendingAssignments.length > 0 && (
        <section className="employee-panel provider-assignment-notice">
          <div className="employee-panel-head">
            <div>
              <div className="employee-section-kicker">ACTION REQUIRED</div>
              <h2>New assignments waiting for you</h2>
              <p>HR selected you because you are scheduled for the requested service. Accept before the service can continue to payment and activation.</p>
            </div>
          </div>
          <div className="provider-pending-list">
            {pendingAssignments.map((item) => (
              <div className="provider-pending-row" key={item.ASSIGNMENT_ID}>
                <div><strong>{item.CHILD_NAME}</strong><span>{item.SERVICE_NAME} · Record #{item.RECORD_ID}</span></div>
                <div className="provider-pending-actions">
                  <button className="attendance-secondary-button danger-soft" disabled={actionId === item.ASSIGNMENT_ID} onClick={() => respond(item.ASSIGNMENT_ID, 'DECLINE')}><XCircle size={15} /> Decline</button>
                  <button className="attendance-save-button" disabled={actionId === item.ASSIGNMENT_ID} onClick={() => respond(item.ASSIGNMENT_ID, 'ACCEPT')}><CheckCircle2 size={15} /> {actionId === item.ASSIGNMENT_ID ? 'Working…' : 'Accept'}</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="assigned-summary-grid">
        <div className="assigned-summary-card">
          <div className="assigned-summary-icon"><UsersRound size={20} /></div>
          <div><span>Children</span><strong>{loading ? '—' : uniqueChildCount}</strong></div>
        </div>
        <div className="assigned-summary-card">
          <div className="assigned-summary-icon"><ClipboardList size={20} /></div>
          <div><span>Current assignments</span><strong>{loading ? '—' : currentAssignmentCount}</strong></div>
        </div>
        <div className="assigned-summary-card">
          <div className="assigned-summary-icon"><Activity size={20} /></div>
          <div><span>Active</span><strong>{loading ? '—' : activeCount}</strong></div>
        </div>
      </section>

      <section className="employee-panel assigned-children-workspace">
        <div className="employee-panel-head assigned-children-toolbar-head">
          <div>
            <div className="employee-section-kicker">CASELOAD</div>
            <h2>Current assignments</h2>
            <p>Search a child or service, then open the service record for details.</p>
          </div>
          <div className="assigned-record-source">
            <Stethoscope size={16} />
            <span>{session.specialization || 'Service Provider'}</span>
          </div>
        </div>

        <div className="assigned-filter-row">
          <label className="assigned-search-box">
            <Search size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search child, service, diagnosis or ID"
            />
          </label>
          <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter assignments by status">
            <option value="ALL">All assignments</option>
            <option value="PENDING">Pending acceptance</option>
            <option value="ACTIVE">Active</option>
            <option value="DECLINED">Declined</option>
            <option value="COMPLETED">Completed</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {loading && <div className="employee-empty-state">Loading assigned children from Oracle...</div>}

        {!loading && !filteredChildren.length && (
          <div className="employee-empty-state">
            {children.length ? 'No assignments match your search or filter.' : 'No children are currently assigned to this provider.'}
          </div>
        )}

        {!loading && filteredChildren.length > 0 && (
          <div className="assigned-functional-list">
            {filteredChildren.map((child) => {
              const expanded = expandedId === child.ASSIGNMENT_ID
              const canEditMedical = Number(child.CAN_EDIT_MEDICAL) === 1
              const canEditProgress = Number(child.CAN_EDIT_PROGRESS) === 1
              const completedAssignment = String(child.ASSIGNMENT_STATUS || '').toUpperCase() === 'COMPLETED'

              return (
                <article className={`assigned-functional-card ${expanded ? 'expanded' : ''}`} key={child.ASSIGNMENT_ID}>
                  <div className="assigned-functional-main">
                    <div className="assigned-functional-avatar">{child.CHILD_NAME?.[0]?.toUpperCase() || 'C'}</div>

                    <div className="assigned-functional-identity">
                      <div className="assigned-name-row">
                        <h3>{child.CHILD_NAME}</h3>
                        <StatusBadge>{child.ASSIGNMENT_STATUS || 'Unknown'}</StatusBadge>
                      </div>
                      <p><Stethoscope size={14} /> {child.SERVICE_NAME}</p>
                      <div className="assigned-inline-meta">
                        <span>Child ID <strong>{child.CHILD_ID}</strong></span>
                        <span>Record ID <strong>{child.RECORD_ID}</strong></span>
                        <span>Assigned <strong>{formatDate(child.ASSIGNMENT_DATE)}</strong></span>
                      </div>
                    </div>

                    <div className="assigned-functional-progress">
                      <span>Progress</span>
                      <strong>{child.PROGRESS_LEVEL || 'Not recorded'}</strong>
                      <small>Last session: {formatDate(child.LAST_SESSION, 'None yet')}</small>
                    </div>

                    {String(child.ASSIGNMENT_STATUS || '').toUpperCase() === 'PENDING' && (
                      <div className="assigned-inline-actions">
                        <button className="mini-decline-button" type="button" disabled={actionId === child.ASSIGNMENT_ID} onClick={() => respond(child.ASSIGNMENT_ID, 'DECLINE')}><XCircle size={15} /> Decline</button>
                        <button className="mini-accept-button" type="button" disabled={actionId === child.ASSIGNMENT_ID} onClick={() => respond(child.ASSIGNMENT_ID, 'ACCEPT')}><CheckCircle2 size={15} /> Accept</button>
                      </div>
                    )}

                    <button
                      className="assigned-details-button"
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : child.ASSIGNMENT_ID)}
                      aria-expanded={expanded}
                    >
                      {expanded ? 'Hide details' : 'View child'}
                      {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>

                  {expanded && (
                    <div className="assigned-expanded-content">
                      <div className="assigned-detail-section">
                        <div className="assigned-detail-title"><Baby size={17} /><h4>Child profile</h4></div>
                        <div className="assigned-detail-grid">
                          <DetailItem label="Age" value={calculateAge(child.DATE_OF_BIRTH)} />
                          <DetailItem label="Date of birth" value={formatDate(child.DATE_OF_BIRTH)} />
                          <DetailItem label="Gender" value={child.GENDER} />
                          <DetailItem label="Blood group" value={child.BLOOD_GROUP} />
                          <DetailItem label="Communication" value={child.COMMUNICATION_LEVEL} />
                          <DetailItem label="Profile status" value={child.CHILD_STATUS} />
                        </div>
                      </div>

                      <div className="assigned-detail-section">
                        <div className="assigned-detail-title"><FileHeart size={17} /><h4>Service record</h4></div>
                        <div className="assigned-detail-grid">
                          <DetailItem label="Record status" value={child.RECORD_STATUS} />
                          <DetailItem label="Progress level" value={child.PROGRESS_LEVEL} />
                          <DetailItem label="Last session" value={formatDate(child.LAST_SESSION, 'None yet')} />
                          <DetailItem label="Recorded attendance" value={`${child.ATTENDANCE_COUNT ?? 0} session(s)`} />
                        </div>
                        <div className="assigned-long-detail">
                          <span>Assessment summary</span>
                          <p>{child.ASSESSMENT_SUMMARY || 'Not recorded'}</p>
                        </div>
                        <div className="assigned-long-detail">
                          <span>Service goal</span>
                          <p>{child.SERVICE_GOAL || 'Not recorded'}</p>
                        </div>
                      </div>

                      {canEditProgress && (
                        <div className="assigned-care-actions">
                          {!completedAssignment && <button type="button" className="attendance-save-button" onClick={() => navigate(`/employee/provider/attendance?recordId=${child.RECORD_ID}`)}>
                            <CalendarDays size={15} /> Record attendance
                          </button>}
                          <button type="button" className="attendance-secondary-button" onClick={() => navigate(`/employee/provider/progress?recordId=${child.RECORD_ID}`)}>
                            <Activity size={15} /> {completedAssignment ? 'Update final progress' : 'Update progress'}
                          </button>
                        </div>
                      )}

                      <div className="assigned-detail-section assigned-medical-section">
                        <div className="assigned-detail-title assigned-medical-title">
                          <div><Stethoscope size={17} /><h4>Medical assessment</h4></div>
                          {canEditMedical && medicalEditId !== child.RECORD_ID && (
                            <button className="table-edit-button" type="button" onClick={() => startMedicalEdit(child)}><Edit3 size={14} /> {completedAssignment ? 'Correct assessment' : 'Edit assessment'}</button>
                          )}
                        </div>

                        {medicalEditId === child.RECORD_ID ? (
                          <form className="medical-assessment-form" onSubmit={(event) => saveMedical(event, child)}>
                            <label><span>Diagnosis type</span><input maxLength="100" value={medicalForm.diagnosisType} onChange={(event) => setMedicalForm({ ...medicalForm, diagnosisType: event.target.value })} placeholder="Enter the professional diagnosis" /></label>
                            <label><span>Communication type</span><select value={medicalForm.communicationType} onChange={(event) => setMedicalForm({ ...medicalForm, communicationType: event.target.value })}>
                              <option value="">Select communication type</option>
                              <option value="Verbal">Verbal</option>
                              <option value="Limited Verbal">Limited Verbal</option>
                              <option value="Non-Verbal">Non-Verbal</option>
                              <option value="AAC User">AAC User</option>
                              <option value="Sign Language">Sign Language</option>
                              <option value="Other">Other</option>
                            </select></label>
                            <label><span>Severity level</span><select value={medicalForm.severityLevel} onChange={(event) => setMedicalForm({ ...medicalForm, severityLevel: event.target.value })}><option value="">Not assessed</option><option>Not Applicable</option><option>Level 1 - Mild</option><option>Level 2 - Moderate</option><option>Level 3 - High support</option></select></label>
                            <label className="medical-form-wide"><span>Medical history</span><textarea rows="3" maxLength="500" value={medicalForm.medicalHistory} onChange={(event) => setMedicalForm({ ...medicalForm, medicalHistory: event.target.value })} placeholder="Add relevant clinical history" /></label>
                            <div className="medical-form-actions">
                              <button className="attendance-secondary-button" type="button" onClick={cancelMedicalEdit} disabled={medicalSaving === child.RECORD_ID}><X size={15} /> Cancel</button>
                              <button className="attendance-save-button" type="submit" disabled={medicalSaving === child.RECORD_ID}><Save size={15} /> {medicalSaving === child.RECORD_ID ? 'Saving…' : completedAssignment ? 'Save correction' : 'Save assessment'}</button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="assigned-detail-grid">
                              <DetailItem label="Diagnosis" value={child.DIAGNOSIS_TYPE} />
                              <DetailItem label="Severity" value={child.SEVERITY_LEVEL} />
                              <DetailItem label="Communication" value={child.COMMUNICATION_LEVEL} />
                            </div>
                            <div className="assigned-long-detail"><span>Medical history</span><p>{child.MEDICAL_HISTORY || 'Not recorded'}</p></div>
                          </>
                        )}
                      </div>

                      <div className="assigned-detail-section">
                        <div className="assigned-detail-title"><CalendarDays size={17} /><h4>Care information</h4></div>
                        <div className="assigned-detail-grid">
                          <DetailItem label="Service" value={child.SERVICE_NAME} />
                          <DetailItem label="Duration" value={child.DURATION ? `${child.DURATION} minutes` : null} />
                          <DetailItem label="Age group" value={child.AGE_GROUP} />
                          <DetailItem label="Organisation" value={child.ORGANISATION_NAME} />
                        </div>
                        <div className="assigned-long-detail">
                          <span>Special need</span>
                          <p>{child.SPECIAL_NEED || 'Not recorded'}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
