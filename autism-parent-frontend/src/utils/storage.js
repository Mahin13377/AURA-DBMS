const SESSION_KEY = 'aura_parent_session'
const LEGACY_KEYS = [
  'aura_parent',
  'aura_child',
  'aura_enrollments',
  'aura_attendance',
  'aura_payments',
  'aura_referrals',
  'aura_registered_nids',
]

function clearLegacyParentData() {
  LEGACY_KEYS.forEach((key) => localStorage.removeItem(key))
}

export function getParent() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw || raw === 'true') return null
    const session = JSON.parse(raw)
    return session && Number.isFinite(Number(session.userId)) ? session : null
  } catch {
    return null
  }
}

export function loginParent(parent) {
  clearLegacyParentData()
  localStorage.setItem(SESSION_KEY, JSON.stringify(parent))
}

export function saveParentSession(parent) {
  loginParent(parent)
  window.dispatchEvent(new Event('aura-profile-updated'))
}

export function isLoggedIn() {
  return Boolean(getParent()?.userId)
}

export function logoutParent() {
  localStorage.removeItem(SESSION_KEY)
}

export function initials(name = 'Parent') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'P'
}
