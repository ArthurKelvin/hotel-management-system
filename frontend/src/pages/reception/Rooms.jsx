import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'

export default function Rooms() {
  const { data: rooms, isLoading } = useQuery({
    queryKey: ['rooms'],
    queryFn: async () => {
      const res = await api.get('/reception/rooms')
      return res.data.rooms || []
    }
  })

  const getStatusColor = (status) => {
    const colors = {
      available: 'bg-green-100 text-green-800',
      occupied: 'bg-blue-100 text-blue-800',
      maintenance: 'bg-red-100 text-red-800',
      dirty: 'bg-yellow-100 text-yellow-800',
      cleaning: 'bg-purple-100 text-purple-800'
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  if (isLoading) {
    return <div className="text-center py-12">Loading rooms...</div>
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Rooms</h1>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Room Number</th>
                <th>Category</th>
                <th>Status</th>
                <th>Floor</th>
                <th>Current Rate</th>
              </tr>
            </thead>
            <tbody>
              {rooms?.map((room) => (
                <tr key={room.id}>
                  <td className="font-semibold">{room.room_number}</td>
                  <td>{room.category_name || 'N/A'}</td>
                  <td>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(room.status)}`}>
                      {room.status}
                    </span>
                  </td>
                  <td>{room.floor || 'N/A'}</td>
                  <td>${room.current_rate || room.category_rate || '0.00'}</td>
                </tr>
              ))}

              {(!rooms || rooms.length === 0) && (
                <tr>
                  <td colSpan="5" className="text-center py-8 text-gray-500">
                    No rooms found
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

