import { useEffect, useMemo, useState } from 'react'
import { BellRing, ClipboardCheck, Edit3, RefreshCw, Save, Search, UserPlus, X } from 'lucide-react'
import { createHrAssignment, getHrAssignments, updateHrAssignment } from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { getHrAccess } from '../utils/hrPermissions'
import { StatusBadge } from '../components/UI'

const today = () => new Date().toISOString().slice(0, 10)
const blank = () => ({ providerId: '', recordId: '', assignmentDate: today(), status: 'Pending' })

export default function HrAssignments() {
  const session = getEmployeeSession()
  const access = getHrAccess(session)
  const [data, setData] = useState({ assignments: [], providers: [], providerServices: [], records: [], pendingRequests: [] })
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(blank())
  const [editingId, setEditingId] = useState(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setError('')
    try {
      setData(await getHrAssignments(session.employeeId))
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => { load() }, [session.employeeId])

  const filtered = useMemo(() => (data.assignments || []).filter((a) =>
    !query.trim() || `${a.PROVIDER_NAME} ${a.CHILD_NAME} ${a.SERVICE_NAME} ${a.STATUS}`.toLowerCase().includes(query.trim().toLowerCase())
  ), [data.assignments, query])

  const selectedRecord = useMemo(() => (data.records || []).find((r) => Number(r.RECORD_ID) === Number(form.recordId)), [data.records, form.recordId])

  const eligibleProviders = useMemo(() => {
    if (!selectedRecord) return []
    const scheduledIds = new Set((data.providerServices || [])
      .filter((item) => Number(item.ORG_SER_ID) === Number(selectedRecord.ORG_SER_ID))
      .map((item) => Number(item.PROVIDER_ID)))
    return (data.providers || []).filter((provider) => scheduledIds.has(Number(provider.PROVIDER_ID)))
  }, [data.providers, data.providerServices, selectedRecord])

  const selectedProviderSchedules = useMemo(() => {
    if (!selectedRecord || !form.providerId) return []
    return (data.providerServices || []).filter((item) =>
      Number(item.ORG_SER_ID) === Number(selectedRecord.ORG_SER_ID) && Number(item.PROVIDER_ID) === Number(form.providerId)
    )
  }, [data.providerServices, form.providerId, selectedRecord])

  const queueSummary = useMemo(() => {
    const waitingProvider = (data.assignments || []).filter((item) => String(item.STATUS || '').toUpperCase() === 'PENDING').length
    const needsReassignment = (data.pendingRequests || []).filter((item) => String(item.LAST_ASSIGNMENT_STATUS || '').toUpperCase() === 'DECLINED').length
    const newRequests = Math.max((data.pendingRequests || []).length - needsReassignment, 0)
    return { newRequests, waitingProvider, needsReassignment }
  }, [data.assignments, data.pendingRequests])

  const assignRequest = (request) => {
    setEditingId(null)
    setForm({ providerId: '', recordId: String(request.RECORD_ID), assignmentDate: today(), status: 'Pending' })
    setOpen(true)
    setError('')
    setSuccess('')
  }

  const edit = (assignment) => {
    setEditingId(assignment.ASSIGNMENT_ID)
    setForm({
      providerId: String(assignment.PROVIDER_ID),
      recordId: String(assignment.RECORD_ID),
      assignmentDate: assignment.ASSIGNMENT_DATE || today(),
      status: assignment.STATUS || 'Active',
    })
    setOpen(true)
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const payload = {
        ...form,
        providerId: Number(form.providerId),
        recordId: Number(form.recordId),
        status: editingId ? form.status : 'Pending',
      }
      if (!editingId) {
        const provider = (data.providers || []).find((item) => Number(item.PROVIDER_ID) === Number(payload.providerId))
        const record = (data.records || []).find((item) => Number(item.RECORD_ID) === Number(payload.recordId))
        const confirmed = window.confirm(`Send ${record?.CHILD_NAME || 'this child'}'s ${record?.SERVICE_NAME || 'service'} request to ${provider?.NAME || 'the selected provider'}?`)
        if (!confirmed) return
      } else if (String(payload.status || '').toUpperCase() === 'COMPLETED') {
        const confirmed = window.confirm('Mark this assignment and the linked service record as Completed?')
        if (!confirmed) return
      }
      const result = editingId
        ? await updateHrAssignment(session.employeeId, editingId, payload)
        : await createHrAssignment(session.employeeId, payload)
      setSuccess(result.message)
      setOpen(false)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="employee-section-page employee-functional-page">
      <div className="employee-section-heading functional-heading-action">
        <div className="employee-heading-icon"><ClipboardCheck size={25} /></div>
        <div>
          <div className="employee-section-kicker">HR WORKSPACE</div>
          <h1>Service Requests & Assignments</h1>
          <p>Review parent requests, choose a provider for the requested service, and track provider acceptance.</p>
        </div>
        <button className="attendance-refresh-button heading-action-button" onClick={load}><RefreshCw size={15} /> Refresh</button>
      </div>

      {!access.canManageAssignments && <div className="employee-permission-note">Low permission: service requests and assignments are read-only.</div>}
      {error && <div className="employee-alert">{error}</div>}
      {success && <div className="employee-success-alert">{success}</div>}


      <section className="assignment-queue-summary">
        <button type="button" className="assignment-queue-card" onClick={() => document.querySelector('.request-review-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          <span>New requests</span><strong>{queueSummary.newRequests}</strong><small>Need provider selection</small>
        </button>
        <button type="button" className="assignment-queue-card" onClick={() => setQuery('Pending')}>
          <span>Provider responses</span><strong>{queueSummary.waitingProvider}</strong><small>Waiting for accept / decline</small>
        </button>
        <button type="button" className="assignment-queue-card danger" onClick={() => document.querySelector('.request-review-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          <span>Needs reassignment</span><strong>{queueSummary.needsReassignment}</strong><small>Latest provider declined</small>
        </button>
      </section>

      <section className="employee-panel functional-panel request-review-panel">
        <div className="employee-panel-head">
          <div>
            <div className="employee-section-kicker">NOTIFICATIONS</div>
            <h2>Pending parent service requests</h2>
            <p>These requests need an HR/Admin to select a suitable service provider.</p>
          </div>
          <div className="request-count-pill"><BellRing size={16} /> {(data.pendingRequests || []).length} pending</div>
        </div>

        {(data.pendingRequests || []).length ? (
          <div className="request-card-list">
            {(data.pendingRequests || []).map((request) => {
              const wasDeclined = String(request.LAST_ASSIGNMENT_STATUS || '').toUpperCase() === 'DECLINED'
              const matchingCount = (data.providerServices || []).filter((item) => Number(item.ORG_SER_ID) === Number(request.ORG_SER_ID)).length
              return (
                <article className="request-review-card" key={request.RECORD_ID}>
                  <div className="request-review-main">
                    <div className="request-review-icon"><BellRing size={19} /></div>
                    <div>
                      <div className="request-review-title-row">
                        <h3>{request.CHILD_NAME}</h3>
                        <StatusBadge>{wasDeclined ? 'Needs reassignment' : 'New request'}</StatusBadge>
                      </div>
                      <p><strong>{request.SERVICE_NAME}</strong> requested by {request.PARENT_NAME}</p>
                      <small>Record #{request.RECORD_ID} · Fee: {request.FEE == null ? 'Not set' : `৳ ${request.FEE}`} · {matchingCount} scheduled provider{matchingCount === 1 ? '' : 's'}</small>
                    </div>
                  </div>
                  {access.canManageAssignments && (
                    <button className="attendance-save-button" onClick={() => assignRequest(request)}>
                      <UserPlus size={15} /> {wasDeclined ? 'Reassign provider' : 'Assign provider'}
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        ) : <div className="employee-empty-state">No parent service requests are waiting for assignment.</div>}
      </section>

      {open && (
        <section className="employee-panel functional-panel">
          <div className="employee-panel-head">
            <div>
              <div className="employee-section-kicker">{editingId ? 'EDIT ASSIGNMENT' : 'APPROVE REQUEST'}</div>
              <h2>{editingId ? `Assignment #${editingId}` : 'Choose a provider for the requested service'}</h2>
              {!editingId && selectedRecord && <p>{selectedRecord.CHILD_NAME} · {selectedRecord.SERVICE_NAME}</p>}
            </div>
            <button className="icon-close-button" onClick={() => setOpen(false)}><X size={18} /></button>
          </div>

          <form className="crud-form-grid" onSubmit={submit}>
            <label>
              <span>Provider *</span>
              <select required value={form.providerId} onChange={(e) => setForm({ ...form, providerId: e.target.value })}>
                <option value="">Select provider</option>
                {(editingId ? data.providers || [] : eligibleProviders).map((provider) => (
                  <option key={provider.PROVIDER_ID} value={provider.PROVIDER_ID}>
                    {provider.NAME} — {provider.SPECIALIZATION} · {Number(provider.ACTIVE_ASSIGNMENT_COUNT || 0)} active · {Number(provider.PENDING_ASSIGNMENT_COUNT || 0)} pending · {Number(provider.ACTIVE_SCHEDULE_COUNT || 0)} schedules
                  </option>
                ))}
              </select>
              {!editingId && selectedRecord && eligibleProviders.length === 0 && <small className="field-help-error">No active provider schedule is configured for {selectedRecord.SERVICE_NAME}. Add the provider to that service in Schedules first.</small>}
              {!editingId && selectedRecord && eligibleProviders.length > 0 && <small className="field-help">Only providers scheduled for {selectedRecord.SERVICE_NAME} are shown. The option also shows their current active/pending caseload and active schedule count.</small>}
              {!editingId && selectedProviderSchedules.length > 0 && (
                <div className="provider-availability-preview">
                  <strong>Availability for this service</strong>
                  {selectedProviderSchedules.map((slot, index) => <span key={`${slot.PROVIDER_ID}-${slot.ORG_SER_ID}-${index}`}>{slot.AVAILABLE_DAY}: {slot.START_TIME || '—'}{slot.END_TIME ? ` – ${slot.END_TIME}` : ''}</span>)}
                </div>
              )}
            </label>

            <label>
              <span>Child / requested service</span>
              <input value={selectedRecord ? `${selectedRecord.CHILD_NAME} — ${selectedRecord.SERVICE_NAME}` : ''} readOnly />
            </label>

            <label>
              <span>Assignment date *</span>
              <input type="date" required value={form.assignmentDate} onChange={(e) => setForm({ ...form, assignmentDate: e.target.value })} />
            </label>

            {editingId ? (
              <label>
                <span>Status</span>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {String(form.status).toUpperCase() === 'ACTIVE' ? <>
                    <option>Active</option>
                    <option>Completed</option>
                    <option>Inactive</option>
                  </> : String(form.status).toUpperCase() === 'DECLINED' ? <>
                    <option>Declined</option>
                    <option>Inactive</option>
                  </> : String(form.status).toUpperCase() === 'CANCELLED' ? <>
                    <option>Cancelled</option>
                  </> : <>
                    <option>Pending</option>
                    <option>Inactive</option>
                  </>}
                </select>
              </label>
            ) : (
              <label>
                <span>Provider response</span>
                <input value="Pending acceptance" readOnly />
              </label>
            )}

            <div className="crud-form-actions">
              <button type="button" className="attendance-secondary-button" onClick={() => setOpen(false)}>Cancel</button>
              <button className="attendance-save-button" disabled={saving || (!editingId && eligibleProviders.length === 0)}>
                <Save size={15} /> {saving ? 'Saving…' : editingId ? 'Save assignment' : 'Send to provider'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="employee-panel functional-panel">
        <div className="functional-toolbar">
          <label className="assigned-search-box"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search provider, child or service" /></label>
          <div />
          <button className="attendance-refresh-button" onClick={load}><RefreshCw size={15} /> Refresh</button>
        </div>
        <div className="functional-table-wrap">
          <table className="functional-table">
            <thead><tr><th>Provider</th><th>Child / Service</th><th>Date</th><th>Status</th><th /></tr></thead>
            <tbody>
              {filtered.map((assignment) => (
                <tr key={assignment.ASSIGNMENT_ID}>
                  <td><strong>{assignment.PROVIDER_NAME}</strong><small>{assignment.SPECIALIZATION}</small></td>
                  <td><strong>{assignment.CHILD_NAME}</strong><small>{assignment.SERVICE_NAME} · Record #{assignment.RECORD_ID}</small></td>
                  <td>{assignment.ASSIGNMENT_DATE}</td>
                  <td><StatusBadge>{assignment.STATUS}</StatusBadge></td>
                  <td>{access.canManageAssignments ? <button className="table-edit-button" onClick={() => edit(assignment)}><Edit3 size={14} /> Edit</button> : <span className="read-only-label">View only</span>}</td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan="5" className="employee-empty-cell">No assignments found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
