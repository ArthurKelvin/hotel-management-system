import { useState } from 'react'
import { useForm } from 'react-hook-form'
import api from '../../services/api'
import { useNavigate } from 'react-router-dom'

export default function CheckIn() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm()

  const onSubmit = async (data) => {
    setLoading(true)
    setError('')
    setSuccess(false)

    try {
      // First create guest
      const guestRes = await api.post('/reception/guests', {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        nationality: data.nationality,
        idType: data.idType,
        idNumber: data.idNumber
      })

      // Then create booking
      const bookingRes = await api.post('/reception/check-in', {
        guestId: guestRes.data.guest.id,
        roomId: data.roomId,
        checkInDate: data.checkInDate,
        checkOutDate: data.checkOutDate,
        numberOfGuests: parseInt(data.numberOfGuests),
        baseRate: parseFloat(data.baseRate),
        totalAmount: parseFloat(data.totalAmount),
        paymentMethod: data.paymentMethod,
        depositAmount: parseFloat(data.depositAmount || 0)
      })

      setSuccess(true)
      setTimeout(() => {
        navigate('/reception/rooms')
      }, 2000)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to check-in guest')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Guest Check-In</h1>

      <div className="card max-w-2xl">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
            Guest checked in successfully! Redirecting...
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                First Name *
              </label>
              <input
                {...register('firstName', { required: true })}
                className="input"
                type="text"
              />
              {errors.firstName && <p className="text-red-500 text-xs mt-1">Required</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Last Name *
              </label>
              <input
                {...register('lastName', { required: true })}
                className="input"
                type="text"
              />
              {errors.lastName && <p className="text-red-500 text-xs mt-1">Required</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                {...register('email')}
                className="input"
                type="email"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone *
              </label>
              <input
                {...register('phone', { required: true })}
                className="input"
                type="tel"
              />
              {errors.phone && <p className="text-red-500 text-xs mt-1">Required</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Room ID *
              </label>
              <input
                {...register('roomId', { required: true })}
                className="input"
                type="text"
                placeholder="Enter room UUID"
              />
              {errors.roomId && <p className="text-red-500 text-xs mt-1">Required</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Number of Guests *
              </label>
              <input
                {...register('numberOfGuests', { required: true, min: 1 })}
                className="input"
                type="number"
                defaultValue={1}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Check-In Date *
              </label>
              <input
                {...register('checkInDate', { required: true })}
                className="input"
                type="date"
                defaultValue={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Check-Out Date *
              </label>
              <input
                {...register('checkOutDate', { required: true })}
                className="input"
                type="date"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Base Rate *
              </label>
              <input
                {...register('baseRate', { required: true, min: 0 })}
                className="input"
                type="number"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Total Amount *
              </label>
              <input
                {...register('totalAmount', { required: true, min: 0 })}
                className="input"
                type="number"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Payment Method *
              </label>
              <select {...register('paymentMethod', { required: true })} className="input">
                <option value="">Select...</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="mobile_money">Mobile Money</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Deposit Amount
              </label>
              <input
                {...register('depositAmount')}
                className="input"
                type="number"
                step="0.01"
                defaultValue={0}
              />
            </div>
          </div>

          <div className="flex space-x-4">
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
            >
              {loading ? 'Processing...' : 'Check-In Guest'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/reception/rooms')}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

