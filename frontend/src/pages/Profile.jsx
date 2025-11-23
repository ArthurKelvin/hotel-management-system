import { useAuth } from '../contexts/AuthContext'
import { format } from 'date-fns'

export default function Profile() {
  const { user } = useAuth()

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Profile</h1>

      <div className="card max-w-2xl">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name
            </label>
            <p className="text-gray-900">{user?.fullName || user?.full_name}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <p className="text-gray-900">{user?.email}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <p className="text-gray-900 capitalize">{user?.role?.replace('_', ' ')}</p>
          </div>

          {user?.last_login && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Last Login
              </label>
              <p className="text-gray-900">
                {format(new Date(user.last_login), 'MMM dd, yyyy HH:mm')}
              </p>
            </div>
          )}

          {user?.created_at && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Account Created
              </label>
              <p className="text-gray-900">
                {format(new Date(user.created_at), 'MMM dd, yyyy')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

