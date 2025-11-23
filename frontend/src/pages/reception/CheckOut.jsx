import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import { format } from 'date-fns'

export default function CheckOut() {
  const [selectedBooking, setSelectedBooking] = useState(null)
  const [finalAmount, setFinalAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const { data, refetch } = useQuery({
    queryKey: ['active-bookings'],
    queryFn: async () => {
      const res = await api.get('/reception/bookings/active')
      return res.data.bookings || []
    }
  })

  const handleCheckOut = async () => {
    if (!selectedBooking) {
      setError('Please select a booking')
      return
    }

    setLoading(true)
    setError('')
    setSuccess(false)

    try {
      await api.post(`/reception/check-out/${selectedBooking.id}`, {
        finalAmount: parseFloat(finalAmount) || selectedBooking.total_amount,
        paymentMethod,
        notes: 'Check-out completed'
      })

      setSuccess(true)
      setSelectedBooking(null)
      setFinalAmount('')
      refetch()
      
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to check-out guest')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Guest Check-Out</h1>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          Guest checked out successfully!
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Active Bookings</h2>
          <div className="space-y-3">
            {data?.map((booking) => (
              <div
                key={booking.id}
                onClick={() => {
                  setSelectedBooking(booking)
                  setFinalAmount(booking.total_amount)
                }}
                className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                  selectedBooking?.id === booking.id
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-primary-300'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold">
                      {booking.first_name} {booking.last_name}
                    </p>
                    <p className="text-sm text-gray-600">Room: {booking.room_number}</p>
                    <p className="text-sm text-gray-600">
                      Check-in: {format(new Date(booking.check_in_date), 'MMM dd, yyyy')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-primary-600">
                      ${parseFloat(booking.total_amount).toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-500">Balance</p>
                  </div>
                </div>
              </div>
            ))}

            {(!data || data.length === 0) && (
              <p className="text-gray-500 text-center py-8">No active bookings</p>
            )}
          </div>
        </div>

        {selectedBooking && (
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Check-Out Details</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Guest Name
                </label>
                <p className="text-gray-900">
                  {selectedBooking.first_name} {selectedBooking.last_name}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Room Number
                </label>
                <p className="text-gray-900">{selectedBooking.room_number}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Total Amount
                </label>
                <p className="text-gray-900 font-semibold">
                  ${parseFloat(selectedBooking.total_amount).toFixed(2)}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Final Amount *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={finalAmount}
                  onChange={(e) => setFinalAmount(e.target.value)}
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="input"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>

              <button
                onClick={handleCheckOut}
                disabled={loading}
                className="w-full btn btn-primary"
              >
                {loading ? 'Processing...' : 'Complete Check-Out'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

