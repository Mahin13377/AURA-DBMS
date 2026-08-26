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

export function loginEmployee(email, password) {
  return request('/api/employees/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function getHrDashboard(employeeId) {
  return request(`/api/hr/${employeeId}/dashboard`)
}

export function getProviderDashboard(employeeId) {
  return request(`/api/providers/${employeeId}/dashboard`)
}

export function getProviderAssignedChildren(employeeId) {
  return request(`/api/providers/${employeeId}/children`)
}

export function updateProviderChildMedical(employeeId, childId, medical) {
  return request(`/api/providers/${employeeId}/children/${childId}/medical`, {
    method: 'PUT',
    body: JSON.stringify(medical),
  })
}


export function getHrNotifications(hrId) {
  return request(`/api/hr/${hrId}/notifications`)
}

export function getProviderNotifications(employeeId) {
  return request(`/api/providers/${employeeId}/notifications`)
}

export function respondToProviderAssignment(employeeId, assignmentId, action) {
  return request(`/api/providers/${employeeId}/assignments/${assignmentId}/respond`, {
    method: 'PUT',
    body: JSON.stringify({ action }),
  })
}

export function getProviderAttendance(employeeId) {
  return request(`/api/providers/${employeeId}/attendance`)
}

export function createProviderAttendance(employeeId, attendance) {
  return request(`/api/providers/${employeeId}/attendance`, {
    method: 'POST',
    body: JSON.stringify(attendance),
  })
}

export function updateProviderAttendance(employeeId, attendance) {
  return request(`/api/providers/${employeeId}/attendance`, {
    method: 'PUT',
    body: JSON.stringify(attendance),
  })
}

export function getProviderProgress(employeeId) {
  return request(`/api/providers/${employeeId}/progress`)
}

export function updateProviderProgress(employeeId, recordId, progress) {
  return request(`/api/providers/${employeeId}/progress/${recordId}`, {
    method: 'PUT',
    body: JSON.stringify(progress),
  })
}


export function getProviderSchedule(employeeId) {
  return request(`/api/providers/${employeeId}/schedule`)
}

export function getEmployeeProfile(employeeId) {
  return request(`/api/employees/${employeeId}/profile`)
}

export function updateEmployeeProfile(employeeId, profile) {
  return request(`/api/employees/${employeeId}/profile`, {
    method: 'PUT',
    body: JSON.stringify(profile),
  })
}

export function getHrEmployees(hrId) {
  return request(`/api/hr/${hrId}/employees`)
}

export function createHrEmployee(hrId, employee) {
  return request(`/api/hr/${hrId}/employees`, {
    method: 'POST',
    body: JSON.stringify(employee),
  })
}

export function updateHrEmployee(hrId, employeeId, employee) {
  return request(`/api/hr/${hrId}/employees/${employeeId}`, {
    method: 'PUT',
    body: JSON.stringify(employee),
  })
}

export function updateHrEmployeeStatus(hrId, employeeId, status) {
  return request(`/api/hr/${hrId}/employees/${employeeId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  })
}

export function deleteHrEmployee(hrId, employeeId) {
  return request(`/api/hr/${hrId}/employees/${employeeId}`, {
    method: 'DELETE',
  })
}

export function getHrProviders(hrId) {
  return request(`/api/hr/${hrId}/providers`)
}

export function getHrServices(hrId) {
  return request(`/api/hr/${hrId}/services`)
}

export function createHrService(hrId, service) {
  return request(`/api/hr/${hrId}/services`, {
    method: 'POST',
    body: JSON.stringify(service),
  })
}

export function updateHrService(hrId, serviceId, service) {
  return request(`/api/hr/${hrId}/services/${serviceId}`, {
    method: 'PUT',
    body: JSON.stringify(service),
  })
}

export function getHrAssignments(hrId) {
  return request(`/api/hr/${hrId}/assignments`)
}

export function createHrAssignment(hrId, assignment) {
  return request(`/api/hr/${hrId}/assignments`, {
    method: 'POST',
    body: JSON.stringify(assignment),
  })
}

export function updateHrAssignment(hrId, assignmentId, assignment) {
  return request(`/api/hr/${hrId}/assignments/${assignmentId}`, {
    method: 'PUT',
    body: JSON.stringify(assignment),
  })
}

export function getHrReferrals(hrId) {
  return request(`/api/hr/${hrId}/referrals`)
}

export function createHrReferral(hrId, referral) {
  return request(`/api/hr/${hrId}/referrals`, {
    method: 'POST',
    body: JSON.stringify(referral),
  })
}

export function updateHrReferral(hrId, referralId, referral) {
  return request(`/api/hr/${hrId}/referrals/${referralId}`, {
    method: 'PUT',
    body: JSON.stringify(referral),
  })
}

export function getHrSchedules(hrId) {
  return request(`/api/hr/${hrId}/schedules`)
}

export function createHrSchedule(hrId, schedule) {
  return request(`/api/hr/${hrId}/schedules`, {
    method: 'POST',
    body: JSON.stringify(schedule),
  })
}

export function updateHrSchedule(hrId, scheduleId, schedule) {
  return request(`/api/hr/${hrId}/schedules/${scheduleId}`, {
    method: 'PUT',
    body: JSON.stringify(schedule),
  })
}

export function getHrOrganisation(hrId) {
  return request(`/api/hr/${hrId}/organisation`)
}

export function updateHrOrganisation(hrId, organisation) {
  return request(`/api/hr/${hrId}/organisation`, {
    method: 'PUT',
    body: JSON.stringify(organisation),
  })
}

export function getHrParents(hrId) {
  return request(`/api/hr/${hrId}/parents`)
}

export function getHrParentDetails(hrId, parentId) {
  return request(`/api/hr/${hrId}/parents/${parentId}`)
}

export function updateHrParentStatus(hrId, parentId, status) {
  return request(`/api/hr/${hrId}/parents/${parentId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  })
}

export function deleteHrParent(hrId, parentId) {
  return request(`/api/hr/${hrId}/parents/${parentId}`, {
    method: 'DELETE',
  })
}

export function updateHrChildStatus(hrId, parentId, childId, status) {
  return request(`/api/hr/${hrId}/parents/${parentId}/children/${childId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  })
}

export function createHrPayment(hrId, parentId, payment) {
  return request(`/api/hr/${hrId}/parents/${parentId}/payments`, {
    method: 'POST',
    body: JSON.stringify(payment),
  })
}

export function updateHrPayment(hrId, paymentId, payment) {
  return request(`/api/hr/${hrId}/payments/${paymentId}`, {
    method: 'PUT',
    body: JSON.stringify(payment),
  })
}

export function decideHrRefund(hrId, paymentId, decision) {
  return request(`/api/hr/${hrId}/payments/${paymentId}/refund`, {
    method: 'PUT',
    body: JSON.stringify({ decision }),
  })
}

export function createOrganisationFacility(hrId, facility) {
  return request(`/api/hr/${hrId}/organisation/facilities`, {
    method: 'POST',
    body: JSON.stringify(facility),
  })
}

export function updateOrganisationFacility(hrId, facilityId, facility) {
  return request(`/api/hr/${hrId}/organisation/facilities/${facilityId}`, {
    method: 'PUT',
    body: JSON.stringify(facility),
  })
}

export function deleteOrganisationFacility(hrId, facilityId) {
  return request(`/api/hr/${hrId}/organisation/facilities/${facilityId}`, {
    method: 'DELETE',
  })
}



export function updateHrChildMedical(hrId, childId, medical) {
  return request(`/api/hr/${hrId}/children/${childId}/medical`, {
    method: 'PUT',
    body: JSON.stringify(medical),
  })
}
