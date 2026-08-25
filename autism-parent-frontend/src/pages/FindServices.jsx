import { Building2, Check, Clock3, Mail, MapPin, Phone, Search, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '../components/UI'
import { useParentPortal } from '../contexts/ParentPortalContext'
import { getServices, requestEnrollment } from '../utils/parentApi'

function formatLocation(area, district) {
  const cleanArea = String(area || '').trim()
  const cleanDistrict = String(district || '').trim()
  if (!cleanArea) return cleanDistrict || 'Location not provided'
  if (cleanDistrict && cleanArea.toLowerCase().includes(cleanDistrict.toLowerCase())) return cleanArea
  return [cleanArea, cleanDistrict].filter(Boolean).join(', ')
}

export default function FindServices() {
  const { parent, parentId, primaryChild, children, enrollments, refresh } = useParentPortal()
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [workingId, setWorkingId] = useState(null)
  const [selectedChildId, setSelectedChildId] = useState(() => primaryChild?.childId || '')
  const [query, setQuery] = useState('')
  const [district, setDistrict] = useState('All')
  const [area, setArea] = useState('All')
  const [type, setType] = useState('All')
  const [sortBy, setSortBy] = useState('nearest')

  useEffect(() => {
    if (!selectedChildId && primaryChild?.childId) setSelectedChildId(primaryChild.childId)
  }, [primaryChild?.childId, selectedChildId])

  const selectedChild = children.find((child) => Number(child.childId) === Number(selectedChildId)) || primaryChild
  const enrollmentStatusByServiceId = useMemo(() => {
    const statusByService = new Map()
    enrollments
      .filter((item) => Number(item.childId) === Number(selectedChild?.childId))
      .forEach((item) => {
        const serviceId = Number(item.serviceId)
        const status = String(item.status || '').toUpperCase()
        if (status === 'ACTIVE') statusByService.set(serviceId, 'ACTIVE')
        else if (status === 'PENDING' && statusByService.get(serviceId) !== 'ACTIVE') statusByService.set(serviceId, 'PENDING')
      })
    return statusByService
  }, [enrollments, selectedChild?.childId])

  const loadServices = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getServices(parentId)
      setServices(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Could not load services from the database.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadServices() }, [parentId])

  const districts = useMemo(() => [...new Set(services.map((service) => service.district).filter(Boolean))].sort(), [services])
  const areas = useMemo(() => [...new Set(services
    .filter((service) => district === 'All' || service.district === district)
    .map((service) => service.area)
    .filter(Boolean))].sort(), [services, district])
  const serviceTypes = useMemo(() => [...new Set(services.map((service) => service.service).filter(Boolean))].sort(), [services])

  useEffect(() => {
    if (area !== 'All' && !areas.includes(area)) setArea('All')
  }, [area, areas])

  const filtered = useMemo(() => {
    const next = services.filter((service) => {
      const facilityText = (service.facilities || []).map((facility) => facility.name).join(' ')
      const textMatch = `${service.organisation} ${service.service} ${service.area || ''} ${service.district || ''} ${facilityText}`.toLowerCase().includes(query.toLowerCase())
      return textMatch
        && (district === 'All' || service.district === district)
        && (area === 'All' || service.area === area)
        && (type === 'All' || service.service === type)
    })

    return [...next].sort((a, b) => {
      if (sortBy === 'availability') return Number(b.available ?? -1) - Number(a.available ?? -1)
      if (sortBy === 'fee') return Number(a.fee ?? Number.MAX_SAFE_INTEGER) - Number(b.fee ?? Number.MAX_SAFE_INTEGER)
      if (sortBy === 'name') return String(a.service || '').localeCompare(String(b.service || ''))
      return Number(a.locationPriority ?? 9) - Number(b.locationPriority ?? 9)
        || String(a.organisation || '').localeCompare(String(b.organisation || ''))
    })
  }, [services, query, district, area, type, sortBy])

  const enroll = async (service) => {
    if (!selectedChild?.childId) {
      setError('Register a child before requesting a service.')
      return
    }
    try {
      setWorkingId(service.id)
      setMessage('')
      setError('')
      const result = await requestEnrollment(parentId, selectedChild.childId, service.id)
      setMessage(result.message)
      await refresh()
      const refreshedServices = await getServices(parentId)
      setServices(Array.isArray(refreshedServices) ? refreshedServices : [])
    } catch (err) {
      setError(err.message || 'Could not request this service.')
    } finally {
      setWorkingId(null)
    }
  }

  const parentLocation = formatLocation(parent?.area, parent?.district)

  return (
    <>
      <PageHeader eyebrow="DISCOVER SUPPORT" title="Find Services" description={`Search services by availability and location. Your location: ${parentLocation}.`} icon={<Search size={24} />} />
      <section className="filter-panel service-filter-panel">
        <div className="search-field"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search service, organization or area" /></div>
        <select value={district} onChange={(e) => setDistrict(e.target.value)}><option>All</option>{districts.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={area} onChange={(e) => setArea(e.target.value)}><option>All</option>{areas.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={type} onChange={(e) => setType(e.target.value)}><option>All</option>{serviceTypes.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}><option value="nearest">Nearest first</option><option value="availability">Most availability</option><option value="fee">Lowest fee</option><option value="name">Service name</option></select>
        {children.length > 1 && <select value={selectedChildId} onChange={(e) => setSelectedChildId(Number(e.target.value))}>{children.map((child) => <option key={child.childId} value={child.childId}>{child.name}</option>)}</select>}
      </section>

      {message && <div className="form-message success">{message}</div>}
      {loading && <div className="results-meta"><strong>Loading services from Oracle...</strong></div>}
      {!loading && error && <div className="form-message error">{error}</div>}
      {!loading && !error && <div className="results-meta"><strong>{filtered.length} services found</strong>{selectedChild ? <span> · Requesting for {selectedChild.name}</span> : null}</div>}

      {!loading && !error && filtered.length === 0 && (
        <div className="empty-state"><h3>No services found</h3><p>Try a different service, area, district, or filter.</p></div>
      )}

      <div className="service-card-grid">
        {!loading && filtered.map((service) => {
          const enrollmentStatus = enrollmentStatusByServiceId.get(Number(service.id))
          const alreadyEnrolled = enrollmentStatus === 'ACTIVE'
          const requested = enrollmentStatus === 'PENDING'
          const unavailable = alreadyEnrolled || requested
          const working = workingId === service.id
          return (
            <article className="service-card" key={service.id}>
              <div className="service-card-top">
                <div className="service-symbol"><Building2 /></div>
                <div className="service-card-badges">
                  {service.proximityLabel && <span className={`proximity-badge priority-${service.locationPriority}`}>{service.proximityLabel}</span>}
                  <span className={`availability ${service.available == null ? 'contact' : ''}`}>{service.available == null ? 'Contact for slots' : `${service.available} slots left`}</span>
                </div>
              </div>
              <h2>{service.service}</h2>
              <p className="org-name">{service.organisation}</p>
              {service.description && <p className="service-description">{service.description}</p>}
              {service.facilities?.length ? <div className="service-facilities"><small>Facilities</small><span>{service.facilities.map((facility) => facility.name).join(', ')}</span></div> : null}
              <div className="service-facts">
                <span><MapPin size={15} /> {formatLocation(service.area, service.district)}</span>
                {service.ageGroup && <span><Users size={15} /> {service.ageGroup}</span>}
                {service.duration != null && <span><Clock3 size={15} /> {service.duration} minutes</span>}
                {service.phone && <span><Phone size={15} /> {service.phone}</span>}
                {service.email && <span><Mail size={15} /> {service.email}</span>}
              </div>
              <div className="service-card-bottom">
                <div><small>Capacity</small><strong>{service.capacity ?? 'Contact center'}</strong></div>
                <div><small>Available slots</small><strong>{service.available ?? 'Contact center'}</strong></div>
                <div><small>Fee / session</small><strong>{service.fee == null ? 'Contact center' : `৳ ${service.fee}`}</strong></div>
                <button className={`btn ${unavailable ? 'btn-soft' : 'btn-primary'}`} disabled={unavailable || working || !selectedChild || service.available === 0} onClick={() => enroll(service)}>
                  {alreadyEnrolled ? <><Check size={16} /> Already Enrolled</> : requested ? <><Check size={16} /> Requested</> : working ? 'Requesting...' : !selectedChild ? 'Register child first' : service.available === 0 ? 'Full' : 'Enroll'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
