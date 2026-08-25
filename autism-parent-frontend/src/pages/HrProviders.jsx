import { useEffect, useMemo, useState } from 'react'
import { Edit3, Plus, RefreshCw, Save, Search, Stethoscope, X } from 'lucide-react'
import { getHrProviders, updateHrEmployee } from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { getHrAccess } from '../utils/hrPermissions'
import { StatusBadge } from '../components/UI'
import { useNavigate } from 'react-router-dom'

export default function HrProviders() {
  const navigate = useNavigate()
  const session = getEmployeeSession()
  const access = getHrAccess(session)
  const [providers,setProviders]=useState([]),[query,setQuery]=useState(''),[form,setForm]=useState(null),[editingId,setEditingId]=useState(null),[error,setError]=useState(''),[success,setSuccess]=useState(''),[saving,setSaving]=useState(false)
  const load=async()=>{setError('');try{setProviders((await getHrProviders(session.employeeId)).providers||[])}catch(err){setError(err.message)}}
  useEffect(()=>{load()},[session.employeeId])
  const filtered=useMemo(()=>providers.filter(p=>!query.trim()||`${p.NAME} ${p.EMAIL} ${p.SPECIALIZATION}`.toLowerCase().includes(query.trim().toLowerCase())),[providers,query])
  const edit=(p)=>{if(!access.canEditProvider)return;setEditingId(p.PROVIDER_ID);setForm({name:p.NAME||'',email:p.EMAIL||'',password:'',phone:p.PHONE||'',gender:p.GENDER||'',status:p.STATUS||'Active',nid:p.NID||'',role:'SERVICE_PROVIDER',specialization:p.SPECIALIZATION||''})}
  const submit=async(e)=>{e.preventDefault();setSaving(true);setError('');setSuccess('');try{const r=await updateHrEmployee(session.employeeId,editingId,form);setSuccess(r.message);setEditingId(null);setForm(null);await load()}catch(err){setError(err.message)}finally{setSaving(false)}}
  return <div className="employee-section-page employee-functional-page">
    <div className="employee-section-heading functional-heading-action"><div className="employee-heading-icon"><Stethoscope size={25}/></div><div><div className="employee-section-kicker">HR WORKSPACE</div><h1>Service Providers</h1><p>Review provider specializations, workloads, assignments, schedules, and status.</p></div><button type="button" className="attendance-save-button heading-action-button" onClick={()=>navigate('/employee/hr/employees')}><Plus size={15}/> Create in Employees</button></div>
    {access.isLow&&<div className="employee-permission-note">Low permission: provider records are read-only.</div>}
    {error&&<div className="employee-alert">{error}</div>}{success&&<div className="employee-success-alert">{success}</div>}
    {form&&<section className="employee-panel functional-panel"><div className="employee-panel-head"><div><div className="employee-section-kicker">PROVIDER DETAILS</div><h2>{form.name}</h2><p>{form.email} · Employee #{editingId}</p></div><button className="icon-close-button" onClick={()=>{setForm(null);setEditingId(null)}}><X size={18}/></button></div><form className="crud-form-grid provider-focused-edit" onSubmit={submit}>
      <label><span>Specialization *</span><input required value={form.specialization} onChange={e=>setForm({...form,specialization:e.target.value})}/></label><label><span>Provider status</span><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>Inactive</option></select></label><div className="crud-full provider-edit-note">Edit the provider's specialization and current provider status here.</div><div className="crud-form-actions"><button type="button" className="attendance-secondary-button" onClick={()=>{setForm(null);setEditingId(null)}}>Cancel</button><button className="attendance-save-button" disabled={saving}><Save size={15}/> {saving?'Saving…':'Save provider details'}</button></div>
    </form></section>}
    <section className="employee-panel functional-panel"><div className="functional-toolbar"><label className="assigned-search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search provider or specialization"/></label><div/><button className="attendance-refresh-button" onClick={load}><RefreshCw size={15}/> Refresh</button></div><div className="provider-management-grid">{filtered.map(p=><article className="provider-management-card" key={p.PROVIDER_ID}><div className="provider-management-head"><div className="assigned-functional-avatar">{p.NAME?.[0]||'P'}</div><StatusBadge>{p.STATUS}</StatusBadge></div><h3>{p.NAME}</h3><p>{p.SPECIALIZATION}</p><div className="provider-workload"><span><strong>{p.ASSIGNMENT_COUNT}</strong> assignments</span><span><strong>{p.SCHEDULE_COUNT}</strong> schedules</span></div><small>{p.EMAIL}</small>{access.canEditProvider?<button className="table-edit-button" onClick={()=>edit(p)}><Edit3 size={14}/> Edit provider</button>:<span className="read-only-label">View only</span>}</article>)}{!filtered.length&&<div className="employee-empty-state">No providers found.</div>}</div></section>
  </div>
}
