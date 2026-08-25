export const NOTIFICATION_REMINDER_DELAY_MS = 30 * 60 * 1000

function reminderKey(scope, userId) {
  return `aura-${scope}-notification-reminders-${userId}`
}

export function readNotificationReminders(scope, userId) {
  if (!scope || !Number.isFinite(Number(userId))) return {}
  try {
    const value = JSON.parse(localStorage.getItem(reminderKey(scope, userId)) || '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

function saveNotificationReminders(scope, userId, reminders) {
  if (!scope || !Number.isFinite(Number(userId))) return
  try {
    localStorage.setItem(reminderKey(scope, userId), JSON.stringify(reminders || {}))
  } catch {
    // Reminder storage is optional and must never block the portal.
  }
}

export function scheduleNotificationReminder(scope, userId, notificationId, delayMs = NOTIFICATION_REMINDER_DELAY_MS) {
  if (!notificationId) return null
  const reminders = readNotificationReminders(scope, userId)
  const dueAt = Date.now() + Math.max(1000, Number(delayMs) || NOTIFICATION_REMINDER_DELAY_MS)
  reminders[notificationId] = dueAt
  saveNotificationReminders(scope, userId, reminders)
  return dueAt
}

export function clearNotificationReminder(scope, userId, notificationId) {
  if (!notificationId) return
  const reminders = readNotificationReminders(scope, userId)
  if (!(notificationId in reminders)) return
  delete reminders[notificationId]
  saveNotificationReminders(scope, userId, reminders)
}

export function syncNotificationReminders(scope, userId, activeNotificationIds) {
  const active = new Set(activeNotificationIds || [])
  const reminders = readNotificationReminders(scope, userId)
  let changed = false

  Object.keys(reminders).forEach((notificationId) => {
    if (!active.has(notificationId)) {
      delete reminders[notificationId]
      changed = true
    }
  })

  if (changed) saveNotificationReminders(scope, userId, reminders)
  return reminders
}

export function getDueNotificationId(scope, userId, activeNotificationIds, now = Date.now()) {
  const active = new Set(activeNotificationIds || [])
  const reminders = readNotificationReminders(scope, userId)

  return Object.entries(reminders)
    .filter(([notificationId, dueAt]) => active.has(notificationId) && Number(dueAt) <= now)
    .sort((a, b) => Number(a[1]) - Number(b[1]))[0]?.[0] || null
}
