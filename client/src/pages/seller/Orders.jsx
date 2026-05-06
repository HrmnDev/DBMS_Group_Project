import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import SellerLayout from './SellerLayout'
import { getSellerOrders, updateOrderStatus } from '../../services/api'
import { useToast } from '../../context/ToastContext'

const STATUS_FLOW = { placed: 'confirmed', confirmed: 'shipped', shipped: 'delivered' }

export default function SellerOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter]   = useState('')
  const [tracking, setTracking] = useState({})
  const toast    = useToast()
  const navigate = useNavigate()

  const fetch = () => {
    const params = filter ? { status: filter } : {}
    getSellerOrders(params).then(r => setOrders(r.data.data)).catch(() => {}).finally(() => setLoading(false))
  }
  useEffect(fetch, [filter])

  const advance = async (id, status) => {
    try {
      const nextStatus = STATUS_FLOW[status]
      if (!nextStatus) return
      const payload = { status: nextStatus }
      if (nextStatus === 'shipped') {
        const t = tracking[id]
        if (!t?.trim()) { toast('Enter tracking number first', 'error'); return }
        payload.tracking_no = t
      }
      await updateOrderStatus(id, payload)
      toast(`Order marked as ${nextStatus}`, 'success')
      fetch()
    } catch (err) {
      toast(err.response?.data?.error || 'Error', 'error')
    }
  }

  const statusBadgeClass = s => ({ placed:'badge-primary',confirmed:'badge-info',shipped:'badge-warning',delivered:'badge-success',cancelled:'badge-danger',returned:'badge-danger',return_requested:'badge-warning'}[s]||'badge-default')

  return (
    <SellerLayout title="Orders">
      <div className="flex gap-3 mb-6 flex-wrap">
        {['','placed','confirmed','shipped','delivered','cancelled'].map(s => (
          <button key={s} className={`btn btn-sm ${filter===s?'btn-primary':'btn-secondary'}`} onClick={()=>setFilter(s)}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {loading ? <div className="spinner" /> : orders.length === 0 ? (
        <div className="empty-state"><div className="empty-icon">🛍️</div><p>No orders found.</p></div>
      ) : (
        <div style={{ display:'flex',flexDirection:'column',gap:'var(--sp-4)' }}>
          {orders.map(o => (
            <div key={o.id} className="card">
              <div className="flex justify-between items-start flex-wrap gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-bold">Sub-Order #{o.id}</span>
                    <span className={`badge ${statusBadgeClass(o.status)}`}>{o.status.replace(/_/g,' ')}</span>
                  </div>
                  <div className="text-sm text-muted">
                    {o.buyer_name} • {o.city}, {o.state} •{' '}
                    {new Date(o.placed_at).toLocaleDateString('en-IN')}
                  </div>
                </div>
                <div className="font-bold text-xl" style={{ color:'var(--clr-primary)' }}>
                  ₹{Number(o.subtotal).toLocaleString('en-IN')}
                </div>
              </div>

              {/* Tracking input for confirmed status */}
              {o.status === 'confirmed' && (
                <div className="flex gap-2 mb-3" style={{ maxWidth: 360 }}>
                  <input className="form-input" placeholder="Enter tracking number" value={tracking[o.id]||''} onChange={e=>setTracking(t=>({...t,[o.id]:e.target.value}))} />
                </div>
              )}

              <div className="flex gap-2 flex-wrap">
                {STATUS_FLOW[o.status] && (
                  <button className="btn btn-primary btn-sm" onClick={() => advance(o.id, o.status)}>
                    Mark as {STATUS_FLOW[o.status]} →
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </SellerLayout>
  )
}
