import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import { format } from 'date-fns'

export default function Reservations() {
  const { data: reservations, isLoading } = useQuery({
    queryKey: ['reservations'],
    queryFn: async () => {
      const res = await api.get('/reception/reservations')
      return res.data.reservations || []
    }
  })

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      checked_in: 'bg-green-100 text-green-800',
      checked_out: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800',
      no_show: 'bg-orange-100 text-orange-800'
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  if (isLoading) {
    return <div className="text-center py-12">Loading reservations...</div>
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Reservations</h1>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Guest Name</th>
                <th>Room</th>
                <th>Check-In</th>
                <th>Check-Out</th>
                <th>Status</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {reservations?.map((reservation) => (
                <tr key={reservation.id}>
                  <td>
                    {reservation.first_name} {reservation.last_name}
                  </td>
                  <td>{reservation.room_number || 'N/A'}</td>
                  <td>{format(new Date(reservation.check_in_date), 'MMM dd, yyyy')}</td>
                  <td>{format(new Date(reservation.check_out_date), 'MMM dd, yyyy')}</td>
                  <td>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(reservation.status)}`}>
                      {reservation.status}
                    </span>
                  </td>
                  <td>${parseFloat(reservation.total_amount).toFixed(2)}</td>
                </tr>
              ))}

              {(!reservations || reservations.length === 0) && (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-gray-500">
                    No reservations found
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

