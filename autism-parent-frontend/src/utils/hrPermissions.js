export function getHrAccess(session) {
  const level = String(session?.permissionLevel || 'Low').toUpperCase()
  const referralAuthority = String(session?.referralAuthority || 'Restricted').toUpperCase()
  const isHigh = level === 'HIGH'
  const isMedium = level === 'MEDIUM'
  const canOperate = isHigh || isMedium

  return {
    level,
    referralAuthority,
    isHigh,
    isMedium,
    isLow: !canOperate,
    canCreateProvider: canOperate,
    canEditProvider: canOperate,
    canManageHrAdmins: isHigh,
    canChangeEmployeeStatus: canOperate,
    canDeleteEmployee: isHigh,
    canManageServices: isHigh,
    canManageAssignments: canOperate,
    canManageSchedules: canOperate,
    canManageParents: canOperate,
    canDeleteParents: isHigh,
    canManageOrganisation: isHigh,
    canManageReferrals: canOperate && referralAuthority === 'AUTHORIZED',
  }
}
