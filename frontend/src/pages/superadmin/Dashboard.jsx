import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import { Activity, Users, Database, AlertCircle } from 'lucide-react'

export default function SuperAdminDashboard() {
  const { data: health, isLoading } = useQuery({
    queryKey: ['system-health'],
    queryFn: async () => {
      const res = await api.get('/super-admin/health')
      return res.data
    }
  })

  if (isLoading) {
    return <div className="text-center py-12">Loading system health...</div>
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Super Admin Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Database Status</p>
              <p className="text-2xl font-bold text-green-600">Connected</p>
            </div>
            <Database className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Active Users</p>
              <p className="text-2xl font-bold text-blue-600">
                {health?.users?.reduce((sum, u) => sum + parseInt(u.count || 0), 0) || 0}
              </p>
            </div>
            <Users className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Database Size</p>
              <p className="text-2xl font-bold text-purple-600">
                {health?.storage?.database || 'N/A'}
              </p>
            </div>
            <Activity className="w-8 h-8 text-purple-500" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Errors (24h)</p>
              <p className="text-2xl font-bold text-red-600">
                {health?.errors?.last24Hours || 0}
              </p>
            </div>
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold mb-4">User Statistics by Role</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {health?.users?.map((userStat) => (
            <div key={userStat.role} className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 capitalize mb-1">
                {userStat.role.replace('_', ' ')}
              </p>
              <p className="text-2xl font-bold text-primary-600">{userStat.count}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

