export function formatDate(value, fallback = 'Not available') {
  if (!value) return fallback
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
}

export function ageFromDateOfBirth(value) {
  if (!value) return null
  const birth = new Date(`${value}T00:00:00`)
  if (Number.isNaN(birth.getTime())) return null
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const beforeBirthday = today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  if (beforeBirthday) age -= 1
  return age >= 0 ? age : null
}

export function progressPercent(level) {
  const value = String(level || '').trim().toLowerCase()
  if (!value || value === 'not started' || value === 'pending') return 0
  if (value.includes('begin')) return 30
  if (value.includes('improv')) return 65
  if (value.includes('complete')) return 100
  return 45
}
