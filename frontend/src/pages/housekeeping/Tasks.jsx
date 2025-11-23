import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import { format } from 'date-fns'

export default function HousekeepingTasks() {
  const { data: tasks, isLoading } = useQuery({
    queryKey: ['housekeeping-tasks'],
    queryFn: async () => {
      const res = await api.get('/housekeeping/tasks')
      return res.data.tasks || []
    }
  })

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      in_progress: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      skipped: 'bg-gray-100 text-gray-800'
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const getPriorityColor = (priority) => {
    const colors = {
      low: 'bg-gray-100 text-gray-800',
      normal: 'bg-blue-100 text-blue-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800'
    }
    return colors[priority] || 'bg-gray-100 text-gray-800'
  }

  if (isLoading) {
    return <div className="text-center py-12">Loading tasks...</div>
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Housekeeping Tasks</h1>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Room</th>
                <th>Task Type</th>
                <th>Assigned To</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {tasks?.map((task) => (
                <tr key={task.id}>
                  <td className="font-semibold">{task.room_number}</td>
                  <td className="capitalize">{task.task_type}</td>
                  <td>{task.assigned_to_name || 'Unassigned'}</td>
                  <td>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
                      {task.priority}
                    </span>
                  </td>
                  <td>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                      {task.status}
                    </span>
                  </td>
                  <td>{format(new Date(task.created_at), 'MMM dd, yyyy HH:mm')}</td>
                </tr>
              ))}

              {(!tasks || tasks.length === 0) && (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-gray-500">
                    No tasks found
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

