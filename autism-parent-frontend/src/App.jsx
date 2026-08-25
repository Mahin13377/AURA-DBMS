import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import ParentAccess from './pages/ParentAccess'
import Login from './pages/Login'
import ParentRegister from './pages/ParentRegister'
import ChildRegister from './pages/ChildRegister'
import Dashboard from './pages/Dashboard'
import MyChild from './pages/MyChild'
import FindServices from './pages/FindServices'
import Enrollments from './pages/Enrollments'
import Attendance from './pages/Attendance'
import Progress from './pages/Progress'
import Payments from './pages/Payments'
import Referrals from './pages/Referrals'
import Profile from './pages/Profile'
import HrDashboard from './pages/HrDashboard'
import ProviderDashboard from './pages/ProviderDashboard'
import AssignedChildren from './pages/AssignedChildren'
import EmployeeAttendance from './pages/EmployeeAttendance'
import EmployeeProgress from './pages/EmployeeProgress'
import ProviderSchedule from './pages/ProviderSchedule'
import EmployeeProfile from './pages/EmployeeProfile'
import HrEmployees from './pages/HrEmployees'
import HrParents from './pages/HrParents'
import HrProviders from './pages/HrProviders'
import HrServices from './pages/HrServices'
import HrAssignments from './pages/HrAssignments'
import HrReferrals from './pages/HrReferrals'
import HrSchedules from './pages/HrSchedules'
import HrOrganisation from './pages/HrOrganisation'
import AppShell from './components/AppShell'
import EmployeeShell from './components/EmployeeShell'
import { isLoggedIn } from './utils/storage'
import { getEmployeeSession } from './utils/employeeSession'
import { ParentPortalProvider } from './contexts/ParentPortalContext'

function RequireParent() {
  return isLoggedIn() ? <Outlet /> : <Navigate to="/login" replace />
}

function RequireEmployee({ role }) {
  const session = getEmployeeSession()
  if (!session) return <Navigate to="/" replace />
  if (role && session.role !== role) {
    return <Navigate to={session.role === 'HR_ADMIN' ? '/employee/hr' : '/employee/provider'} replace />
  }
  return <Outlet />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/parent" element={<ParentAccess />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<ParentRegister />} />
      <Route path="/register-child" element={<ChildRegister />} />

      <Route element={<RequireParent />}>
        <Route element={<ParentPortalProvider><AppShell /></ParentPortalProvider>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/my-child" element={<MyChild />} />
          <Route path="/services" element={<FindServices />} />
          <Route path="/enrollments" element={<Enrollments />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/referrals" element={<Referrals />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      <Route element={<RequireEmployee role="HR_ADMIN" />}>
        <Route element={<EmployeeShell />}>
          <Route path="/employee/hr" element={<HrDashboard />} />
          <Route path="/employee/hr/employees" element={<HrEmployees />} />
          <Route path="/employee/hr/parents" element={<HrParents />} />
          <Route path="/employee/hr/providers" element={<HrProviders />} />
          <Route path="/employee/hr/services" element={<HrServices />} />
          <Route path="/employee/hr/assignments" element={<HrAssignments />} />
          <Route path="/employee/hr/referrals" element={<HrReferrals />} />
          <Route path="/employee/hr/schedules" element={<HrSchedules />} />
          <Route path="/employee/hr/organisation" element={<HrOrganisation />} />
          <Route path="/employee/hr/profile" element={<EmployeeProfile />} />
        </Route>
      </Route>

      <Route element={<RequireEmployee role="SERVICE_PROVIDER" />}>
        <Route element={<EmployeeShell />}>
          <Route path="/employee/provider" element={<ProviderDashboard />} />
          <Route path="/employee/provider/schedule" element={<ProviderSchedule />} />
          <Route path="/employee/provider/children" element={<AssignedChildren />} />
          <Route path="/employee/provider/attendance" element={<EmployeeAttendance />} />
          <Route path="/employee/provider/progress" element={<EmployeeProgress />} />
          <Route path="/employee/provider/profile" element={<EmployeeProfile />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
