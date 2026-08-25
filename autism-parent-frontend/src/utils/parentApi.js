const API_BASE = 'http://localhost:5000'

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong. Please try again.')
  }

  return data
}

export function getServices(parentId) {
  const suffix = Number.isFinite(Number(parentId)) ? `?parentId=${Number(parentId)}` : ''
  return request(`/api/services${suffix}`)
}

export function registerParent(payload) {
  return request('/api/parents/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function loginParentAccount(identifier, password) {
  return request('/api/parents/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  })
}

export function getParentPortal(parentId) {
  return request(`/api/parents/${parentId}/portal`)
}

export function getParentNotifications(parentId) {
  return request(`/api/parents/${parentId}/notifications`)
}

export function updateParentProfile(parentId, payload) {
  return request(`/api/parents/${parentId}/profile`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function createChild(parentId, payload) {
  return request(`/api/parents/${parentId}/children`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateChild(parentId, childId, payload) {
  return request(`/api/parents/${parentId}/children/${childId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function requestEnrollment(parentId, childId, serviceId) {
  return request(`/api/parents/${parentId}/enrollments`, {
    method: 'POST',
    body: JSON.stringify({ childId, serviceId }),
  })
}

export function cancelParentEnrollment(parentId, recordId) {
  return request(`/api/parents/${parentId}/enrollments/${recordId}/cancel`, {
    method: 'PUT',
  })
}

export function payParentPayment(parentId, paymentId, method) {
  return request(`/api/parents/${parentId}/payments/${paymentId}/pay`, {
    method: 'PUT',
    body: JSON.stringify({ method }),
  })
}

export function respondToReferral(parentId, referralId, action) {
  return request(`/api/parents/${parentId}/referrals/${referralId}`, {
    method: 'PUT',
    body: JSON.stringify({ action }),
  })
}

export function addEmergencyContact(parentId, contact) {
  return request(`/api/parents/${parentId}/emergency-contacts`, {
    method: 'POST',
    body: JSON.stringify({ contact }),
  })
}

export function updateEmergencyContact(parentId, oldContact, contact) {
  return request(`/api/parents/${parentId}/emergency-contacts/${encodeURIComponent(oldContact)}`, {
    method: 'PUT',
    body: JSON.stringify({ contact }),
  })
}

export function deleteEmergencyContact(parentId, contact) {
  return request(`/api/parents/${parentId}/emergency-contacts/${encodeURIComponent(contact)}`, {
    method: 'DELETE',
  })
}

export function changeParentPassword(parentId, password) {
  return request(`/api/parents/${parentId}/password`, {
    method: 'PUT',
    body: JSON.stringify({ password }),
  })
}

