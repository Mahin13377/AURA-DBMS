import { Edit3, KeyRound, PhoneCall, Plus, Save, Trash2, UserRound, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PageHeader } from '../components/UI'
import { useParentPortal } from '../contexts/ParentPortalContext'
import {
  addEmergencyContact,
  changeParentPassword,
  deleteEmergencyContact,
  updateEmergencyContact,
  updateParentProfile,
} from '../utils/parentApi'
import { initials, saveParentSession } from '../utils/storage'
import { BANGLADESH_DISTRICTS, getAreaSuggestions } from '../utils/bangladeshLocations'


function emailValidation(value) {
  if (!value) return ''
  const email = value.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Please enter a valid email address (e.g. name@example.com).'
  }
  const domain = email.split('@').pop().toLowerCase()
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

function phoneValidation(value, label = 'Phone number') {
  if (!value) return ''
  if (value.length !== 11) return `${label} must contain exactly 11 digits.`
  if (!value.startsWith('01')) return `${label} must start with 01.`
  return ''
}

export default function Profile() {
  const { parent, primaryChild: child, emergencyContacts = [], parentId, loading, error, refresh } = useParentPortal()
  const [form, setForm] = useState({ name: '', email: '', phone: '', nid: '', gender: '', relationship: '', occupation: '', district: '', area: '' })
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [contactInput, setContactInput] = useState('')
  const [editingContact, setEditingContact] = useState('')
  const [contactWorking, setContactWorking] = useState(false)

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordWorking, setPasswordWorking] = useState(false)

  useEffect(() => {
    if (!parent) return
    setForm({
      name: parent.name || '',
      email: parent.email || '',
      phone: parent.phone || '',
      nid: parent.nid || '',
      gender: parent.gender || '',
      relationship: parent.relationship || '',
      occupation: parent.occupation || '',
      district: parent.district || '',
      area: parent.area || '',
    })
  }, [parent])

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))
  const areaSuggestions = getAreaSuggestions(form.district)
  const updatePhone = (e) => setForm((prev) => ({ ...prev, phone: e.target.value.replace(/\D/g, '').slice(0, 11) }))
  const emailError = emailValidation(form.email)
  const phoneError = phoneValidation(form.phone)
  const emergencyError = phoneValidation(contactInput, 'Emergency contact')
  const passwordError = password && password.length < 5 ? 'Password must be at least 5 characters.' : ''
  const confirmError = confirmPassword && password !== confirmPassword ? 'Passwords do not match.' : ''

  const submit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      setMessage('')
      setFormError('')
      if (emailError || phoneError) {
        setFormError(emailError || phoneError)
        return
      }
      const result = await updateParentProfile(parentId, {
        name: form.name,
        email: form.email,
        phone: form.phone,
        gender: form.gender,
        relationship: form.relationship,
        occupation: form.occupation,
        district: form.district,
        area: form.area,
      })
      saveParentSession({ ...parent, ...result.parent, nid: parent.nid })
      await refresh()
      setMessage('Profile saved successfully in Oracle.')
    } catch (err) {
      setFormError(err.message || 'Could not save the profile.')
    } finally {
      setSaving(false)
    }
  }

  const resetContactForm = () => {
    setContactInput('')
    setEditingContact('')
  }

  const saveContact = async (e) => {
    e.preventDefault()
    setMessage('')
    setFormError('')
    if (!contactInput) {
      setFormError('Emergency contact is required.')
      return
    }
    if (emergencyError) {
      setFormError(emergencyError)
      return
    }

    try {
      setContactWorking(true)
      const result = editingContact
        ? await updateEmergencyContact(parentId, editingContact, contactInput)
        : await addEmergencyContact(parentId, contactInput)
      resetContactForm()
      await refresh()
      setMessage(result.message)
    } catch (err) {
      setFormError(err.message || 'Could not save the emergency contact.')
    } finally {
      setContactWorking(false)
    }
  }

  const removeContact = async (contact) => {
    if (!window.confirm(`Remove emergency contact ${contact}?`)) return
    setMessage('')
    setFormError('')
    try {
      setContactWorking(true)
      const result = await deleteEmergencyContact(parentId, contact)
      if (editingContact === contact) resetContactForm()
      await refresh()
      setMessage(result.message)
    } catch (err) {
      setFormError(err.message || 'Could not remove the emergency contact.')
    } finally {
      setContactWorking(false)
    }
  }

  const submitPassword = async (e) => {
    e.preventDefault()
    setMessage('')
    setFormError('')
    if (!password) {
      setFormError('Enter a new password.')
      return
    }
    if (passwordError || confirmError || !confirmPassword) {
      setFormError(passwordError || confirmError || 'Please confirm the new password.')
      return
    }

    try {
      setPasswordWorking(true)
      const result = await changeParentPassword(parentId, password)
      setPassword('')
      setConfirmPassword('')
      setMessage(result.message)
    } catch (err) {
      setFormError(err.message || 'Could not change the password.')
    } finally {
      setPasswordWorking(false)
    }
  }

  if (loading) return <section className="panel empty-state"><h3>Loading profile...</h3></section>
  if (error) return <section className="panel empty-state"><h3>Could not load profile</h3><p>{error}</p></section>

  return (
    <>
      <PageHeader eyebrow="ACCOUNT" title="Parent Profile" description="Update parent contact, personal, location, emergency contact, and account information stored in Oracle." icon={<UserRound size={24} />} />
      <section className="panel profile-panel">
        <div className="profile-hero">
          <div className="avatar xl">{initials(form.name)}</div>
          <div><h2>{form.name || 'Parent'}</h2><p>{form.relationship || 'Parent / Guardian'} account · {[form.area, form.district].filter(Boolean).join(', ') || 'Location not set'}</p></div>
        </div>

        {message && <div className="form-message success">{message}</div>}
        {formError && <div className="form-message error">{formError}</div>}

        <form className="form-grid profile-form" onSubmit={submit}>
          <label>Full Name<input value={form.name} onChange={update('name')} required /></label>
          <label>Email<input className={emailError ? 'field-invalid' : ''} type="email" value={form.email} onChange={update('email')} required />{emailError && <span className="field-error">{emailError}</span>}</label>
          <label>Phone<input className={phoneError ? 'field-invalid' : ''} type="text" inputMode="numeric" value={form.phone} onChange={updatePhone} maxLength={11} pattern="01[0-9]{9}" title="Phone number must contain exactly 11 digits and start with 01" required />{phoneError && <span className="field-error">{phoneError}</span>}</label>
          <label>NID Number
            <input className="readonly-input" value={form.nid} readOnly />
            <span className="field-hint">NID remains read-only because it is the parent's unique identifier.</span>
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
          <label>Occupation<input value={form.occupation} onChange={update('occupation')} placeholder="e.g. Teacher" /></label>
          <label>District
            <input
              list="parent-profile-districts"
              value={form.district}
              onChange={update('district')}
              placeholder="Type or select a district"
              autoComplete="off"
              required
            />
            <datalist id="parent-profile-districts">
              {BANGLADESH_DISTRICTS.map((district) => <option key={district} value={district} />)}
            </datalist>
          </label>
          <label>Area
            <input
              list="parent-profile-areas"
              value={form.area}
              onChange={update('area')}
              placeholder="e.g. Mirpur-10"
              autoComplete="off"
              required
            />
            <datalist id="parent-profile-areas">
              {areaSuggestions.map((area) => <option key={area} value={area} />)}
            </datalist>
          </label>
          <label>Registered Child<input value={child?.name || 'No child registered'} readOnly /></label>
          <div className="span-2 form-actions left"><button className="btn btn-primary" type="submit" disabled={saving}><Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}</button></div>
        </form>
      </section>

      <section className="panel profile-panel top-gap">
        <div className="panel-head"><div><h2>Emergency Contacts</h2><p>Contact numbers stored in PARENT_EMERGENCY_CONTACT.</p></div><PhoneCall size={19} /></div>
        <div className="emergency-contact-list">
          {emergencyContacts.map((contact) => (
            <div className="emergency-contact-row" key={contact}>
              <span><PhoneCall size={15} /> <strong>{contact}</strong></span>
              <div>
                <button className="table-action" type="button" disabled={contactWorking} onClick={() => { setEditingContact(contact); setContactInput(contact); setMessage(''); setFormError('') }}><Edit3 size={14} /> Edit</button>
                <button className="table-action danger-action" type="button" disabled={contactWorking} onClick={() => removeContact(contact)}><Trash2 size={14} /> Delete</button>
              </div>
            </div>
          ))}
          {!emergencyContacts.length && <div className="empty-state compact"><h3>No emergency contacts</h3><p>Add at least one emergency number for quick reference.</p></div>}
        </div>
        <form className="inline-feature-form" onSubmit={saveContact}>
          <label><span>{editingContact ? 'Edit emergency contact' : 'Add emergency contact'}</span><input type="text" inputMode="numeric" value={contactInput} onChange={(e) => setContactInput(e.target.value.replace(/\D/g, '').slice(0, 11))} maxLength={11} placeholder="01XXXXXXXXX" required />{emergencyError && <small className="field-error">{emergencyError}</small>}</label>
          <button className="btn btn-primary" type="submit" disabled={contactWorking || Boolean(emergencyError)}>{editingContact ? <Save size={15} /> : <Plus size={15} />} {contactWorking ? 'Saving...' : editingContact ? 'Update Contact' : 'Add Contact'}</button>
          {editingContact && <button className="btn btn-outline" type="button" onClick={resetContactForm}><X size={15} /> Cancel</button>}
        </form>
      </section>

      <section className="panel profile-panel top-gap">
        <div className="panel-head"><div><h2>Change Password</h2><p>Set a new password for this parent account.</p></div><KeyRound size={19} /></div>
        <form className="form-grid profile-security-form" onSubmit={submitPassword}>
          <label>New Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={5} required />{passwordError && <span className="field-error">{passwordError}</span>}</label>
          <label>Confirm Password<input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} minLength={5} required />{confirmError && <span className="field-error">{confirmError}</span>}</label>
          <div className="span-2 form-actions left"><button className="btn btn-primary" type="submit" disabled={passwordWorking || Boolean(passwordError) || Boolean(confirmError)}><KeyRound size={16} /> {passwordWorking ? 'Changing...' : 'Change Password'}</button></div>
        </form>
      </section>
    </>
  )
}