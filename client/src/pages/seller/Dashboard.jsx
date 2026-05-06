import { useState, useEffect } from 'react'
import SellerLayout from './SellerLayout'
import { getSellerDashboard } from '../../services/api'

export default function SellerDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getSellerDashboard().then(r => setData(r.data.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <SellerLayout title="Dashboard"><div className="spinner" /></SellerLayout>

  const rev = data?.revenue || {}

  return (
    <SellerLayout title="Dashboard">
      {/* Stats */}
      <div className="grid grid-4 mb-8">
        {[
          { label: 'Total Sub-Orders', value: rev.total_sub_orders || 0 },
          { label: 'Gross Sales', value: `₹${Number(rev.total_gross_sales || 0).toLocaleString('en-IN')}` },
          { label: 'Net Earnings', value: `₹${Number(rev.total_net_earnings || 0).toLocaleString('en-IN')}` },
          { label: 'Pending Payout', value: `₹${Number(rev.pending_payout || 0).toLocaleString('en-IN')}` },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ fontSize: 'var(--fs-2xl)' }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Pending Orders Count */}
      <div className="flex gap-4 mb-6">
        <div className="card flex-1">
          <div className="font-semibold text-muted text-sm mb-1">Active Orders</div>
          <div style={{ fontSize: 'var(--fs-4xl)', fontWeight: 800, color: 'var(--clr-warning)' }}>{data?.pending_orders || 0}</div>
          <div className="text-xs text-muted">Orders awaiting action</div>
        </div>
        <div className="card flex-1">
          <div className="font-semibold text-muted text-sm mb-1">Commission Rate</div>
          <div style={{ fontSize: 'var(--fs-4xl)', fontWeight: 800, color: 'var(--clr-primary)' }}>
            {Number(rev.total_commission_pct || 0).toFixed(0)}%
          </div>
          <div className="text-xs text-muted">Commission on sales</div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="card">
        <h2 className="font-bold text-lg mb-4">Recent Orders</h2>
        {!data?.recent_orders?.length ? (
          <p className="text-muted text-sm">No orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sub-Order</th><th>Items</th><th>Amount</th><th>Status</th><th>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_orders.map(o => (
                  <tr key={o.id}>
                    <td>#{o.id}</td>
                    <td>{o.item_count}</td>
                    <td>₹{Number(o.subtotal).toLocaleString('en-IN')}</td>
                    <td><span className={`badge badge-${o.status === 'delivered' ? 'success' : o.status === 'placed' ? 'primary' : 'info'}`}>{o.status}</span></td>
                    <td>{new Date(o.placed_at).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </SellerLayout>
  )
}
