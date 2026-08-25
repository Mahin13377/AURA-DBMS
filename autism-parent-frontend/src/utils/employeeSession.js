const KEY = 'aura_employee_session'

export function getEmployeeSession() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveEmployeeSession(session) {
  localStorage.setItem(KEY, JSON.stringify(session))
}

export function clearEmployeeSession() {
  localStorage.removeItem(KEY)
}

export function employeeInitials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'AU'
}
