import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../services/api'

export default function HousekeepingRooms() {
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [newStatus, setNewStatus] = useState('')
  const queryClient = useQueryClient()

  const { data: rooms, isLoading } = useQuery({
    queryKey: ['housekeeping-rooms'],
    queryFn: async () => {
      const res = await api.get('/housekeeping/rooms')
      return res.data.rooms || []
    }
  })

  const updateStatusMutation = useMutation({
    mutationFn: async ({ roomId, status }) => {
      const res = await api.put(`/housekeeping/rooms/${roomId}/status`, { status })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['housekeeping-rooms'])
      setSelectedRoom(null)
      setNewStatus('')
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

  const handleStatusUpdate = () => {
    if (selectedRoom && newStatus) {
      updateStatusMutation.mutate({ roomId: selectedRoom.id, status: newStatus })
    }
  }

  if (isLoading) {
    return <div className="text-center py-12">Loading rooms...</div>
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Housekeeping - Rooms</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="card">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rooms?.map((room) => (
                <div
                  key={room.id}
                  onClick={() => {
                    setSelectedRoom(room)
                    setNewStatus(room.status)
                  }}
                  className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                    selectedRoom?.id === room.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-primary-300'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-semibold text-lg">Room {room.room_number}</p>
                      <p className="text-sm text-gray-600">{room.category_name}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(room.status)}`}>
                      {room.status}
                    </span>
                  </div>
                  {room.first_name && (
                    <p className="text-sm text-gray-600 mt-2">
                      Guest: {room.first_name} {room.last_name}
                    </p>
                  )}
                </div>
              ))}

              {(!rooms || rooms.length === 0) && (
                <div className="col-span-2 text-center py-8 text-gray-500">
                  No rooms found
                </div>
              )}
            </div>
          </div>
        </div>

        {selectedRoom && (
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Update Room Status</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Room Number
                </label>
                <p className="text-gray-900">{selectedRoom.room_number}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Status
                </label>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedRoom.status)}`}>
                  {selectedRoom.status}
                </span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  New Status *
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="input"
                >
                  <option value="available">Available</option>
                  <option value="occupied">Occupied</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="dirty">Dirty</option>
                  <option value="cleaning">Cleaning</option>
                </select>
              </div>

              <button
                onClick={handleStatusUpdate}
                disabled={updateStatusMutation.isLoading || !newStatus || newStatus === selectedRoom.status}
                className="w-full btn btn-primary"
              >
                {updateStatusMutation.isLoading ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

