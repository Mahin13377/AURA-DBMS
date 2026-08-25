import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Baby,
  Bell,
  CalendarCheck,
  ChevronDown,
  CreditCard,
  FileHeart,
  HandCoins,
  HeartHandshake,
  Home,
  LogOut,
  Menu,
  Search,
  UserCircle,
  X,
} from 'lucide-react'
import { initials, logoutParent } from '../utils/storage'
import { useParentPortal } from '../contexts/ParentPortalContext'
import { getParentNotifications } from '../utils/parentApi'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/my-child', label: 'My Child', icon: Baby },
  { to: '/services', label: 'Find Services', icon: Search },
  { to: '/enrollments', label: 'My Enrollments', icon: CalendarCheck },
  { to: '/attendance', label: 'Attendance', icon: FileHeart },
  { to: '/progress', label: 'Progress', icon: HeartHandshake },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/referrals', label: 'Referrals', icon: HandCoins },
]

function readNotificationIds(parentId) {
  if (!Number.isFinite(Number(parentId))) return []
  try {
    const value = JSON.parse(localStorage.getItem(`aura-parent-notifications-read-${parentId}`) || '[]')
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

function saveNotificationIds(parentId, ids) {
  if (!Number.isFinite(Number(parentId))) return
  try {
    // Keep the browser-side history small. The database remains unchanged.
    localStorage.setItem(`aura-parent-notifications-read-${parentId}`, JSON.stringify(ids.slice(-100)))
  } catch {
    // Notification read state is optional and must never block the parent portal.
  }
}

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [notificationData, setNotificationData] = useState({ count: 0, notifications: [] })
  const [readIds, setReadIds] = useState([])
  const [notificationToast, setNotificationToast] = useState('')
  const previousNotificationIds = useRef(new Set())
  const { parent, parentId } = useParentPortal()
  const navigate = useNavigate()

  useEffect(() => {
    setReadIds(readNotificationIds(parentId))
    previousNotificationIds.current = new Set()
  }, [parentId])

  useEffect(() => {
    if (!Number.isFinite(Number(parentId))) return undefined

    let active = true
    let timer
    let toastTimer

    const loadNotifications = async () => {
      try {
        const result = await getParentNotifications(parentId)
        if (!active) return

        const notifications = result.notifications || []
        const storedReadIds = new Set(readNotificationIds(parentId))
        const currentIds = new Set(notifications.map((item) => item.id))
        const newlyVisible = notifications.filter((item) =>
          !storedReadIds.has(item.id) && !previousNotificationIds.current.has(item.id)
        )

        setNotificationData({ count: notifications.length, notifications })

        if (newlyVisible.length) {
          const newest = newlyVisible[0]
          setNotificationToast(`${newest.title}: ${newest.message}`)
          window.clearTimeout(toastTimer)
          toastTimer = window.setTimeout(() => setNotificationToast(''), 5000)
        }

        previousNotificationIds.current = currentIds
      } catch {
        // Notification polling should never interrupt normal parent portal use.
      }
    }

    loadNotifications()
    timer = window.setInterval(loadNotifications, 15000)

    return () => {
      active = false
      window.clearInterval(timer)
      window.clearTimeout(toastTimer)
    }
  }, [parentId])

  const actionRequired = useMemo(
    () => notificationData.notifications.filter((item) => item.type === 'PAYMENT_DUE'),
    [notificationData.notifications]
  )

  const recentNotifications = useMemo(
    () => notificationData.notifications.filter((item) => item.type !== 'PAYMENT_DUE'),
    [notificationData.notifications]
  )

  const unreadRecentNotifications = useMemo(() => {
    const read = new Set(readIds)
    return recentNotifications.filter((item) => !read.has(item.id))
  }, [recentNotifications, readIds])

  // Action-required items stay visible until their real database status changes.
  // Opening them does not clear the bell or the persistent banner.
  const attentionCount = actionRequired.length + unreadRecentNotifications.length

  const markNotificationRead = (id) => {
    if (!id || readIds.includes(id)) return
    const next = [...readIds, id]
    setReadIds(next)
    saveNotificationIds(parentId, next)
  }

  const markAllRead = () => {
    const next = Array.from(new Set([
      ...readIds,
      ...recentNotifications.map((item) => item.id),
    ]))
    setReadIds(next)
    saveNotificationIds(parentId, next)
  }

  const openNotification = (item) => {
    // Informational updates can be marked read. Action-required items remain
    // persistent until the backend no longer reports the pending payment.
    if (item?.type !== 'PAYMENT_DUE') markNotificationRead(item.id)
    setNotificationOpen(false)
    navigate(item.target || '/enrollments')
  }

  const close = () => setMobileOpen(false)
  const logout = () => {
    logoutParent()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark">A</div>
          <div>
            <div className="brand-name">Autism URA</div>
            <div className="brand-subtitle">Parent Portal</div>
          </div>
          <button className="icon-btn sidebar-close" onClick={close} aria-label="Close menu"><X size={20} /></button>
        </div>

        <div className="nav-label">OVERVIEW</div>
        <nav className="sidebar-nav">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={close} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="nav-label nav-label-account">ACCOUNT</div>
        <nav className="sidebar-nav">
          <NavLink to="/profile" onClick={close} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <UserCircle size={18} /><span>Profile</span>
          </NavLink>
          <button className="nav-item nav-button logout" type="button" onClick={logout}>
            <LogOut size={18} /><span>Logout</span>
          </button>
        </nav>
      </aside>

      {mobileOpen && <button className="sidebar-backdrop" onClick={close} aria-label="Close sidebar" />}

      <div className="main-wrap">
        <header className="topbar">
          <button className="icon-btn mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={21} /></button>

          <div className="top-actions">
            <div className="employee-notification-wrap parent-notification-wrap">
              <button
                className={`employee-notification-button ${attentionCount ? 'has-alerts' : ''}`}
                type="button"
                onClick={() => setNotificationOpen((value) => !value)}
                aria-label="Open parent notifications"
              >
                <Bell size={19} />
                {attentionCount > 0 && (
                  <span className="employee-notification-badge">
                    {attentionCount > 9 ? '9+' : attentionCount}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div className="employee-notification-menu parent-notification-menu">
                  <div className="employee-notification-head parent-notification-head">
                    <div>
                      <strong>Notifications</strong>
                      <span>{actionRequired.length} action required · {unreadRecentNotifications.length} unread update{unreadRecentNotifications.length === 1 ? '' : 's'}</span>
                    </div>
                    {unreadRecentNotifications.length > 0 && (
                      <button type="button" className="parent-mark-read-button" onClick={markAllRead}>Mark updates read</button>
                    )}
                  </div>

                  {actionRequired.length > 0 && (
                    <>
                      <div className="notification-section-label action">ACTION REQUIRED</div>
                      {actionRequired.slice(0, 4).map((item) => (
                        <div className="employee-notification-item parent-notification-item notification-task-item notification-action-item" key={item.id}>
                          <button className="notification-task-main" type="button" onClick={() => openNotification(item)}>
                            <strong>{item.title}</strong>
                            <span>{item.message}</span>
                          </button>
                          <div className="notification-task-actions">
                            <button type="button" onClick={() => openNotification(item)}>Pay now</button>
                          </div>
                        </div>
                      ))}
                    </>
                  )}

                  {recentNotifications.length > 0 && (
                    <>
                      <div className="notification-section-label">RECENT UPDATES</div>
                      {recentNotifications.slice(0, 6).map((item) => {
                        const unread = !readIds.includes(item.id)
                        return (
                          <div className={`employee-notification-item parent-notification-item notification-task-item ${unread ? 'is-unread' : ''}`} key={item.id}>
                            <button className="notification-task-main" type="button" onClick={() => openNotification(item)}>
                              <strong>{item.title}</strong>
                              <span>{item.message}</span>
                            </button>
                          </div>
                        )
                      })}
                    </>
                  )}

                  {!notificationData.notifications.length && (
                    <div className="employee-notification-empty">No service updates yet.</div>
                  )}
                </div>
              )}
            </div>

            <div className="status-pill"><span /> Parent Portal</div>
            <button className="profile-mini" onClick={() => navigate('/profile')}>
              <div className="avatar">{initials(parent?.name)}</div>
              <div className="profile-mini-copy"><strong>{parent?.name || 'Parent'}</strong><span>{parent?.relationship || 'Parent'}</span></div>
              <ChevronDown size={16} />
            </button>
          </div>
        </header>

        {actionRequired.length > 0 && (
          <div className="persistent-action-banner parent-persistent-action" role="status">
            <div>
              <strong>{actionRequired.length === 1 ? 'Action required' : `${actionRequired.length} actions require your attention`}</strong>
              <span>{actionRequired[0].childName}'s {actionRequired[0].serviceName} payment is still pending. This stays here until the payment is completed.</span>
            </div>
            <button type="button" onClick={() => openNotification(actionRequired[0])}>Pay now</button>
          </div>
        )}

        <main className="page-content"><Outlet /></main>
      </div>

      {notificationToast && (
        <div className="employee-notification-toast parent-notification-toast">
          <Bell size={17} /><span>{notificationToast}</span>
        </div>
      )}

    </div>
  )
}
