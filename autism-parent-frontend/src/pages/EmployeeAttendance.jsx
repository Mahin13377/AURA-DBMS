import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Pencil,
  RefreshCw,
  Save,
  Search,
  Stethoscope,
  UserRound,
  X,
  XCircle,
} from 'lucide-react'
import {
  createProviderAttendance,
  getProviderAttendance,
  updateProviderAttendance,
} from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { StatusBadge } from '../components/UI'

function todayLocal() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(value) {
  if (!value) return 'Not recorded'
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return String(value)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function EmployeeAttendance() {
  const session = getEmployeeSession()
  const [searchParams] = useSearchParams()
  const requestedRecordId = searchParams.get('recordId')
  const [assignedRecords, setAssignedRecords] = useState([])
  const [attendance, setAttendance] = useState([])
  const [recordSummaries, setRecordSummaries] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [query, setQuery] = useState('')
  const [historyStatus, setHistoryStatus] = useState('ALL')
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ recordId: '', sessionDate: todayLocal(), status: 'Present' })

  const loadAttendance = async ({ quiet = false } = {}) => {
    if (!quiet) setLoading(true)
    setError('')

    try {
      const result = await getProviderAttendance(session.employeeId)
      const records = result.assignedRecords || []
      setAssignedRecords(records)
      setAttendance(result.attendance || [])
      setRecordSummaries(result.recordSummaries || [])
      setForm((current) => {
        const requested = records.find((record) => String(record.RECORD_ID) === String(requestedRecordId))
        const currentStillActive = records.find((record) => String(record.RECORD_ID) === String(current.recordId))
        const chosen = currentStillActive || requested || records[0] || null
        return {
          ...current,
          recordId: chosen?.RECORD_ID ? String(chosen.RECORD_ID) : '',
        }
      })
    } catch (err) {
      setError(err.message)
    } finally {
      if (!quiet) setLoading(false)
    }
  }

  useEffect(() => {
    loadAttendance()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.employeeId, requestedRecordId])

  const selectedRecord = assignedRecords.find((record) => String(record.RECORD_ID) === String(form.recordId))
  const selectedRecordSummary = recordSummaries.find(
    (summary) => String(summary.RECORD_ID) === String(form.recordId)
  )

  // Overview statistics are child-level across all of the selected child's
  // services. The attendance form remains tied to one service record.
  const selectedAttendance = useMemo(() => {
    if (!selectedRecord?.CHILD_ID) return []
    return attendance.filter((row) => String(row.CHILD_ID) === String(selectedRecord.CHILD_ID))
  }, [attendance, selectedRecord?.CHILD_ID])

  const totals = useMemo(() => {
    const count = (status) => selectedAttendance.filter(
      (row) => String(row.STATUS || '').toUpperCase() === status
    ).length
    return {
      total: selectedAttendance.length,
      present: count('PRESENT'),
      absent: count('ABSENT'),
      late: count('LATE'),
      excused: count('EXCUSED'),
    }
  }, [selectedAttendance])

  const filteredAttendance = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return attendance.filter((row) => {
      const matchesStatus = historyStatus === 'ALL' || String(row.STATUS || '').toUpperCase() === historyStatus
      const matchesQuery = !normalizedQuery || [
        row.CHILD_NAME,
        row.SERVICE_NAME,
        row.CHILD_ID,
        row.RECORD_ID,
        row.SESSION_DATE,
      ].some((value) => String(value || '').toLowerCase().includes(normalizedQuery))

      return matchesStatus && matchesQuery
    })
  }, [attendance, query, historyStatus])

  const resetForm = () => {
    setEditing(false)
    setForm({
      recordId: form.recordId || (assignedRecords[0]?.RECORD_ID ? String(assignedRecords[0].RECORD_ID) : ''),
      sessionDate: todayLocal(),
      status: 'Present',
    })
  }

  const startEdit = (row) => {
    setError('')
    setSuccess('')
    setEditing(true)
    setForm({
      recordId: String(row.RECORD_ID),
      sessionDate: String(row.SESSION_DATE).slice(0, 10),
      status: row.STATUS || 'Present',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submitAttendance = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!form.recordId || !form.sessionDate || !form.status) {
      setError('Choose an assigned child/service, session date and attendance status.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        recordId: Number(form.recordId),
        sessionDate: form.sessionDate,
        status: form.status,
      }
      const result = editing
        ? await updateProviderAttendance(session.employeeId, payload)
        : await createProviderAttendance(session.employeeId, payload)

      setSuccess(result.message || (editing ? 'Attendance updated.' : 'Attendance recorded.'))
      resetForm()
      await loadAttendance({ quiet: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="employee-section-page provider-attendance-page">
      <div className="employee-section-heading assigned-page-heading">
        <div className="employee-heading-icon"><ClipboardCheck size={25} /></div>
        <div>
          <div className="employee-section-kicker">STAFF WORKSPACE</div>
          <h1>Attendance</h1>
          <p>Record and edit service-session attendance directly in the Oracle ATTENDANCE table.</p>
        </div>
      </div>

      {error && <div className="employee-alert">{error}</div>}
      {success && <div className="employee-success-alert">{success}</div>}

      <section className="attendance-summary-grid">
        <div className="attendance-summary-card">
          <div className="attendance-summary-icon"><ClipboardCheck size={19} /></div>
          <div><span>Total sessions</span><strong>{loading ? '—' : totals.total}</strong></div>
        </div>
        <div className="attendance-summary-card">
          <div className="attendance-summary-icon"><CheckCircle2 size={19} /></div>
          <div><span>Present</span><strong>{loading ? '—' : totals.present}</strong></div>
        </div>
        <div className="attendance-summary-card">
          <div className="attendance-summary-icon"><XCircle size={19} /></div>
          <div><span>Absent</span><strong>{loading ? '—' : totals.absent}</strong></div>
        </div>
        <div className="attendance-summary-card">
          <div className="attendance-summary-icon"><Clock3 size={19} /></div>
          <div><span>Late</span><strong>{loading ? '—' : totals.late}</strong></div>
        </div>
        <div className="attendance-summary-card">
          <div className="attendance-summary-icon"><CalendarDays size={19} /></div>
          <div><span>Excused</span><strong>{loading ? '—' : totals.excused}</strong></div>
        </div>
      </section>
      <div className="progress-summary-context attendance-summary-context">
        <UserRound size={16} />
        <span>Attendance overview for</span>
        <strong>{selectedRecord?.CHILD_NAME || 'no child selected'}</strong>
        <small>Cards combine recorded sessions from all services for this child; the form below records one selected service.</small>
      </div>

      <section className="employee-panel attendance-entry-panel">
        <div className="employee-panel-head attendance-panel-head">
          <div>
            <div className="employee-section-kicker">{editing ? 'EDIT RECORD' : 'NEW SESSION'}</div>
            <h2>{editing ? 'Update attendance' : 'Record attendance'}</h2>
            <p>{editing ? 'Only the attendance status is editable for an existing composite-key record.' : 'Choose one of your assigned child-service records and save the session.'}</p>
          </div>
          <div className="attendance-source-chip"><Stethoscope size={15} /> ATTENDANCE</div>
        </div>

        {!loading && !assignedRecords.length ? (
          <div className="employee-empty-state">No service records are assigned to this provider, so attendance cannot be recorded yet.</div>
        ) : (
          <form className="attendance-form" onSubmit={submitAttendance}>
            <label className="attendance-field attendance-field-wide">
              <span>Assigned child & service</span>
              <select
                value={form.recordId}
                disabled={editing || saving || loading}
                onChange={(event) => setForm((current) => ({ ...current, recordId: event.target.value }))}
              >
                {!form.recordId && <option value="">Select an assigned record</option>}
                {assignedRecords.map((record) => (
                  <option key={record.ASSIGNMENT_ID} value={record.RECORD_ID}>
                    {record.CHILD_NAME} — {record.SERVICE_NAME} (Record {record.RECORD_ID})
                  </option>
                ))}
              </select>
            </label>

            <label className="attendance-field">
              <span>Session date</span>
              <input
                type="date"
                value={form.sessionDate}
                disabled={editing || saving}
                onChange={(event) => setForm((current) => ({ ...current, sessionDate: event.target.value }))}
              />
            </label>

            <div className="attendance-field">
              <span>Attendance status</span>
              <div className="attendance-status-options">
                {['Present', 'Absent', 'Late', 'Excused'].map((status) => (
                  <label key={status} className={`attendance-status-option ${form.status === status ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="attendance-status"
                      value={status}
                      checked={form.status === status}
                      disabled={saving}
                      onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
                    />
                    {status}
                  </label>
                ))}
              </div>
            </div>

            <div className="attendance-form-context">
              <div><UserRound size={16} /><span>Child</span><strong>{selectedRecord?.CHILD_NAME || '—'}</strong></div>
              <div><Stethoscope size={16} /><span>Service</span><strong>{selectedRecord?.SERVICE_NAME || '—'}</strong></div>
              <div><CalendarDays size={16} /><span>Record ID</span><strong>{selectedRecord?.RECORD_ID || '—'}</strong></div>
              <div><CheckCircle2 size={16} /><span>Service attendance</span><strong>{Number(selectedRecordSummary?.ATTENDANCE_RATE || 0).toFixed(1)}%</strong></div>
            </div>

            <div className="attendance-form-actions">
              {editing && (
                <button type="button" className="attendance-secondary-button" onClick={resetForm} disabled={saving}>
                  <X size={16} /> Cancel edit
                </button>
              )}
              <button type="submit" className="attendance-save-button" disabled={saving || loading || !assignedRecords.length}>
                <Save size={16} /> {saving ? 'Saving...' : editing ? 'Update attendance' : 'Save attendance'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="employee-panel attendance-history-panel">
        <div className="employee-panel-head attendance-panel-head">
          <div>
            <div className="employee-section-kicker">ORACLE HISTORY</div>
            <h2>Recorded sessions</h2>
            <p>Every row below comes from ATTENDANCE for service records assigned to you.</p>
          </div>
          <button className="attendance-refresh-button" type="button" onClick={() => loadAttendance()} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        <div className="attendance-filter-row">
          <label className="assigned-search-box">
            <Search size={17} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search child, service, date or record ID" />
          </label>
          <select value={historyStatus} onChange={(event) => setHistoryStatus(event.target.value)} aria-label="Filter attendance status">
            <option value="ALL">All statuses</option>
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
            <option value="LATE">Late</option>
            <option value="EXCUSED">Excused</option>
          </select>
        </div>

        {loading && <div className="employee-empty-state">Loading attendance from Oracle...</div>}
        {!loading && !filteredAttendance.length && (
          <div className="employee-empty-state">
            {attendance.length ? 'No attendance rows match your search or filter.' : 'No attendance has been recorded for your assigned service records yet.'}
          </div>
        )}

        {!loading && filteredAttendance.length > 0 && (
          <div className="attendance-table-wrap">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Session date</th>
                  <th>Child</th>
                  <th>Service</th>
                  <th>Record ID</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendance.map((row) => (
                  <tr key={`${row.RECORD_ID}-${row.SESSION_DATE}`}>
                    <td>{formatDate(row.SESSION_DATE)}</td>
                    <td><strong>{row.CHILD_NAME}</strong><small>Child ID {row.CHILD_ID}</small></td>
                    <td>{row.SERVICE_NAME}</td>
                    <td>{row.RECORD_ID}</td>
                    <td><StatusBadge>{row.STATUS}</StatusBadge></td>
                    <td>
                      {assignedRecords.some((record) => String(record.RECORD_ID) === String(row.RECORD_ID))
                        ? <button className="attendance-edit-button" type="button" onClick={() => startEdit(row)}><Pencil size={14} /> Edit</button>
                        : <span className="read-only-label">Read only</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
