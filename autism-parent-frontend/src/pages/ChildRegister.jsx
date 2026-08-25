import { ArrowLeft, Baby } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createChild, getParentPortal, updateChild } from '../utils/parentApi'
import { getParent } from '../utils/storage'

const blankForm = {
  name: '',
  dateOfBirth: '',
  gender: '',
  bloodGroup: '',
  diagnosisStatus: 'Awaiting Assessment',
  diagnosisType: '',
  severityLevel: '',
  communicationType: '',
  medicalHistory: '',
  specialNeed: '',
}


const isoToDisplayDate = (value) => {
  if (!value) return ''
  const text = String(value).slice(0, 10)
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value
}

const formatDateInput = (value) => {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

const dateOfBirthValidationError = (value) => {
  if (!value) return ''
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return 'Date of birth must be in DD/MM/YYYY format.'
  const [day, month, year] = value.split('/').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  const isRealDate = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  if (!isRealDate) return 'Please enter a valid date of birth.'
  const today = new Date()
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  if (date.getTime() > todayUtc) return 'Date of birth cannot be in the future.'
  return ''
}

const displayDateToIso = (value) => {
  const [day, month, year] = value.split('/')
  return `${year}-${month}-${day}`
}

export default function ChildRegister() {
  const navigate = useNavigate()
  const parent = getParent()
  const [existing, setExisting] = useState(null)
  const [form, setForm] = useState(blankForm)
  const [loading, setLoading] = useState(Boolean(parent?.userId))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!parent?.userId) {
      setLoading(false)
      return
    }
    let active = true
    getParentPortal(parent.userId)
      .then((data) => {
        if (!active) return
        const child = data.primaryChild || null
        setExisting(child)
        if (child) {
          setForm({
            name: child.name || '',
            dateOfBirth: isoToDisplayDate(child.dateOfBirth),
            gender: child.gender || '',
            bloodGroup: child.bloodGroup || '',
            diagnosisStatus: child.diagnosisStatus || 'Awaiting Assessment',
            diagnosisType: child.diagnosisType || '',
            severityLevel: child.severityLevel || '',
            communicationType: child.communicationType || '',
            medicalHistory: child.medicalHistory || '',
            specialNeed: child.specialNeed || '',
          })
        }
      })
      .catch((err) => active && setError(err.message || 'Could not load child profile.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [parent?.userId])

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))
  const updateDateOfBirth = (e) => setForm((prev) => ({ ...prev, dateOfBirth: formatDateInput(e.target.value) }))
  const dateOfBirthError = dateOfBirthValidationError(form.dateOfBirth)

  const submit = async (e) => {
    e.preventDefault()
    if (!parent?.userId) return
    try {
      setSaving(true)
      setError('')
      if (dateOfBirthError) {
        setError('Please fix the red date of birth error before continuing.')
        return
      }
      const payload = { ...form, dateOfBirth: displayDateToIso(form.dateOfBirth) }
      if (existing?.childId) {
        await updateChild(parent.userId, existing.childId, payload)
        navigate('/my-child')
      } else {
        await createChild(parent.userId, payload)
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err.message || 'Could not save the child profile.')
    } finally {
      setSaving(false)
    }
  }

  if (!parent) {
    return (
      <div className="auth-page">
        <div className="wide-form-card compact-message-card">
          <h1>Create or sign in to a parent account first</h1>
          <p className="muted">Child registration belongs to a parent account.</p>
          <Link to="/parent" className="btn btn-primary">Go to Parent Portal</Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return <div className="auth-page"><div className="wide-form-card compact-message-card"><h2>Loading child profile...</h2></div></div>
  }

  return (
    <div className="auth-page form-page">
      <div className="wide-form-card">
        <Link to={existing ? '/my-child' : '/register'} className="back-link dark"><ArrowLeft size={17} /> Back</Link>
        <div className="form-heading child-heading">
          <div className="title-icon"><Baby /></div>
          <div>
            <div className="eyebrow">{existing ? 'CHILD PROFILE' : 'STEP 2 OF 2'}</div>
            <h1>{existing ? 'Update Child Profile' : 'Register Child'}</h1>
            <p>{existing ? 'Changes are saved directly to the Oracle CHILD_PROFILE table.' : 'Add your child information to complete parent registration.'}</p>
          </div>
        </div>

        {error && <div className="form-message error">{error}</div>}

        <form className="form-grid" onSubmit={submit}>
          <label className="span-2">Child Name<input value={form.name} onChange={update('name')} placeholder="Enter child full name" required /></label>
          <label>Date of Birth
            <input className={dateOfBirthError ? 'field-invalid' : ''} type="text" inputMode="numeric" value={form.dateOfBirth} onChange={updateDateOfBirth} placeholder="DD/MM/YYYY" maxLength={10} required />
            {dateOfBirthError && <span className="field-error">{dateOfBirthError}</span>}
          </label>
          <label>Gender
            <select value={form.gender} onChange={update('gender')} required>
              <option value="" disabled>Select</option><option>Male</option><option>Female</option>
            </select>
          </label>
          <label>Blood Group
            <select value={form.bloodGroup} onChange={update('bloodGroup')}>
              <option value="">Select</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option>
            </select>
          </label>
          <label>Diagnosis Status
            <select value={form.diagnosisStatus} onChange={update('diagnosisStatus')}>
              <option>Awaiting Assessment</option>
              <option>Diagnosed</option>
              <option>Not Diagnosed</option>
            </select>
          </label>
          <div className="span-2 medical-note">
            Medical diagnosis, severity level and communication level will be completed by an authorized professional after assessment.
          </div>
          <label className="span-2">Medical History<textarea rows="3" value={form.medicalHistory} onChange={update('medicalHistory')} placeholder="Relevant medical information" /></label>
          <label className="span-2">Special Need<textarea rows="3" value={form.specialNeed} onChange={update('specialNeed')} placeholder="Sensory, communication, mobility or behavioral support needs" /></label>
          <div className="span-2 form-actions">
            <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : existing ? 'Save Child Profile' : 'Register Child & Go to Home'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
