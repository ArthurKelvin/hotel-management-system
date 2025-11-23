import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import { Home, Users, DollarSign, Calendar } from 'lucide-react'

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      // Fetch active bookings count
      const bookingsRes = await api.get('/reception/bookings/active')
      const bookings = bookingsRes.data.bookings || []
      
      // Fetch rooms
      const roomsRes = await api.get('/reception/rooms')
      const rooms = roomsRes.data.rooms || []
      
      // Calculate stats
      const occupiedRooms = rooms.filter(r => r.status === 'occupied').length
      const availableRooms = rooms.filter(r => r.status === 'available').length
      const totalRevenue = bookings.reduce((sum, b) => sum + parseFloat(b.total_amount || 0), 0)
      
      return {
        activeBookings: bookings.length,
        occupiedRooms,
        availableRooms,
        totalRooms: rooms.length,
        totalRevenue
      }
    }
  })

  if (isLoading) {
    return <div className="text-center py-12">Loading dashboard...</div>
  }

  const statCards = [
    {
      title: 'Active Bookings',
      value: stats?.activeBookings || 0,
      icon: Users,
      color: 'bg-blue-500'
    },
    {
      title: 'Occupied Rooms',
      value: `${stats?.occupiedRooms || 0} / ${stats?.totalRooms || 0}`,
      icon: Home,
      color: 'bg-green-500'
    },
    {
      title: 'Available Rooms',
      value: stats?.availableRooms || 0,
      icon: Home,
      color: 'bg-yellow-500'
    },
    {
      title: 'Today\'s Revenue',
      value: `$${stats?.totalRevenue?.toFixed(2) || '0.00'}`,
      icon: DollarSign,
      color: 'bg-purple-500'
    }
  ]

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, index) => {
          const Icon = stat.icon
          return (
            <div key={index} className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a href="/reception/check-in" className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-center">
            <Users className="w-8 h-8 mx-auto mb-2 text-primary-600" />
            <p className="font-medium">Check-In Guest</p>
          </a>
          <a href="/reception/check-out" className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-center">
            <Users className="w-8 h-8 mx-auto mb-2 text-primary-600" />
            <p className="font-medium">Check-Out Guest</p>
          </a>
          <a href="/reception/reservations" className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-center">
            <Calendar className="w-8 h-8 mx-auto mb-2 text-primary-600" />
            <p className="font-medium">View Reservations</p>
          </a>
        </div>
      </div>
    </div>
  )
}

