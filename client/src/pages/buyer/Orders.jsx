import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import { getOrders } from '../../services/api'

const statusColors = {
  placed: 'badge-primary', confirmed: 'badge-info', partially_shipped: 'badge-warning',
  shipped: 'badge-warning', delivered: 'badge-success', cancelled: 'badge-danger', returned: 'badge-danger'
}

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    getOrders().then(r => setOrders(r.data.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <Navbar />
      <div className="container" style={{ paddingTop: 'var(--sp-8)', paddingBottom: 'var(--sp-16)' }}>
        <h1 className="page-title">My Orders</h1>
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📦</div>
            <h3>No orders yet</h3>
            <p className="mb-6">Start shopping to place your first order</p>
            <button className="btn btn-primary" onClick={() => navigate('/')}>Browse Products</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
            {orders.map(o => (
              <div
                key={o.id}
                className="card"
                style={{ cursor: 'pointer', transition: 'border-color 0.2s' }}
                onClick={() => navigate(`/orders/${o.id}`)}
              >
                <div className="flex justify-between items-center flex-wrap gap-3">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-bold">Order #{o.id}</span>
                      <span className={`badge ${statusColors[o.status] || 'badge-default'}`}>{o.status}</span>
                      <span className={`badge ${o.payment_status === 'paid' ? 'badge-success' : o.payment_status === 'refunded' ? 'badge-info' : 'badge-warning'}`}>
                        {o.payment_status}
                      </span>
                    </div>
                    <div className="text-sm text-muted">
                      {o.item_count} item{o.item_count !== 1 ? 's' : ''} • {o.city}, {o.state} •{' '}
                      {new Date(o.placed_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, color: 'var(--clr-primary)' }}>
                      ₹{Number(o.grand_total).toLocaleString('en-IN')}
                    </div>
                    <div className="text-xs text-muted">{o.payment_method.replace('_', ' ')}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
