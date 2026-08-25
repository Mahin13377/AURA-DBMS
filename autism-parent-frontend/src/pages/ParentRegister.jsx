import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerParent } from '../utils/parentApi'
import { loginParent } from '../utils/storage'
import { BANGLADESH_DISTRICTS, getAreaSuggestions } from '../utils/bangladeshLocations'

const initialForm = {
  name: '',
  email: '',
  phone: '',
  emergencyContact: '',
  nid: '',
  gender: '',
  relationship: '',
  occupation: '',
  district: '',
  area: '',
  password: '',
  confirmPassword: '',
}


const emailValidationError = (email) => {
  if (!email) return ''
  const value = email.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Please enter a valid email address (e.g. name@example.com).'
  }
  const domain = value.split('@').pop().toLowerCase()
  const commonTypos = {
    'gmai.com': 'gmail.com',
    'gmial.com': 'gmail.com',
    'gamil.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'hotmai.com': 'hotmail.com',
    'outlok.com': 'outlook.com',
  }
  return commonTypos[domain] ? `Email domain looks incorrect. Did you mean @${commonTypos[domain]}?` : ''
}

const phoneValidationError = (phone) => {
  if (!phone) return ''
  if (phone.length !== 11) return 'Phone number must contain exactly 11 digits.'
  if (!phone.startsWith('01')) return 'Phone number must start with 01.'
  return ''
}

const nidValidationError = (nid) => {
  if (!nid) return ''
  return /^(\d{10}|\d{13}|\d{17})$/.test(nid) ? '' : 'NID must contain exactly 10, 13, or 17 digits.'
}

const passwordValidationError = (password) => {
  if (!password) return ''
  return password.length >= 5 ? '' : 'Password must be at least 5 characters.'
}

export default function ParentRegister() {
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))
  const updatePhone = (e) => setForm((prev) => ({ ...prev, phone: e.target.value.replace(/\D/g, '').slice(0, 11) }))
  const updateEmergencyContact = (e) => setForm((prev) => ({ ...prev, emergencyContact: e.target.value.replace(/\D/g, '').slice(0, 11) }))
  const updateNid = (e) => setForm((prev) => ({ ...prev, nid: e.target.value.replace(/\D/g, '').slice(0, 17) }))

  const emailError = emailValidationError(form.email)
  const phoneError = phoneValidationError(form.phone)
  const emergencyContactError = form.emergencyContact
    ? phoneValidationError(form.emergencyContact).replace('Phone number', 'Emergency contact')
    : ''
  const nidError = nidValidationError(form.nid)
  const passwordError = passwordValidationError(form.password)
  const confirmPasswordError = form.confirmPassword && form.password !== form.confirmPassword ? 'Passwords do not match.' : ''
  const areaSuggestions = getAreaSuggestions(form.district)

  const submit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.emergencyContact) {
      setError('Emergency contact number is required.')
      return
    }

    if (emailError || phoneError || emergencyContactError || nidError || passwordError || form.password !== form.confirmPassword) {
      setError('Please fix the red errors below before continuing.')
      return
    }

    try {
      setSaving(true)
      const { confirmPassword, ...payload } = form
      const data = await registerParent(payload)
      loginParent(data.parent)
      navigate('/register-child')
    } catch (err) {
      setError(err.message || 'Could not create the parent account.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="auth-page form-page">
      <div className="wide-form-card">
        <Link to="/parent" className="back-link dark"><ArrowLeft size={17} /> Back</Link>
        <div className="form-heading">
          <div className="eyebrow">STEP 1 OF 2</div>
          <h1>Create Parent Account</h1>
          <p>Your parent details and location are saved in the AURA Oracle database. After this form, register your child.</p>
        </div>

        {error && <div className="form-message error">{error}</div>}

        <form className="form-grid" onSubmit={submit}>
          <label className="span-2">Full Name<input value={form.name} onChange={update('name')} placeholder="Enter parent full name" required /></label>
          <label>Email
            <input className={emailError ? 'field-invalid' : ''} type="email" value={form.email} onChange={update('email')} placeholder="parent@example.com" required />
            {emailError && <span className="field-error">{emailError}</span>}
          </label>
          <label>Phone
            <input className={phoneError ? 'field-invalid' : ''} type="text" inputMode="numeric" value={form.phone} onChange={updatePhone} placeholder="01XXXXXXXXX" maxLength={11} pattern="01[0-9]{9}" title="Phone number must contain exactly 11 digits and start with 01" required />
            {phoneError && <span className="field-error">{phoneError}</span>}
          </label>
          <label>Emergency Contact
            <input className={emergencyContactError ? 'field-invalid' : ''} type="text" inputMode="numeric" value={form.emergencyContact} onChange={updateEmergencyContact} placeholder="01XXXXXXXXX" maxLength={11} pattern="01[0-9]{9}" title="Emergency contact must contain exactly 11 digits and start with 01" required />
            {emergencyContactError && <span className="field-error">{emergencyContactError}</span>}
            <span className="field-hint">Required emergency number. You can add more contacts later from Parent Profile.</span>
          </label>
          <label>NID Number
            <input className={nidError ? 'field-invalid' : ''} type="text" inputMode="numeric" autoComplete="off" value={form.nid} onChange={updateNid} placeholder="10, 13 or 17 digit NID" minLength={10} maxLength={17} pattern="(?:[0-9]{10}|[0-9]{13}|[0-9]{17})" title="NID must contain exactly 10, 13, or 17 digits" required />
            {nidError && <span className="field-error">{nidError}</span>}
            <span className="field-hint">Numbers only. Must be exactly 10, 13, or 17 digits and unique.</span>
          </label>
          <label>Gender
            <select value={form.gender} onChange={update('gender')} required>
              <option value="" disabled>Select gender</option>
              <option>Male</option><option>Female</option>
            </select>
          </label>
          <label>Relationship with Child
            <select value={form.relationship} onChange={update('relationship')} required>
              <option value="" disabled>Select relationship</option>
              <option>Mother</option><option>Father</option><option>Guardian</option><option>Other</option>
            </select>
          </label>
          <label className="span-2">Occupation<input value={form.occupation} onChange={update('occupation')} placeholder="e.g. Teacher, Businessperson" /></label>
          <label>District
            <input
              list="parent-register-districts"
              value={form.district}
              onChange={update('district')}
              placeholder="Type or select a district"
              autoComplete="off"
              required
            />
            <datalist id="parent-register-districts">
              {BANGLADESH_DISTRICTS.map((district) => <option key={district} value={district} />)}
            </datalist>
          </label>
          <label>Area
            <input
              list="parent-register-areas"
              value={form.area}
              onChange={update('area')}
              placeholder="e.g. Mirpur-10"
              autoComplete="off"
              required
            />
            <datalist id="parent-register-areas">
              {areaSuggestions.map((area) => <option key={area} value={area} />)}
            </datalist>
          </label>
          <label>Password
            <input className={passwordError ? 'field-invalid' : ''} type="password" value={form.password} onChange={update('password')} placeholder="Create password" minLength={5} required />
            {passwordError && <span className="field-error">{passwordError}</span>}
          </label>
          <label>Confirm Password
            <input className={confirmPasswordError ? 'field-invalid' : ''} type="password" value={form.confirmPassword} onChange={update('confirmPassword')} placeholder="Repeat password" minLength={5} required />
            {confirmPasswordError && <span className="field-error">{confirmPasswordError}</span>}
          </label>
          <div className="span-2 form-actions">
            <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Creating Account...' : 'Create Account & Continue'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
