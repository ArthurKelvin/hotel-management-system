import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import { format } from 'date-fns'

export default function SuperAdminAuditLogs() {
  const [filters, setFilters] = useState({
    userId: '',
    action: '',
    startDate: '',
    endDate: ''
  })
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin-audit-logs', filters, page],
    queryFn: async () => {
      const res = await api.get('/super-admin/audit-logs', {
        params: {
          ...filters,
          page,
          limit: 50
        }
      })
      return res.data
    }
  })

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1)
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Audit Logs</h1>

      <div className="card mb-6">
        <h2 className="text-xl font-semibold mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              User ID
            </label>
            <input
              type="text"
              value={filters.userId}
              onChange={(e) => handleFilterChange('userId', e.target.value)}
              className="input"
              placeholder="Filter by user ID"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Action
            </label>
            <input
              type="text"
              value={filters.action}
              onChange={(e) => handleFilterChange('action', e.target.value)}
              className="input"
              placeholder="Filter by action"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className="input"
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Action</th>
                <th>Entity Type</th>
                <th>IP Address</th>
              </tr>
            </thead>
            <tbody>
              {data?.logs?.map((log) => (
                <tr key={log.id}>
                  <td>{format(new Date(log.created_at), 'MMM dd, yyyy HH:mm:ss')}</td>
                  <td>
                    {log.user_email || log.user_name || 'System'}
                  </td>
                  <td className="font-mono text-sm">{log.action}</td>
                  <td>{log.entity_type || '-'}</td>
                  <td className="font-mono text-xs">{log.ip_address || '-'}</td>
                </tr>
              ))}

              {isLoading && (
                <tr>
                  <td colSpan="5" className="text-center py-8">Loading...</td>
                </tr>
              )}

              {!isLoading && (!data?.logs || data.logs.length === 0) && (
                <tr>
                  <td colSpan="5" className="text-center py-8 text-gray-500">
                    No audit logs found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {data?.pagination && (
          <div className="mt-4 flex justify-between items-center">
            <p className="text-sm text-gray-600">
              Page {data.pagination.page} of {Math.ceil(data.pagination.total / data.pagination.limit)}
            </p>
            <div className="flex space-x-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn btn-secondary"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page >= Math.ceil(data.pagination.total / data.pagination.limit)}
                className="btn btn-secondary"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

