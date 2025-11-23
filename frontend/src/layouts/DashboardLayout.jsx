import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  LayoutDashboard,
  UserCheck,
  UserX,
  Calendar,
  Home,
  Sparkles,
  DollarSign,
  FileText,
  User,
  LogOut,
  Menu,
  X
} from 'lucide-react'
import { useState } from 'react'

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
  }

  const isActive = (path) => location.pathname === path

  const menuItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['all'] },
    { path: '/reception/check-in', icon: UserCheck, label: 'Check-In', roles: ['receptionist', 'hotel_manager'] },
    { path: '/reception/check-out', icon: UserX, label: 'Check-Out', roles: ['receptionist', 'hotel_manager'] },
    { path: '/reception/reservations', icon: Calendar, label: 'Reservations', roles: ['receptionist', 'hotel_manager'] },
    { path: '/reception/rooms', icon: Home, label: 'Rooms', roles: ['receptionist', 'hotel_manager'] },
    { path: '/housekeeping/rooms', icon: Sparkles, label: 'Housekeeping', roles: ['housekeeping', 'hotel_manager'] },
    { path: '/housekeeping/tasks', icon: Sparkles, label: 'Tasks', roles: ['housekeeping', 'hotel_manager'] },
    { path: '/accounting/payments', icon: DollarSign, label: 'Payments', roles: ['accountant', 'hotel_manager'] },
    { path: '/accounting/reports', icon: FileText, label: 'Reports', roles: ['accountant', 'hotel_manager'] },
    { path: '/reports', icon: FileText, label: 'Analytics', roles: ['all'] },
  ]

  const filteredMenuItems = menuItems.filter(item => {
    if (item.roles.includes('all')) return true
    return item.roles.includes(user?.role)
  })

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar toggle */}
      <div className="lg:hidden fixed top-0 left-0 right-0 bg-white border-b z-40 p-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-primary-600">Hotel Management</h1>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg hover:bg-gray-100"
        >
          {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-white border-r transform transition-transform duration-300 z-30 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-full flex flex-col">
          <div className="p-6 border-b">
            <h1 className="text-2xl font-bold text-primary-600">Hotel Management</h1>
            <p className="text-sm text-gray-600 mt-1">{user?.fullName || user?.email}</p>
            <p className="text-xs text-gray-500 mt-1 capitalize">{user?.role?.replace('_', ' ')}</p>
          </div>

          <nav className="flex-1 overflow-y-auto p-4">
            <ul className="space-y-2">
              {filteredMenuItems.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                        isActive(item.path)
                          ? 'bg-primary-50 text-primary-700 font-medium'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="p-4 border-t space-y-2">
            <Link
              to="/profile"
              className="flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              <User className="w-5 h-5" />
              <span>Profile</span>
            </Link>
            <button
              onClick={handleLogout}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <main className="lg:ml-64 pt-16 lg:pt-0">
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

