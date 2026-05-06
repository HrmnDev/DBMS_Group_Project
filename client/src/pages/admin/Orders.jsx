import { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import { getAdminOrders } from '../../services/api'

export default function AdminOrders() {
  const [orders, setOrders]   = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus]   = useState('')

  useEffect(() => {
    const params = status ? { status } : {}
    getAdminOrders(params).then(r => setOrders(r.data.data)).catch(() => {}).finally(() => setLoading(false))
  }, [status])

  const statusBadge = s => ({ placed:'badge-primary',confirmed:'badge-info',shipped:'badge-warning',delivered:'badge-success',cancelled:'badge-danger',returned:'badge-danger' }[s]||'badge-default')

  return (
    <AdminLayout title="All Orders">
      <div className="flex gap-2 mb-6 flex-wrap">
        {['','placed','confirmed','shipped','delivered','cancelled'].map(s => (
          <button key={s} className={`btn btn-sm ${status===s?'btn-primary':'btn-secondary'}`} onClick={()=>setStatus(s)}>
            {s||'All'}
          </button>
        ))}
      </div>
      {loading ? <div className="spinner" /> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Order #</th><th>Buyer</th><th>Total</th><th>Status</th><th>Payment</th><th>Location</th><th>Date</th></tr></thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td className="font-bold">#{o.id}</td>
                  <td>{o.buyer_name}</td>
                  <td className="font-semibold">₹{Number(o.grand_total).toLocaleString('en-IN')}</td>
                  <td><span className={`badge ${statusBadge(o.status)}`}>{o.status}</span></td>
                  <td><span className={`badge ${o.payment_status==='paid'?'badge-success':o.payment_status==='refunded'?'badge-info':'badge-warning'}`}>{o.payment_status}</span></td>
                  <td className="text-sm text-muted">{o.city}, {o.state}</td>
                  <td className="text-sm text-muted">{new Date(o.placed_at).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  )
}
