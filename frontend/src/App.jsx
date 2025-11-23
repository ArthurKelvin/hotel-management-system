import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Login from './pages/Login'
import SuperAdminLayout from './layouts/SuperAdminLayout'
import DashboardLayout from './layouts/DashboardLayout'
import SuperAdminDashboard from './pages/superadmin/Dashboard'
import SuperAdminUsers from './pages/superadmin/Users'
import SuperAdminBranches from './pages/superadmin/Branches'
import SuperAdminSettings from './pages/superadmin/Settings'
import SuperAdminAuditLogs from './pages/superadmin/AuditLogs'
import Dashboard from './pages/Dashboard'
import ReceptionCheckIn from './pages/reception/CheckIn'
import ReceptionCheckOut from './pages/reception/CheckOut'
import ReceptionReservations from './pages/reception/Reservations'
import ReceptionRooms from './pages/reception/Rooms'
import HousekeepingRooms from './pages/housekeeping/Rooms'
import HousekeepingTasks from './pages/housekeeping/Tasks'
import AccountingPayments from './pages/accounting/Payments'
import AccountingReports from './pages/accounting/Reports'
import Reports from './pages/Reports'
import Profile from './pages/Profile'

function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={!user ? <Login /> : <Navigate to={user.role === 'super_admin' ? '/super-admin' : '/dashboard'} />} />
      
      {user?.role === 'super_admin' && (
        <Route path="/super-admin" element={<SuperAdminLayout />}>
          <Route index element={<SuperAdminDashboard />} />
          <Route path="users" element={<SuperAdminUsers />} />
          <Route path="branches" element={<SuperAdminBranches />} />
          <Route path="settings" element={<SuperAdminSettings />} />
          <Route path="audit-logs" element={<SuperAdminAuditLogs />} />
        </Route>
      )}

      {user && user.role !== 'super_admin' && (
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          
          {(user.role === 'receptionist' || user.role === 'hotel_manager') && (
            <>
              <Route path="reception/check-in" element={<ReceptionCheckIn />} />
              <Route path="reception/check-out" element={<ReceptionCheckOut />} />
              <Route path="reception/reservations" element={<ReceptionReservations />} />
              <Route path="reception/rooms" element={<ReceptionRooms />} />
            </>
          )}

          {(user.role === 'housekeeping' || user.role === 'hotel_manager') && (
            <>
              <Route path="housekeeping/rooms" element={<HousekeepingRooms />} />
              <Route path="housekeeping/tasks" element={<HousekeepingTasks />} />
            </>
          )}

          {(user.role === 'accountant' || user.role === 'hotel_manager') && (
            <>
              <Route path="accounting/payments" element={<AccountingPayments />} />
              <Route path="accounting/reports" element={<AccountingReports />} />
            </>
          )}

          <Route path="reports" element={<Reports />} />
        </Route>
      )}

      <Route path="*" element={<Navigate to={user ? (user.role === 'super_admin' ? '/super-admin' : '/dashboard') : '/login'} />} />
    </Routes>
  )
}

export default App

