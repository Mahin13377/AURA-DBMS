import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  FileHeart,
  Gauge,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  Settings2,
  ShieldCheck,
  Stethoscope,
  UserCircle,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react'
import { clearEmployeeSession, employeeInitials, getEmployeeSession } from '../utils/employeeSession'
import { getHrNotifications, getProviderNotifications } from '../utils/employeeApi'

const hrNav = [
  { to: '/employee/hr', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employee/hr/employees', label: 'Employees', icon: UsersRound },
  { to: '/employee/hr/parents', label: 'Parents', icon: UserRound },
  { to: '/employee/hr/providers', label: 'Service Providers', icon: Stethoscope },
  { to: '/employee/hr/services', label: 'Services', icon: BriefcaseBusiness },
  { to: '/employee/hr/assignments', label: 'Assignments', icon: ClipboardCheck },
  { to: '/employee/hr/referrals', label: 'Referrals', icon: Handshake },
  { to: '/employee/hr/schedules', label: 'Schedules', icon: CalendarDays },
  { to: '/employee/hr/organisation', label: 'Organisation', icon: Network },
]

const providerNav = [
  { to: '/employee/provider', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employee/provider/schedule', label: 'My Schedule', icon: CalendarDays },
  { to: '/employee/provider/children', label: 'Assigned Children', icon: UsersRound },
  { to: '/employee/provider/attendance', label: 'Attendance', icon: ClipboardCheck },
  { to: '/employee/provider/progress', label: 'Progress', icon: FileHeart },
]

export default function EmployeeShell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [notificationData, setNotificationData] = useState({ count: 0, notifications: [] })
  const [notificationToast, setNotificationToast] = useState('')
  const previousCount = useRef(null)
  const session = getEmployeeSession()
  const navigate = useNavigate()
  const location = useLocation()
  const isHr = session?.role === 'HR_ADMIN'
  const navItems = isHr ? hrNav : providerNav

  useEffect(() => {
    let active = true
    let timer

    const loadNotifications = async () => {
      try {
        const result = isHr
          ? await getHrNotifications(session.employeeId)
          : await getProviderNotifications(session.employeeId)
        if (!active) return
        const count = Number(result.count || 0)
        if ((previousCount.current == null && count > 0) || (previousCount.current != null && count > previousCount.current)) {
          setNotificationToast(isHr
            ? `${count} action${count === 1 ? '' : 's'} waiting for HR review.`
            : `${count} assignment${count === 1 ? '' : 's'} waiting for your response.`)
          window.setTimeout(() => setNotificationToast(''), 4500)
        }
        const notifications = result.notifications || []
        previousCount.current = count
        setNotificationData({ count, notifications })

      } catch {
        // Notification polling should never interrupt the employee workspace.
      }
    }

    loadNotifications()
    timer = window.setInterval(loadNotifications, 15000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [isHr, session.employeeId])

  const openNotification = (item) => {
    // Opening an action does not complete it. The notification remains until the
    // database status changes after HR/provider actually responds.
    setNotificationOpen(false)
    if (!isHr) {
      navigate('/employee/provider/children')
      return
    }
    if (['PAYMENT_VERIFICATION', 'PAYMENT_REFUND'].includes(item?.type)) {
      navigate('/employee/hr/parents', {
        state: {
          reviewPayment: true,
          parentId: item.parentId,
          paymentId: item.paymentId,
        },
      })
      return
    }
    navigate('/employee/hr/assignments')
  }

  const logout = () => {
    clearEmployeeSession()
    navigate('/')
  }

  const close = () => setMobileOpen(false)

  return (
    <div className="employee-app-shell">
      <aside className={`employee-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="employee-brand-row">
          <div className="brand-mark light">A</div>
          <div>
            <div className="employee-brand-name">Autism AURA</div>
            <div className="employee-brand-subtitle">Employee Portal</div>
          </div>
          <button className="employee-sidebar-close" onClick={close} aria-label="Close employee menu"><X size={20} /></button>
        </div>

        <div className="employee-role-chip">
          {isHr ? <ShieldCheck size={17} /> : <Stethoscope size={17} />}
          <div>
            <strong>{isHr ? 'HR Administration' : 'Service Provider'}</strong>
            <span>{session?.organisation || 'AURA Organisation'}</span>
          </div>
        </div>

        <div className="employee-nav-label">WORKSPACE</div>
        <nav className="employee-nav">
          {navItems.map(({ to, label, icon: Icon }) => {
            const exact = to === '/employee/hr' || to === '/employee/provider'
            const active = exact ? location.pathname === to : location.pathname.startsWith(to)
            return (
              <NavLink key={to} to={to} onClick={close} className={`employee-nav-item ${active ? 'active' : ''}`}>
                <Icon size={18} /><span>{label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="employee-nav-label employee-account-label">ACCOUNT</div>
        <nav className="employee-nav">
          <NavLink to={isHr ? '/employee/hr/profile' : '/employee/provider/profile'} onClick={close} className="employee-nav-item">
            <UserCircle size={18} /><span>Profile</span>
          </NavLink>
          <button className="employee-nav-item employee-logout" type="button" onClick={logout}>
            <LogOut size={18} /><span>Logout</span>
          </button>
        </nav>
      </aside>

      {mobileOpen && <button className="employee-sidebar-backdrop" onClick={close} aria-label="Close employee sidebar" />}

      <div className="employee-main-wrap">
        <header className="employee-topbar">
          <button className="employee-mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open employee menu"><Menu size={21} /></button>
          <div className="employee-topbar-context">
            <Gauge size={18} />
            <span>Operational Workspace</span>
          </div>

          <div className="employee-top-actions">
            <div className="employee-notification-wrap">
              <button className={`employee-notification-button ${notificationData.count ? 'has-alerts' : ''}`} type="button" onClick={() => setNotificationOpen((value) => !value)} aria-label="Open notifications">
                <Bell size={19} />
                {notificationData.count > 0 && <span className="employee-notification-badge">{notificationData.count > 9 ? '9+' : notificationData.count}</span>}
              </button>
              {notificationOpen && (
                <div className="employee-notification-menu">
                  <div className="employee-notification-head"><strong>Notifications</strong><span>{notificationData.count} action{notificationData.count === 1 ? '' : 's'} required</span></div>
                  {notificationData.notifications.length ? (
                    <>
                      <div className="notification-section-label action">ACTION REQUIRED</div>
                      {notificationData.notifications.slice(0, 6).map((item) => (
                        <div className="employee-notification-item notification-task-item notification-action-item" key={item.id}>
                          <button className="notification-task-main" type="button" onClick={() => openNotification(item)}>
                            <strong>{item.title}</strong>
                            <span>{item.message}</span>
                          </button>
                          <div className="notification-task-actions">
                            <button type="button" onClick={() => openNotification(item)}>{isHr ? 'Review now' : 'Respond now'}</button>
                          </div>
                        </div>
                      ))}
                    </>
                  ) : <div className="employee-notification-empty">No actions are waiting for you.</div>}
                </div>
              )}
            </div>
            <div className="employee-status-pill">
              <span /> {isHr ? 'HR Admin' : 'Staff Portal'}
            </div>
            <button className="employee-profile-mini" type="button" onClick={() => navigate(isHr ? '/employee/hr/profile' : '/employee/provider/profile')}>
              <div className="employee-avatar">{employeeInitials(session?.name)}</div>
              <div>
                <strong>{session?.name || 'Employee'}</strong>
                <span>{isHr ? session?.department || 'HR Admin' : session?.specialization || 'Service Provider'}</span>
              </div>
              <ChevronDown size={16} />
            </button>
          </div>
        </header>

        {notificationData.count > 0 && (
          <div className="persistent-action-banner employee-persistent-action" role="status">
            <div>
              <strong>{notificationData.count === 1 ? 'Action required' : `${notificationData.count} actions require your attention`}</strong>
              <span>{isHr
                ? notificationData.notifications[0]?.message || 'An HR action requires review.'
                : `${notificationData.notifications[0]?.childName || 'A child'} has an assignment waiting for your response.`}</span>
            </div>
            <button type="button" onClick={() => openNotification(notificationData.notifications[0])}>{isHr ? (notificationData.notifications[0]?.type === 'PAYMENT_REFUND' ? 'Review refund' : notificationData.notifications[0]?.type === 'PAYMENT_VERIFICATION' ? 'Review payment' : 'Review requests') : 'Respond now'}</button>
          </div>
        )}

        <main className="employee-page-content"><Outlet /></main>
      </div>
      {notificationToast && <div className="employee-notification-toast"><Bell size={17} /><span>{notificationToast}</span></div>}
    </div>
  )
}
