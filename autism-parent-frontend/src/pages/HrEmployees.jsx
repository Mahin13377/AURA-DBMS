import { useEffect, useMemo, useState } from 'react'
import { Edit3, Plus, RefreshCw, Save, Search, ShieldCheck, Stethoscope, Trash2, UserCheck, UserX, UsersRound, X } from 'lucide-react'
import { createHrEmployee, deleteHrEmployee, getHrEmployees, updateHrEmployee, updateHrEmployeeStatus } from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { getHrAccess } from '../utils/hrPermissions'
import { StatusBadge } from '../components/UI'

const blank = { name: '', email: '', password: '', phone: '', gender: '', status: 'Active', nid: '', role: 'SERVICE_PROVIDER', specialization: '', department: 'Administration', referralAuthority: 'Authorized', permissionLevel: 'Medium' }


const emailValidationError = (email) => {
  if (!email) return ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? '' : 'Please enter a valid email address.'
}

export default function HrEmployees() {
  const session = getEmployeeSession()
  const access = getHrAccess(session)
  const [employees, setEmployees] = useState([])
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [form, setForm] = useState(blank)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)
  const [workingId, setWorkingId] = useState(null)

  const emailError = emailValidationError(form.email)
  const phoneError = form.phone && (form.phone.length !== 11 ? 'Phone number must contain exactly 11 digits.' : !form.phone.startsWith('01') ? 'Phone number must start with 01.' : '')
  const nidError = form.nid && !/^(\d{10}|\d{13}|\d{17})$/.test(form.nid) ? 'NID must contain exactly 10, 13, or 17 digits.' : ''
  const passwordError = !editingId && form.password && form.password.length < 5 ? 'Password must be at least 5 characters.' : ''

  const load = async () => {
    setError('')
    try { setEmployees((await getHrEmployees(session.employeeId)).employees || []) }
    catch (err) { setError(err.message) }
  }
  useEffect(() => { load() }, [session.employeeId])

  const filtered = useMemo(() => employees.filter((item) => {
    const text = `${item.NAME} ${item.EMAIL} ${item.NID} ${item.ROLE} ${item.SPECIALIZATION || ''} ${item.DEPARTMENT || ''} ${item.SUPERVISOR_NAME || ''}`.toLowerCase()
    return (roleFilter === 'ALL' || item.ROLE === roleFilter) && (!query.trim() || text.includes(query.trim().toLowerCase()))
  }), [employees, query, roleFilter])

  const startCreate = () => {
    setEditingId(null)
    setForm({ ...blank, role: access.isHigh ? 'SERVICE_PROVIDER' : 'SERVICE_PROVIDER' })
    setShowForm(true); setError(''); setSuccess('')
  }

  const startEdit = (item) => {
    if (item.ROLE === 'HR_ADMIN' && !access.canManageHrAdmins) return
    if (item.ROLE === 'SERVICE_PROVIDER' && !access.canEditProvider) return
    setEditingId(item.USER_ID)
    setForm({
      name: item.NAME || '', email: item.EMAIL || '', password: '', phone: item.PHONE || '', gender: item.GENDER || '', status: item.EMPLOYEE_STATUS || 'Active', nid: item.NID || '', role: item.ROLE,
      specialization: item.SPECIALIZATION || '', department: item.DEPARTMENT || 'Administration', referralAuthority: item.REFERRAL_AUTHORITY || 'Restricted', permissionLevel: item.PERMISSION_LEVEL || 'Medium',
    })
    setShowForm(true); setError(''); setSuccess('')
  }

  const submit = async (e) => {
    e.preventDefault(); setError(''); setSuccess('')
    if (emailError || phoneError || nidError || passwordError) { setError('Please fix the red errors below before saving.'); return }
    setSaving(true)
    try {
      const result = editingId ? await updateHrEmployee(session.employeeId, editingId, form) : await createHrEmployee(session.employeeId, form)
      setSuccess(result.message); setShowForm(false); setEditingId(null); setForm(blank); await load()
    } catch (err) { setError(err.message) }
    finally { setSaving(false) }
  }

  const toggleStatus = async (item) => {
    const active = String(item.EMPLOYEE_STATUS || 'Active').toUpperCase() === 'ACTIVE'
    const next = active ? 'Inactive' : 'Active'
    if (!window.confirm(`${active ? 'Deactivate' : 'Reactivate'} ${item.NAME}'s employee account?`)) return
    setWorkingId(item.USER_ID); setError(''); setSuccess('')
    try { const result = await updateHrEmployeeStatus(session.employeeId, item.USER_ID, next); setSuccess(result.message); await load() }
    catch (err) { setError(err.message) }
    finally { setWorkingId(null) }
  }

  const permanentlyDelete = async (item) => {
    if (!window.confirm(`PERMANENT DELETE\n\nDelete ${item.NAME}'s employee account? Provider schedules/assignments will be removed. HR-owned referrals will be reassigned to you.\n\nThis cannot be undone.`)) return
    setWorkingId(item.USER_ID); setError(''); setSuccess('')
    try { const result = await deleteHrEmployee(session.employeeId, item.USER_ID); setSuccess(result.message); if (editingId === item.USER_ID) setShowForm(false); await load() }
    catch (err) { setError(err.message) }
    finally { setWorkingId(null) }
  }

  const canEdit = (item) => item.ROLE === 'HR_ADMIN' ? access.canManageHrAdmins : access.canEditProvider
  const canStatus = (item) => access.canChangeEmployeeStatus && item.USER_ID !== session.employeeId && (item.ROLE !== 'HR_ADMIN' || access.isHigh)

  return (
    <div className="employee-section-page employee-functional-page hr-employees-page">
      <div className="employee-section-heading functional-heading-action">
        <div className="employee-heading-icon"><UsersRound size={25} /></div>
        <div><div className="employee-section-kicker">HR WORKSPACE</div><h1>Employees</h1><p>Add and manage HR administrators and service providers, including roles, status, and access details.</p></div>
        {access.canCreateProvider && <button className="attendance-save-button heading-action-button" onClick={startCreate}><Plus size={15} /> Add employee</button>}
      </div>
      {access.isLow && <div className="employee-permission-note">Low permission: employee records are read-only.</div>}
      {!access.isHigh && access.canCreateProvider && <div className="employee-permission-note">Medium permission: you can create and edit Service Providers, but HR Administrator accounts are managed by High-permission HR.</div>}
      {error && <div className="employee-alert">{error}</div>}
      {success && <div className="employee-success-alert">{success}</div>}

      {showForm && <section className="employee-panel functional-panel">
        <div className="employee-panel-head"><div><div className="employee-section-kicker">{editingId ? 'EDIT RECORD' : 'NEW RECORD'}</div><h2>{editingId ? `Employee #${editingId}` : 'Create employee'}</h2></div><button className="icon-close-button" onClick={() => setShowForm(false)}><X size={18} /></button></div>
        <form className="crud-form-grid" onSubmit={submit}>
          <label><span>Name *</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
          <label><span>Email *</span><input className={emailError ? 'field-invalid' : ''} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />{emailError && <small className="field-error">{emailError}</small>}</label>
          {!editingId && <label><span>Initial password *</span><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={5} required />{passwordError && <small className="field-error">{passwordError}</small>}</label>}
          <label><span>Phone</span><input type="text" inputMode="numeric" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 11) })} maxLength={11} pattern="01[0-9]{9}" title="Phone number must contain exactly 11 digits and start with 01" />{phoneError && <small className="field-error">{phoneError}</small>}</label>
          <label><span>NID *</span><input type="text" inputMode="numeric" value={form.nid} onChange={(e) => setForm({ ...form, nid: e.target.value.replace(/\D/g, '').slice(0, 17) })} maxLength={17} pattern="(?:[0-9]{10}|[0-9]{13}|[0-9]{17})" title="NID must contain exactly 10, 13, or 17 digits" required />{nidError && <small className="field-error">{nidError}</small>}</label>
          <label><span>Gender *</span><select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} required><option value="" disabled>Select gender</option><option>Male</option><option>Female</option></select></label>
          <label><span>Status</span><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Active</option><option>Inactive</option></select></label>
          <label><span>Role *</span><select disabled={!!editingId} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="SERVICE_PROVIDER">Service Provider</option>{access.isHigh && <option value="HR_ADMIN">HR Administrator</option>}</select></label>
          {form.role === 'SERVICE_PROVIDER' ? <label><span>Specialization *</span><input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} required /></label> : <>
            <label><span>Department</span><input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="e.g. Human Resources" /></label>
            <label><span>Permission level</span><select value={form.permissionLevel} onChange={(e) => setForm({ ...form, permissionLevel: e.target.value })}><option>High</option><option>Medium</option><option>Low</option></select></label>
            <label><span>Referral authority</span><select value={form.referralAuthority} onChange={(e) => setForm({ ...form, referralAuthority: e.target.value })}><option>Authorized</option><option>Restricted</option></select></label>
          </>}
          <div className="crud-form-actions"><button className="attendance-secondary-button" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="attendance-save-button" disabled={saving}><Save size={15} /> {saving ? 'Saving…' : 'Save employee'}</button></div>
        </form>
      </section>}

      <section className="employee-panel functional-panel">
        <div className="functional-toolbar">
          <label className="assigned-search-box"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search employee, email, NID or role" /></label>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}><option value="ALL">All roles</option><option value="HR_ADMIN">HR Administrator</option><option value="SERVICE_PROVIDER">Service Provider</option></select>
          <button className="attendance-refresh-button" onClick={load}><RefreshCw size={15} /> Refresh</button>
        </div>
        <div className="functional-table-wrap"><table className="functional-table"><thead><tr><th>Employee</th><th>Role</th><th>Supervisor</th><th>Contact</th><th>NID</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {filtered.map((item) => <tr key={item.USER_ID}>
            <td><strong>{item.NAME}</strong><small>#{item.USER_ID}</small></td>
            <td><div className="role-table-cell">{item.ROLE === 'HR_ADMIN' ? <ShieldCheck size={15} /> : <Stethoscope size={15} />}<span><strong>{item.ROLE === 'HR_ADMIN' ? 'HR Administrator' : 'Service Provider'}</strong><small>{item.ROLE === 'HR_ADMIN' ? (item.DEPARTMENT || 'Administration') : (item.SPECIALIZATION || 'No specialization')}</small></span></div></td>
            <td>{item.ROLE === 'HR_ADMIN' ? <><strong>{item.SUPERVISOR_NAME || 'No supervisor'}</strong><small>{item.SUPERVISOR_ID ? `#${item.SUPERVISOR_ID}` : 'Top-level / not assigned'}</small></> : <span className="read-only-label">Not applicable</span>}</td>
            <td>{item.EMAIL}<small>{item.PHONE || 'No phone'}</small></td><td>{item.NID}</td><td><StatusBadge>{item.EMPLOYEE_STATUS}</StatusBadge></td>
            <td><div className="table-action-row">
              {canEdit(item) && <button className="table-edit-button" onClick={() => startEdit(item)}><Edit3 size={14} /> Edit</button>}
              {canStatus(item) && <button className="table-status-button" disabled={workingId === item.USER_ID} onClick={() => toggleStatus(item)}>{String(item.EMPLOYEE_STATUS || 'Active').toUpperCase() === 'ACTIVE' ? <UserX size={14}/> : <UserCheck size={14}/>} {String(item.EMPLOYEE_STATUS || 'Active').toUpperCase() === 'ACTIVE' ? 'Deactivate' : 'Reactivate'}</button>}
              {access.canDeleteEmployee && item.USER_ID !== session.employeeId && <button className="table-delete-button" disabled={workingId === item.USER_ID} onClick={() => permanentlyDelete(item)}><Trash2 size={14}/> Delete</button>}
              {!canEdit(item) && !canStatus(item) && !(access.canDeleteEmployee && item.USER_ID !== session.employeeId) && <span className="read-only-label">View only</span>}
            </div></td>
          </tr>)}
          {!filtered.length && <tr><td colSpan="7" className="employee-empty-cell">No employees match the current filters.</td></tr>}
        </tbody></table></div>
      </section>
    </div>
  )
}
