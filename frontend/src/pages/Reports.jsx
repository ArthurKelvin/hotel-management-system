import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'

export default function Reports() {
  const [reportType, setReportType] = useState('occupancy')
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0])
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0])

  const { data: occupancyData } = useQuery({
    queryKey: ['occupancy-report', startDate, endDate],
    queryFn: async () => {
      const res = await api.get('/reports/occupancy', {
        params: { startDate, endDate }
      })
      return res.data.occupancy || []
    },
    enabled: reportType === 'occupancy'
  })

  const { data: revenueData } = useQuery({
    queryKey: ['revenue-report', startDate, endDate],
    queryFn: async () => {
      const res = await api.get('/reports/revenue', {
        params: { startDate, endDate }
      })
      return res.data.revenue || []
    },
    enabled: reportType === 'revenue'
  })

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Reports & Analytics</h1>

      <div className="card mb-6">
        <div className="flex space-x-4 mb-4">
          <button
            onClick={() => setReportType('occupancy')}
            className={`btn ${reportType === 'occupancy' ? 'btn-primary' : 'btn-secondary'}`}
          >
            Occupancy Report
          </button>
          <button
            onClick={() => setReportType('revenue')}
            className={`btn ${reportType === 'revenue' ? 'btn-primary' : 'btn-secondary'}`}
          >
            Revenue Report
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input"
            />
          </div>
        </div>
      </div>

      {reportType === 'occupancy' && (
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Occupancy Report</h2>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Check-Ins</th>
                  <th>Rooms Occupied</th>
                  <th>Total Guests</th>
                </tr>
              </thead>
              <tbody>
                {occupancyData?.map((item, index) => (
                  <tr key={index}>
                    <td>{new Date(item.date).toLocaleDateString()}</td>
                    <td>{item.total_check_ins}</td>
                    <td>{item.rooms_occupied}</td>
                    <td>{item.total_guests}</td>
                  </tr>
                ))}
                {(!occupancyData || occupancyData.length === 0) && (
                  <tr>
                    <td colSpan="4" className="text-center py-8 text-gray-500">
                      No data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {reportType === 'revenue' && (
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Revenue Report</h2>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Total Revenue</th>
                  <th>Transactions</th>
                  <th>Average Transaction</th>
                </tr>
              </thead>
              <tbody>
                {revenueData?.map((item, index) => (
                  <tr key={index}>
                    <td>{new Date(item.period).toLocaleDateString()}</td>
                    <td className="font-semibold">${parseFloat(item.total_revenue || 0).toFixed(2)}</td>
                    <td>{item.transaction_count}</td>
                    <td>${parseFloat(item.average_transaction || 0).toFixed(2)}</td>
                  </tr>
                ))}
                {(!revenueData || revenueData.length === 0) && (
                  <tr>
                    <td colSpan="4" className="text-center py-8 text-gray-500">
                      No data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

