export function PageHeader({ eyebrow, title, description, action, icon = null }) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <div className="page-header-title">
          {icon ? <div className="title-icon page-title-icon">{icon}</div> : null}
          <h1>{title}</h1>
        </div>
        {description && <p>{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

export function StatCard({ icon, label, value, helper, tone = 'rose' }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {helper && <div className="stat-helper">{helper}</div>}
      </div>
      <div className={`stat-icon ${tone}`}>{icon}</div>
    </div>
  )
}

export function StatusBadge({ children }) {
  const text = String(children).toLowerCase()
  let cls = 'neutral'
  if (['active', 'paid', 'present', 'accepted', 'confirmed'].some((x) => text.includes(x))) cls = 'success'
  if (['pending', 'late'].some((x) => text.includes(x))) cls = 'warning'
  if (['absent', 'rejected', 'cancelled', 'inactive', 'deactivated', 'disabled'].some((x) => text.includes(x))) cls = 'danger'
  return <span className={`badge ${cls}`}>{children}</span>
}

export function ProgressBar({ value }) {
  return (
    <div className="progress-track" aria-label={`${value}%`}>
      <div className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}
