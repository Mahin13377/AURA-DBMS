import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ClipboardPenLine,
  FileText,
  RefreshCw,
  Save,
  Search,
  Stethoscope,
  Target,
  UserRound,
  X,
} from 'lucide-react'
import { getProviderProgress, updateProviderProgress } from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { StatusBadge } from '../components/UI'

function formatDate(value, fallback = 'Not recorded') {
  if (!value) return fallback
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return String(value)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function recordToForm(record) {
  return {
    assessmentSummary: record?.ASSESSMENT_SUMMARY || '',
    serviceGoal: record?.SERVICE_GOAL || '',
    progressLevel: record?.PROGRESS_LEVEL || '',
    status: record?.RECORD_STATUS || '',
    lastSession: record?.LAST_SESSION ? String(record.LAST_SESSION).slice(0, 10) : '',
  }
}

export default function EmployeeProgress() {
  const session = getEmployeeSession()
  const [searchParams] = useSearchParams()
  const requestedRecordId = searchParams.get('recordId')
  const [records, setRecords] = useState([])
  const [selectedRecordId, setSelectedRecordId] = useState('')
  const [form, setForm] = useState(recordToForm(null))
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadProgress = async ({ quiet = false, keepSelection = true } = {}) => {
    if (!quiet) setLoading(true)
    setError('')

    try {
      const result = await getProviderProgress(session.employeeId)
      const nextRecords = result.progressRecords || []
      setRecords(nextRecords)

      const currentId = keepSelection ? Number(selectedRecordId) : null
      const currentStillExists = nextRecords.find((item) => item.RECORD_ID === currentId)
      const requested = nextRecords.find((item) => String(item.RECORD_ID) === String(requestedRecordId))
      const firstEditable = nextRecords.find((item) => Number(item.CAN_EDIT) === 1)
      const chosen = currentStillExists || requested || firstEditable || nextRecords[0] || null

      setSelectedRecordId(chosen ? String(chosen.RECORD_ID) : '')
      setForm(recordToForm(chosen))
    } catch (err) {
      setError(err.message)
    } finally {
      if (!quiet) setLoading(false)
    }
  }

  useEffect(() => {
    let active = true

    async function initialLoad() {
      setLoading(true)
      setError('')
      try {
        const result = await getProviderProgress(session.employeeId)
        if (!active) return
        const nextRecords = result.progressRecords || []
        setRecords(nextRecords)
        const requested = nextRecords.find((item) => String(item.RECORD_ID) === String(requestedRecordId))
        const firstEditable = nextRecords.find((item) => Number(item.CAN_EDIT) === 1)
        const first = requested || firstEditable || nextRecords[0] || null
        setSelectedRecordId(first ? String(first.RECORD_ID) : '')
        setForm(recordToForm(first))
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    initialLoad()
    return () => { active = false }
  }, [session.employeeId, requestedRecordId])

  const selectedRecord = useMemo(
    () => records.find((record) => String(record.RECORD_ID) === String(selectedRecordId)) || null,
    [records, selectedRecordId],
  )
  const selectedCanEdit = Number(selectedRecord?.CAN_EDIT) === 1
  const selectedIsCompleted = String(selectedRecord?.RECORD_STATUS || '').toUpperCase() === 'COMPLETED'

  const filteredRecords = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return records.filter((record) => {
      const matchesStatus = statusFilter === 'ALL' || String(record.RECORD_STATUS || '').toUpperCase() === statusFilter
      const matchesQuery = !normalized || [
        record.CHILD_NAME,
        record.SERVICE_NAME,
        record.DIAGNOSIS_TYPE,
        record.PROGRESS_LEVEL,
        record.RECORD_STATUS,
        record.RECORD_ID,
        record.CHILD_ID,
      ].some((value) => String(value || '').toLowerCase().includes(normalized))
      return matchesStatus && matchesQuery
    })
  }, [records, query, statusFilter])

  const totals = useMemo(() => {
    // Statistics follow the selected child, while editing remains tied to
    // the selected service record.
    // Example: a child with Speech Therapy + Occupational Therapy shows both
    // assigned services, but the editor still updates only the chosen record.
    if (!selectedRecord) {
      return {
        all: 0,
        active: 0,
        completed: 0,
        sessions: 0,
      }
    }

    const childRecords = records.filter(
      (record) => String(record.CHILD_ID) === String(selectedRecord.CHILD_ID),
    )

    return {
      all: childRecords.length,
      active: childRecords.filter(
        (record) => String(record.RECORD_STATUS || '').toUpperCase() === 'ACTIVE',
      ).length,
      completed: childRecords.filter(
        (record) => String(record.RECORD_STATUS || '').toUpperCase() === 'COMPLETED',
      ).length,
      sessions: childRecords.reduce(
        (total, record) => total + Number(record.SESSION_COUNT || 0),
        0,
      ),
    }
  }, [records, selectedRecord])

  const selectRecord = (record) => {
    setSelectedRecordId(String(record.RECORD_ID))
    setForm(recordToForm(record))
    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const resetCurrent = () => {
    setForm(recordToForm(selectedRecord))
    setError('')
    setSuccess('')
  }

  const saveProgress = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!selectedRecord) {
      setError('Select an assigned child-service record first.')
      return
    }
    if (!selectedCanEdit) {
      setError('This service record is inactive and cannot be changed from Progress.')
      return
    }

    if (String(form.status || '').toUpperCase() === 'COMPLETED' && String(selectedRecord.RECORD_STATUS || '').toUpperCase() !== 'COMPLETED') {
      const confirmed = window.confirm(`Mark ${selectedRecord.CHILD_NAME}'s ${selectedRecord.SERVICE_NAME} service as Completed? This completes only this service record, not the child's profile.`)
      if (!confirmed) return
    }

    setSaving(true)
    try {
      const normalizedForm = {
        assessmentSummary: form.assessmentSummary,
        serviceGoal: form.serviceGoal,
        progressLevel: form.progressLevel,
        status: String(form.status || '').trim()
          .replace(/^active$/i, 'Active')
          .replace(/^completed$/i, 'Completed')
          .replace(/^inactive$/i, 'Inactive'),
      }

      if (!['Active', 'Completed', 'Inactive'].includes(normalizedForm.status)) {
        setError('Record status must be Active, Completed or Inactive.')
        return
      }

      const result = await updateProviderProgress(
        session.employeeId,
        selectedRecord.RECORD_ID,
        normalizedForm,
      )
      setSuccess(result.message || 'Progress record updated successfully.')

      const refreshed = await getProviderProgress(session.employeeId)
      const nextRecords = refreshed.progressRecords || []
      setRecords(nextRecords)
      const updated = nextRecords.find((item) => item.RECORD_ID === selectedRecord.RECORD_ID) || null
      if (updated) setForm(recordToForm(updated))
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="employee-section-page provider-progress-page">
      <div className="employee-section-heading assigned-page-heading">
        <div className="employee-heading-icon"><Activity size={25} /></div>
        <div>
          <div className="employee-section-kicker">STAFF WORKSPACE</div>
          <h1>Progress</h1>
          <p>Review and update assigned child service records directly in CHILD_SERVICE_RECORD.</p>
        </div>
      </div>

      {error && <div className="employee-alert">{error}</div>}
      {success && <div className="employee-success-alert">{success}</div>}

      <section className="progress-summary-grid">
        <div className="progress-summary-card">
          <div className="progress-summary-icon"><ClipboardPenLine size={19} /></div>
          <div><span>Assigned records</span><strong>{loading ? '—' : totals.all}</strong></div>
        </div>
        <div className="progress-summary-card">
          <div className="progress-summary-icon"><Activity size={19} /></div>
          <div><span>Active records</span><strong>{loading ? '—' : totals.active}</strong></div>
        </div>
        <div className="progress-summary-card">
          <div className="progress-summary-icon"><CheckCircle2 size={19} /></div>
          <div><span>Completed</span><strong>{loading ? '—' : totals.completed}</strong></div>
        </div>
        <div className="progress-summary-card">
          <div className="progress-summary-icon"><CalendarDays size={19} /></div>
          <div><span>Recorded sessions</span><strong>{loading ? '—' : totals.sessions}</strong></div>
        </div>
      </section>
      <div className="progress-summary-context">
        <UserRound size={16} />
        <span>Overview for</span>
        <strong>{selectedRecord?.CHILD_NAME || 'no child selected'}</strong>
        <small>Cards combine all service records assigned to this child; the editor below changes only the selected service.</small>
      </div>

      <section className="employee-panel progress-editor-panel">
        <div className="employee-panel-head progress-panel-head">
          <div>
            <div className="employee-section-kicker">UPDATE RECORD</div>
            <h2>{selectedRecord ? `${selectedRecord.CHILD_NAME} · ${selectedRecord.SERVICE_NAME}` : 'Progress editor'}</h2>
            <p>{selectedIsCompleted ? 'Correct the final assessment, service goal or progress level for this completed service. Its Completed status and attendance stay locked.' : selectedCanEdit ? 'Update assessment, service goal, progress and the status of this specific therapy/service record. Last session comes from Attendance.' : 'This inactive historical service record is available for review but can no longer be edited.'} Completing a service does not deactivate the child profile.</p>
          </div>
          <div className="attendance-source-chip"><FileText size={15} /> CHILD_SERVICE_RECORD</div>
        </div>

        {loading && <div className="employee-empty-state">Loading progress records from Oracle...</div>}

        {!loading && !records.length && (
          <div className="employee-empty-state">No child-service records are currently assigned to this provider.</div>
        )}

        {!loading && selectedRecord && (
          <form className="progress-form" onSubmit={saveProgress}>
            <div className="progress-record-context">
              <div><UserRound size={16} /><span>Child</span><strong>{selectedRecord.CHILD_NAME}</strong></div>
              <div><Stethoscope size={16} /><span>Service</span><strong>{selectedRecord.SERVICE_NAME}</strong></div>
              <div><ClipboardPenLine size={16} /><span>Record ID</span><strong>{selectedRecord.RECORD_ID}</strong></div>
              <div><CalendarDays size={16} /><span>Sessions</span><strong>{selectedRecord.SESSION_COUNT || 0}</strong></div>
            </div>

            {selectedIsCompleted && <div className="progress-readonly-notice"><CheckCircle2 size={17} /><div><strong>Completed service · final progress editable</strong><span>You can correct the assessment summary, service goal and progress level. Status and attendance remain locked.</span></div></div>}
            {!selectedCanEdit && !selectedIsCompleted && <div className="progress-readonly-notice"><CheckCircle2 size={17} /><div><strong>Read-only record</strong><span>This service is {String(selectedRecord.RECORD_STATUS || 'not active').toLowerCase()}. Its saved assessment, goal, progress and attendance remain visible as history.</span></div></div>}

            <label className="progress-field progress-field-full">
              <span>Assessment summary</span>
              <textarea
                value={form.assessmentSummary}
                maxLength={500}
                disabled={saving || !selectedCanEdit}
                onChange={(event) => setForm((current) => ({ ...current, assessmentSummary: event.target.value }))}
                placeholder="Current assessment findings..."
              />
              <small>{form.assessmentSummary.length}/500</small>
            </label>

            <label className="progress-field progress-field-full">
              <span>Service goal</span>
              <textarea
                value={form.serviceGoal}
                maxLength={300}
                disabled={saving || !selectedCanEdit}
                onChange={(event) => setForm((current) => ({ ...current, serviceGoal: event.target.value }))}
                placeholder="Goal for this service record..."
              />
              <small>{form.serviceGoal.length}/300</small>
            </label>

            <label className="progress-field">
              <span>Progress level</span>
              <select
                value={form.progressLevel}
                disabled={saving || !selectedCanEdit}
                onChange={(event) => setForm((current) => ({ ...current, progressLevel: event.target.value }))}
              >
                <option value="">Select progress level</option>
                <option value="Not Started">Not Started</option>
                <option value="Beginning">Beginning</option>
                <option value="Developing">Developing</option>
                <option value="Improving">Improving</option>
                <option value="Achieved">Achieved</option>
              </select>
            </label>

            <label className="progress-field">
              <span>Record status</span>
              <select
                value={form.status}
                disabled={saving || !selectedCanEdit || selectedIsCompleted}
                onChange={(event) => setForm((current) => ({
                  ...current,
                  status: event.target.value,
                  progressLevel: event.target.value === 'Completed' ? 'Achieved' : current.progressLevel,
                }))}
              >
                <option value="">Select status</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>

            <label className="progress-field">
              <span>Last session</span>
              <input
                type="date"
                value={form.lastSession}
                disabled
              />
              <small>Automatically synchronized from Attendance</small>
            </label>

            <div className="progress-field progress-readonly-field">
              <span>Attendance</span>
              <div className="progress-attendance-readout">
                <strong>{selectedRecord.PRESENT_COUNT || 0}</strong>
                <small>present of {selectedRecord.SESSION_COUNT || 0} recorded sessions</small>
              </div>
            </div>

            <div className="progress-form-actions">
              <button type="button" className="attendance-secondary-button" onClick={resetCurrent} disabled={saving || !selectedCanEdit}>
                <X size={16} /> Reset changes
              </button>
              <button type="submit" className="attendance-save-button" disabled={saving || !selectedCanEdit}>
                <Save size={16} /> {saving ? 'Saving...' : selectedIsCompleted ? 'Save final progress' : 'Save progress'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="employee-panel progress-records-panel">
        <div className="employee-panel-head progress-panel-head">
          <div>
            <div className="employee-section-kicker">ASSIGNED RECORDS</div>
            <h2>Progress records</h2>
            <p>Select a record below to edit its current progress information.</p>
          </div>
          <button className="attendance-refresh-button" type="button" onClick={() => loadProgress({ keepSelection: true })} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        <div className="progress-filter-row">
          <label className="assigned-search-box">
            <Search size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search child, service, progress, diagnosis or ID"
            />
          </label>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter progress record status">
            <option value="ALL">All record statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {!loading && !filteredRecords.length && (
          <div className="employee-empty-state">
            {records.length ? 'No progress records match your search or filter.' : 'No progress records are assigned to this provider.'}
          </div>
        )}

        {!loading && filteredRecords.length > 0 && (
          <div className="progress-record-list">
            {filteredRecords.map((record) => {
              const selected = String(record.RECORD_ID) === String(selectedRecordId)
              return (
                <article className={`progress-record-card ${selected ? 'selected' : ''} ${Number(record.CAN_EDIT) === 1 ? '' : 'read-only'}`} key={record.RECORD_ID}>
                  <div className="progress-record-avatar">{record.CHILD_NAME?.[0]?.toUpperCase() || 'C'}</div>
                  <div className="progress-record-main">
                    <div className="progress-record-title-row">
                      <h3>{record.CHILD_NAME}</h3>
                      <StatusBadge>{record.RECORD_STATUS || 'Not set'}</StatusBadge>
                    </div>
                    <p><Stethoscope size={14} /> {record.SERVICE_NAME}</p>
                    <div className="progress-record-meta">
                      <span>Record <strong>{record.RECORD_ID}</strong></span>
                      <span>Progress <strong>{record.PROGRESS_LEVEL || 'Not recorded'}</strong></span>
                      <span>Last session <strong>{formatDate(record.LAST_SESSION)}</strong></span>
                    </div>
                  </div>
                  <div className="progress-record-goal">
                    <span><Target size={14} /> Service goal</span>
                    <p>{record.SERVICE_GOAL || 'No service goal recorded yet.'}</p>
                  </div>
                  <button className="progress-edit-button" type="button" onClick={() => selectRecord(record)}>
                    <ClipboardPenLine size={15} /> {selected
                      ? (Number(record.CAN_EDIT) === 1 ? (String(record.RECORD_STATUS || '').toUpperCase() === 'COMPLETED' ? 'Editing final progress' : 'Editing') : 'Viewing')
                      : (Number(record.CAN_EDIT) === 1 ? (String(record.RECORD_STATUS || '').toUpperCase() === 'COMPLETED' ? 'Edit final progress' : 'Edit progress') : 'View record')}
                  </button>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
