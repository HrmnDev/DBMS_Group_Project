import { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import { getAdminUsers, updateUserStatus } from '../../services/api'
import { useToast } from '../../context/ToastContext'

const STATUS_ACTIONS = {
  active:    ['suspended','banned'],
  pending:   ['active','banned'],
  suspended: ['active','banned'],
  banned:    ['active'],
}

export default function AdminUsers() {
  const [users, setUsers]     = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ role: '', status: '' })
  const toast = useToast()

  const fetch = () => {
    const params = Object.fromEntries(Object.entries(filters).filter(([,v])=>v))
    getAdminUsers(params).then(r => setUsers(r.data.data)).catch(() => {}).finally(() => setLoading(false))
  }
  useEffect(fetch, [filters])

  const changeStatus = async (id, status) => {
    try {
      await updateUserStatus(id, status)
      toast(`User ${status}`, 'success')
      fetch()
    } catch (err) { toast('Error', 'error') }
  }

  const statusBadge = s => ({ active:'badge-success',pending:'badge-warning',suspended:'badge-warning',banned:'badge-danger' }[s]||'badge-default')

  return (
    <AdminLayout title="User Management">
      <div className="flex gap-3 mb-6 flex-wrap">
        <select className="form-select" style={{ maxWidth:160 }} value={filters.role} onChange={e=>setFilters(f=>({...f,role:e.target.value}))}>
          <option value="">All Roles</option>
          <option value="buyer">Buyers</option>
          <option value="seller">Sellers</option>
        </select>
        <select className="form-select" style={{ maxWidth:160 }} value={filters.status} onChange={e=>setFilters(f=>({...f,status:e.target.value}))}>
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
          <option value="banned">Banned</option>
        </select>
      </div>

      {loading ? <div className="spinner" /> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Business</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td className="font-semibold">{u.full_name}</td>
                  <td className="text-muted text-sm">{u.email}</td>
                  <td><span className={`badge ${u.role==='seller'?'badge-primary':'badge-info'}`}>{u.role}</span></td>
                  <td className="text-sm text-muted">{u.business_name || '—'}</td>
                  <td><span className={`badge ${statusBadge(u.status)}`}>{u.status}</span></td>
                  <td className="text-sm text-muted">{new Date(u.created_at).toLocaleDateString('en-IN')}</td>
                  <td>
                    <div className="flex gap-1 flex-wrap">
                      {(STATUS_ACTIONS[u.status]||[]).map(action => (
                        <button key={action} className={`btn btn-sm ${action==='active'?'btn-success':action==='banned'?'btn-danger':'btn-secondary'}`}
                          onClick={() => changeStatus(u.id, action)}>
                          {action.charAt(0).toUpperCase()+action.slice(1)}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  )
}
