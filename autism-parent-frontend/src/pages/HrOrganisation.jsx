import { useEffect, useState } from 'react'
import { Building2, Edit3, Mail, MapPin, Network, Phone, Plus, Save, Trash2, UsersRound, X } from 'lucide-react'
import {
  createOrganisationFacility,
  deleteOrganisationFacility,
  getHrOrganisation,
  updateHrOrganisation,
  updateOrganisationFacility,
} from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { getHrAccess } from '../utils/hrPermissions'

function locationText(area, district) {
  const cleanArea = String(area || '').trim()
  const cleanDistrict = String(district || '').trim()
  if (!cleanArea) return cleanDistrict || 'Location not provided'
  if (cleanDistrict && cleanArea.toLowerCase().includes(cleanDistrict.toLowerCase())) return cleanArea
  return [cleanArea, cleanDistrict].filter(Boolean).join(', ')
}

const blankFacility = { name: '', description: '' }


const emailValidationError = (email) => {
  if (!email) return ''
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? '' : 'Please enter a valid email address.'
}

export default function HrOrganisation() {
  const session = getEmployeeSession()
  const access = getHrAccess(session)
  const [org, setOrg] = useState(null)
  const [facilities, setFacilities] = useState([])
  const [form, setForm] = useState({ name: '', officialEmail: '', contact: '', operatingHour: '', district: '', area: '' })
  const [facilityForm, setFacilityForm] = useState(blankFacility)
  const [editingFacilityId, setEditingFacilityId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)
  const [facilitySaving, setFacilitySaving] = useState(false)

  const load = async () => {
    setError('')
    try {
      const data = await getHrOrganisation(session.employeeId)
      const o = data.organisation
      setOrg(o)
      setFacilities(data.facilities || [])
      setForm({
        name: o?.NAME || '',
        officialEmail: o?.OFFICIAL_EMAIL || '',
        contact: o?.CONTACT || '',
        operatingHour: o?.OPERATING_HOUR || '',
        district: o?.DISTRICT || '',
        area: o?.AREA || '',
      })
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => { load() }, [session.employeeId])

  const emailError = emailValidationError(form.officialEmail)
  const contactError = form.contact && (form.contact.length !== 11 ? 'Contact number must contain exactly 11 digits.' : !form.contact.startsWith('01') ? 'Contact number must start with 01.' : '')

  const submit = async (e) => {
    e.preventDefault()
    if (!access.canManageOrganisation) return
    setError('')
    setSuccess('')
    if (emailError || contactError) { setError('Please fix the red errors below before saving.'); return }
    setSaving(true)
    try {
      const r = await updateHrOrganisation(session.employeeId, form)
      setSuccess(r.message)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const resetFacility = () => {
    setFacilityForm(blankFacility)
    setEditingFacilityId(null)
  }

  const startFacilityEdit = (facility) => {
    setEditingFacilityId(Number(facility.FACILITY_ID))
    setFacilityForm({ name: facility.NAME || '', description: facility.DESCRIPTION || '' })
    setError('')
    setSuccess('')
  }

  const saveFacility = async (e) => {
    e.preventDefault()
    if (!access.canManageOrganisation) return
    setFacilitySaving(true)
    setError('')
    setSuccess('')
    try {
      const result = editingFacilityId
        ? await updateOrganisationFacility(session.employeeId, editingFacilityId, facilityForm)
        : await createOrganisationFacility(session.employeeId, facilityForm)
      setSuccess(result.message)
      resetFacility()
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setFacilitySaving(false)
    }
  }

  const removeFacility = async (facility) => {
    if (!access.canManageOrganisation) return
    if (!window.confirm(`Remove facility "${facility.NAME}" from this organisation?`)) return
    setError('')
    setSuccess('')
    try {
      setFacilitySaving(true)
      const result = await deleteOrganisationFacility(session.employeeId, facility.FACILITY_ID)
      setSuccess(result.message)
      if (editingFacilityId === Number(facility.FACILITY_ID)) resetFacility()
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setFacilitySaving(false)
    }
  }

  return <div className="employee-section-page employee-functional-page">
    <div className="employee-section-heading"><div className="employee-heading-icon"><Network size={25} /></div><div><div className="employee-section-kicker">HR WORKSPACE</div><h1>Organisation</h1><p>View and update organisation contact, location, operating hours, service information, and facilities.</p></div></div>
    {!access.canManageOrganisation && <div className="employee-permission-note">Only High-permission HR can edit organisation details and facilities. This page is read-only for your account.</div>}
    {error && <div className="employee-alert">{error}</div>}
    {success && <div className="employee-success-alert">{success}</div>}
    <section className="organisation-functional-layout">
      <form className="employee-panel functional-panel" onSubmit={submit}>
        <div className="employee-panel-head"><div><div className="employee-section-kicker">ORGANISATION PROFILE</div><h2>Operational details</h2></div><Building2 size={21} /></div>
        <fieldset disabled={!access.canManageOrganisation} className="permission-fieldset">
          <div className="crud-form-grid">
            <label><span>Name *</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label><span>Official email</span><input className={emailError ? 'field-invalid' : ''} type="email" value={form.officialEmail} onChange={(e) => setForm({ ...form, officialEmail: e.target.value })} />{emailError && <small className="field-error">{emailError}</small>}</label>
            <label><span>Contact</span><input className={contactError ? 'field-invalid' : ''} type="text" inputMode="numeric" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value.replace(/\D/g, '').slice(0, 11) })} maxLength={11} placeholder="01XXXXXXXXX" />{contactError && <small className="field-error">{contactError}</small>}</label>
            <label><span>Operating hours</span><input value={form.operatingHour} onChange={(e) => setForm({ ...form, operatingHour: e.target.value })} /></label>
            <label><span>District *</span><input required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></label>
            <label><span>Area</span><input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="e.g. Mirpur-10" /></label>
            {access.canManageOrganisation && <div className="crud-form-actions"><button className="attendance-save-button" disabled={saving}><Save size={15} /> {saving ? 'Saving…' : 'Save organisation'}</button></div>}
          </div>
        </fieldset>
      </form>
      <aside className="employee-panel functional-panel organisation-stats-panel">
        <div className="employee-org-mark">A</div><h2>{org?.NAME || session.organisation}</h2>
        <p><MapPin size={14} /> {locationText(org?.AREA, org?.DISTRICT)}</p>
        <div className="organisation-stat-list"><div><UsersRound size={17} /><span>Employees</span><strong>{org?.EMPLOYEE_COUNT ?? '—'}</strong></div><div><Building2 size={17} /><span>Services</span><strong>{org?.SERVICE_COUNT ?? '—'}</strong></div><div><Network size={17} /><span>Facilities</span><strong>{facilities.length}</strong></div></div>
        <div className="employee-org-details"><div><span>Organisation ID</span><strong>{org?.ORG_ID || '—'}</strong></div><div><span>Location</span><strong>{locationText(org?.AREA, org?.DISTRICT)}</strong></div><div><span>Email</span><strong><Mail size={12} /> {org?.OFFICIAL_EMAIL || '—'}</strong></div><div><span>Contact</span><strong><Phone size={12} /> {org?.CONTACT || '—'}</strong></div></div>
      </aside>
    </section>

    <section className="employee-panel functional-panel organisation-facilities-panel">
      <div className="employee-panel-head"><div><div className="employee-section-kicker">ORGANISATION_FACILITY</div><h2>Facilities</h2><p>Manage the rooms and resources available at this organisation.</p></div><Network size={21} /></div>
      <div className="facility-grid">
        {facilities.map((facility) => <article className="facility-card" key={facility.FACILITY_ID}>
          <div><strong>{facility.NAME}</strong><small>Facility #{facility.FACILITY_ID}</small></div>
          <p>{facility.DESCRIPTION || 'No description provided.'}</p>
          {access.canManageOrganisation && <div className="facility-actions">
            <button className="table-edit-button" type="button" onClick={() => startFacilityEdit(facility)}><Edit3 size={14} /> Edit</button>
            <button className="table-delete-button" type="button" disabled={facilitySaving} onClick={() => removeFacility(facility)}><Trash2 size={14} /> Delete</button>
          </div>}
        </article>)}
        {!facilities.length && <div className="employee-empty-state compact">No organisation facilities recorded.</div>}
      </div>

      {access.canManageOrganisation && <form className="facility-form" onSubmit={saveFacility}>
        <div className="facility-form-heading"><strong>{editingFacilityId ? `Edit facility #${editingFacilityId}` : 'Add facility'}</strong>{editingFacilityId && <button className="icon-close-button" type="button" onClick={resetFacility}><X size={16} /></button>}</div>
        <label><span>Facility name *</span><input required value={facilityForm.name} onChange={(e) => setFacilityForm({ ...facilityForm, name: e.target.value })} placeholder="e.g. Sensory Room" /></label>
        <label className="facility-description"><span>Description</span><textarea rows="3" value={facilityForm.description} onChange={(e) => setFacilityForm({ ...facilityForm, description: e.target.value })} placeholder="What is this facility used for?" /></label>
        <div className="facility-form-actions"><button className="attendance-save-button" disabled={facilitySaving}>{editingFacilityId ? <Save size={15} /> : <Plus size={15} />} {facilitySaving ? 'Saving…' : editingFacilityId ? 'Update facility' : 'Add facility'}</button>{editingFacilityId && <button className="attendance-secondary-button" type="button" onClick={resetFacility}>Cancel</button>}</div>
      </form>}
    </section>
  </div>
}
