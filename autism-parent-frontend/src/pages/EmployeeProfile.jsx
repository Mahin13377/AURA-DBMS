import { useEffect, useState } from 'react'
import { Building2, KeyRound, Mail, Phone, Save, ShieldCheck, Stethoscope, UserCircle } from 'lucide-react'
import { getEmployeeProfile, updateEmployeeProfile } from '../utils/employeeApi'
import { getEmployeeSession, saveEmployeeSession } from '../utils/employeeSession'


const emailValidationError = (email) => {
  if (!email) return ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? '' : 'Please enter a valid email address.'
}

export default function EmployeeProfile() {
  const session = getEmployeeSession()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)
  const emailError = emailValidationError(form.email)
  const phoneError = form.phone && (form.phone.length !== 11 ? 'Phone number must contain exactly 11 digits.' : !form.phone.startsWith('01') ? 'Phone number must start with 01.' : '')
  const passwordError = form.password && form.password.length < 5 ? 'Password must be at least 5 characters.' : ''

  const load = async () => {
    setError('')
    try {
      const data = await getEmployeeProfile(session.employeeId)
      setProfile(data.profile)
      setForm({ name: data.profile.NAME || '', email: data.profile.EMAIL || '', phone: data.profile.PHONE || '', password: '' })
    } catch (err) { setError(err.message) }
  }

  useEffect(() => { load() }, [session.employeeId])

  const submit = async (e) => {
    e.preventDefault()
    setError(''); setSuccess('')
    if (emailError || phoneError || passwordError) { setError('Please fix the red errors below before saving.'); return }
    setSaving(true)
    try {
      const result = await updateEmployeeProfile(session.employeeId, form)
      setSuccess(result.message)
      saveEmployeeSession({ ...session, name: form.name, email: form.email, phone: form.phone })
      await load()
    } catch (err) { setError(err.message) }
    finally { setSaving(false) }
  }

  const isHr = profile?.ROLE === 'HR_ADMIN'

  return (
    <div className="employee-section-page employee-functional-page">
      <div className="employee-section-heading">
        <div className="employee-heading-icon"><UserCircle size={25} /></div>
        <div><div className="employee-section-kicker">ACCOUNT</div><h1>Employee Profile</h1><p>Update your name, email, phone number, password, and account contact details.</p></div>
      </div>
      {error && <div className="employee-alert">{error}</div>}
      {success && <div className="employee-success-alert">{success}</div>}

      <section className="profile-functional-layout">
        <form className="employee-panel functional-panel" onSubmit={submit}>
          <div className="employee-panel-head"><div><div className="employee-section-kicker">EDITABLE DETAILS</div><h2>Account information</h2></div><UserCircle size={21} /></div>
          <div className="functional-form-grid">
            <label className="functional-field"><span>Name</span><div><UserCircle size={15} /><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div></label>
            <label className="functional-field"><span>Email</span><div><Mail size={15} /><input className={emailError ? 'field-invalid' : ''} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>{emailError && <small className="field-error">{emailError}</small>}</label>
            <label className="functional-field"><span>Phone</span><div><Phone size={15} /><input type="text" inputMode="numeric" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 11) })} maxLength={11} pattern="01[0-9]{9}" title="Phone number must contain exactly 11 digits and start with 01" /></div>{phoneError && <small className="field-error">{phoneError}</small>}</label>
            <label className="functional-field"><span>New password</span><div><KeyRound size={15} /><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={5} placeholder="Leave blank to keep current password" /></div>{passwordError && <small className="field-error">{passwordError}</small>}</label>
          </div>
          <div className="functional-form-actions"><button className="attendance-save-button" disabled={saving}><Save size={15} /> {saving ? 'Saving…' : 'Save profile'}</button></div>
        </form>

        <aside className="employee-panel functional-panel profile-role-panel">
          <div className="employee-round-icon">{isHr ? <ShieldCheck size={21} /> : <Stethoscope size={21} />}</div>
          <h2>{isHr ? 'HR Administrator' : profile?.SPECIALIZATION || 'Service Provider'}</h2>
          <p>{profile?.ORGANISATION_NAME || session.organisation}</p>
          <div className="employee-org-details">
            <div><span>Employee ID</span><strong>{profile?.USER_ID || '—'}</strong></div>
            <div><span>NID</span><strong>{profile?.NID || '—'}</strong></div>
            <div><span>Gender</span><strong>{profile?.GENDER || '—'}</strong></div>
            <div><span>Status</span><strong>{profile?.EMPLOYEE_STATUS || '—'}</strong></div>
            {isHr ? <><div><span>Department</span><strong>{profile?.DEPARTMENT || '—'}</strong></div><div><span>Permission</span><strong>{profile?.PERMISSION_LEVEL || '—'}</strong></div><div><span>Referral Authority</span><strong>{profile?.REFERRAL_AUTHORITY || '—'}</strong></div></> : <div><span>Specialization</span><strong>{profile?.SPECIALIZATION || '—'}</strong></div>}
          </div>
          <div className="profile-db-note"><Building2 size={15} /> Role-specific fields are managed by HR.</div>
        </aside>
      </section>
    </div>
  )
}
