import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../services/api'

export default function SuperAdminBranches() {
  const [showCreateModal, setShowCreateModal] = useState(false)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin-branches'],
    queryFn: async () => {
      const res = await api.get('/super-admin/branches')
      return res.data
    }
  })

  const createBranchMutation = useMutation({
    mutationFn: async (branchData) => {
      const res = await api.post('/super-admin/branches', branchData)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['super-admin-branches'])
      setShowCreateModal(false)
    }
  })

  const handleCreateBranch = (e) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    createBranchMutation.mutate({
      name: formData.get('name'),
      address: formData.get('address'),
      phone: formData.get('phone'),
      email: formData.get('email'),
      timezone: formData.get('timezone') || 'UTC',
      currency: formData.get('currency') || 'USD',
      taxRate: parseFloat(formData.get('taxRate') || 0)
    })
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Hotel Branches</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          Create Branch
        </button>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="card max-w-md w-full mx-4">
            <h2 className="text-xl font-semibold mb-4">Create New Branch</h2>
            <form onSubmit={handleCreateBranch} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name *
                </label>
                <input name="name" type="text" className="input" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Address
                </label>
                <textarea name="address" className="input" rows="3" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone
                </label>
                <input name="phone" type="tel" className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input name="email" type="email" className="input" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Currency
                  </label>
                  <input name="currency" type="text" className="input" defaultValue="USD" maxLength={3} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tax Rate (%)
                  </label>
                  <input name="taxRate" type="number" step="0.01" className="input" defaultValue={0} />
                </div>
              </div>
              <div className="flex space-x-4">
                <button type="submit" className="btn btn-primary" disabled={createBranchMutation.isLoading}>
                  {createBranchMutation.isLoading ? 'Creating...' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.branches?.map((branch) => (
            <div key={branch.id} className="p-4 border-2 border-gray-200 rounded-lg">
              <h3 className="font-semibold text-lg mb-2">{branch.name}</h3>
              <p className="text-sm text-gray-600 mb-1">{branch.address}</p>
              <p className="text-sm text-gray-600 mb-1">{branch.phone}</p>
              <p className="text-sm text-gray-600 mb-2">{branch.email}</p>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Currency: {branch.currency}</span>
                <span className="text-gray-600">Tax: {branch.tax_rate}%</span>
              </div>
            </div>
          ))}

          {isLoading && <div className="col-span-3 text-center py-8">Loading...</div>}
          {!isLoading && (!data?.branches || data.branches.length === 0) && (
            <div className="col-span-3 text-center py-8 text-gray-500">No branches found</div>
          )}
        </div>
      </div>
    </div>
  )
}

