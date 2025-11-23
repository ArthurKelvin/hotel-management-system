import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import { format } from 'date-fns'

export default function AccountingReports() {
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0])
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0])

  const { data: dailyReport } = useQuery({
    queryKey: ['daily-report', startDate],
    queryFn: async () => {
      const res = await api.get('/accounting/reports/daily', {
        params: { date: startDate }
      })
      return res.data
    }
  })

  const handleExport = async (type) => {
    try {
      const res = await api.get(`/reports/export/${type}`, {
        params: { startDate, endDate },
        responseType: 'blob'
      })
      
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${type}-${Date.now()}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      console.error('Export error:', error)
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Accounting Reports</h1>

      <div className="card mb-6">
        <h2 className="text-xl font-semibold mb-4">Daily Sales Report</h2>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input max-w-xs"
          />
        </div>

        {dailyReport?.summary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-blue-600">
                ${parseFloat(dailyReport.summary.total_revenue || 0).toFixed(2)}
              </p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <p className="text-sm text-gray-600">Cash</p>
              <p className="text-2xl font-bold text-green-600">
                ${parseFloat(dailyReport.summary.cash_revenue || 0).toFixed(2)}
              </p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg">
              <p className="text-sm text-gray-600">Card</p>
              <p className="text-2xl font-bold text-purple-600">
                ${parseFloat(dailyReport.summary.card_revenue || 0).toFixed(2)}
              </p>
            </div>
            <div className="p-4 bg-orange-50 rounded-lg">
              <p className="text-sm text-gray-600">Transactions</p>
              <p className="text-2xl font-bold text-orange-600">
                {dailyReport.summary.total_transactions || 0}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Export Reports</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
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

        <div className="flex space-x-4">
          <button
            onClick={() => handleExport('revenue')}
            className="btn btn-primary"
          >
            Export Revenue Report
          </button>
          <button
            onClick={() => handleExport('occupancy')}
            className="btn btn-secondary"
          >
            Export Occupancy Report
          </button>
        </div>
      </div>
    </div>
  )
}

