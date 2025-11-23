import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import { format } from 'date-fns'

export default function Payments() {
  const { data: payments, isLoading } = useQuery({
    queryKey: ['payments'],
    queryFn: async () => {
      const res = await api.get('/accounting/payments')
      return res.data.payments || []
    }
  })

  if (isLoading) {
    return <div className="text-center py-12">Loading payments...</div>
  }

  const totalAmount = payments?.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0) || 0

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Payments</h1>

      <div className="card mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Total Payments</p>
            <p className="text-3xl font-bold text-primary-600">${totalAmount.toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Guest</th>
                <th>Room</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Type</th>
                <th>Processed By</th>
              </tr>
            </thead>
            <tbody>
              {payments?.map((payment) => (
                <tr key={payment.id}>
                  <td>{format(new Date(payment.created_at), 'MMM dd, yyyy HH:mm')}</td>
                  <td>
                    {payment.first_name} {payment.last_name}
                  </td>
                  <td>{payment.room_number}</td>
                  <td className="font-semibold">${parseFloat(payment.amount).toFixed(2)}</td>
                  <td className="capitalize">{payment.payment_method.replace('_', ' ')}</td>
                  <td className="capitalize">{payment.payment_type || 'N/A'}</td>
                  <td>{payment.processed_by_name || 'N/A'}</td>
                </tr>
              ))}

              {(!payments || payments.length === 0) && (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-gray-500">
                    No payments found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

