import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../services/api'

export default function SuperAdminSettings() {
  const [newKey, setNewKey] = useState('')
  const [newValue, setNewValue] = useState('')
  const [newType, setNewType] = useState('string')
  const [newDescription, setNewDescription] = useState('')
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin-settings'],
    queryFn: async () => {
      const res = await api.get('/super-admin/settings')
      return res.data
    }
  })

  const updateSettingMutation = useMutation({
    mutationFn: async (settingData) => {
      const res = await api.post('/super-admin/settings', settingData)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['super-admin-settings'])
      setNewKey('')
      setNewValue('')
      setNewDescription('')
    }
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    updateSettingMutation.mutate({
      key: newKey,
      value: newValue,
      type: newType,
      description: newDescription
    })
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">System Settings</h1>

      <div className="card mb-6">
        <h2 className="text-xl font-semibold mb-4">Add/Update Setting</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Setting Key *
              </label>
              <input
                type="text"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                className="input"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Setting Type *
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                className="input"
              >
                <option value="string">String</option>
                <option value="number">Number</option>
                <option value="boolean">Boolean</option>
                <option value="json">JSON</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Setting Value *
            </label>
            <input
              type="text"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              className="input"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="input"
              rows="3"
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={updateSettingMutation.isLoading}
          >
            {updateSettingMutation.isLoading ? 'Saving...' : 'Save Setting'}
          </button>
        </form>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Current Settings</h2>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Key</th>
                <th>Value</th>
                <th>Type</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {data?.settings && Object.entries(data.settings).map(([key, setting]) => (
                <tr key={key}>
                  <td className="font-mono text-sm">{key}</td>
                  <td>{setting.value}</td>
                  <td>{setting.type}</td>
                  <td className="text-sm text-gray-600">{setting.description || '-'}</td>
                </tr>
              ))}
              {isLoading && (
                <tr>
                  <td colSpan="4" className="text-center py-8">Loading...</td>
                </tr>
              )}
              {!isLoading && (!data?.settings || Object.keys(data.settings).length === 0) && (
                <tr>
                  <td colSpan="4" className="text-center py-8 text-gray-500">
                    No settings found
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

