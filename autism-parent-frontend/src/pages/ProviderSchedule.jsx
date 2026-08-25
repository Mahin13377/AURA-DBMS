import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Clock3, Database, RefreshCw, Search, Stethoscope } from 'lucide-react'
import { getProviderSchedule } from '../utils/employeeApi'
import { getEmployeeSession } from '../utils/employeeSession'
import { StatusBadge } from '../components/UI'

export default function ProviderSchedule() {
  const session = getEmployeeSession()
  const [data, setData] = useState({ schedule: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      setData(await getProviderSchedule(session.employeeId))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [session.employeeId])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (data.schedule || []).filter((item) => {
      const matchesStatus = status === 'ALL' || String(item.STATUS || '').toUpperCase() === status
      const haystack = `${item.AVAILABLE_DAY} ${item.SERVICE_NAME} ${item.START_TIME} ${item.END_TIME}`.toLowerCase()
      return matchesStatus && (!q || haystack.includes(q))
    })
  }, [data.schedule, query, status])

  return (
    <div className="employee-section-page employee-functional-page">
      <div className="employee-section-heading">
        <div className="employee-heading-icon"><CalendarDays size={25} /></div>
        <div>
          <div className="employee-section-kicker">STAFF WORKSPACE</div>
          <h1>My Schedule</h1>
          <p>Your weekly service slots directly from the Oracle SCHEDULE table.</p>
        </div>
      </div>

      {error && <div className="employee-alert">{error}</div>}

      <section className="employee-panel functional-panel">
        <div className="employee-panel-head">
          <div>
            <div className="employee-section-kicker">WEEKLY SCHEDULE</div>
            <h2>{data.provider?.NAME || session.name}</h2>
            <p>{data.provider?.SPECIALIZATION || session.specialization} · {data.provider?.ORGANISATION_NAME || session.organisation}</p>
          </div>
          <button className="attendance-refresh-button" onClick={load} disabled={loading}><RefreshCw size={15} /> Refresh</button>
        </div>

        <div className="functional-toolbar">
          <label className="assigned-search-box"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search service, day or time" /></label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <div className="functional-source-chip"><Database size={15} /> SCHEDULE</div>
        </div>

        <div className="schedule-functional-grid">
          {rows.map((item) => (
            <article className="schedule-functional-card" key={item.SCH_ID}>
              <div className="schedule-functional-day"><CalendarDays size={18} /><strong>{item.AVAILABLE_DAY}</strong></div>
              <div className="schedule-functional-service">
                <span>Service</span><strong>{item.SERVICE_NAME}</strong>
                <small>Schedule #{item.SCH_ID} · Service #{item.ORG_SER_ID}</small>
              </div>
              <div className="schedule-functional-time"><Clock3 size={17} /><strong>{item.START_TIME} – {item.END_TIME}</strong></div>
              <StatusBadge>{item.STATUS}</StatusBadge>
            </article>
          ))}
          {!loading && !rows.length && <div className="employee-empty-state">No schedule rows match your filters.</div>}
          {loading && <div className="employee-empty-state">Loading schedule…</div>}
        </div>
      </section>
    </div>
  )
}
