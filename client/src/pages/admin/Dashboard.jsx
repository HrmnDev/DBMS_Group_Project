import { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import { getAdminStats } from '../../services/api'

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getAdminStats().then(r => setData(r.data.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <AdminLayout title="Admin Dashboard"><div className="spinner" /></AdminLayout>

  const s = data?.summary || {}

  return (
    <AdminLayout title="Admin Dashboard">
      {/* Platform Stats */}
      <div className="grid grid-3 mb-8">
        {[
          { label: 'Total Buyers',    value: s.total_buyers    || 0 },
          { label: 'Total Sellers',   value: s.total_sellers   || 0 },
          { label: 'Active Products', value: s.active_products || 0 },
          { label: 'Total Orders',    value: s.total_orders    || 0 },
          { label: 'Gross GMV',       value: `₹${Number(s.total_gmv || 0).toLocaleString('en-IN')}` },
          { label: 'Commission Earned', value: `₹${Number(s.total_commission_earned || 0).toLocaleString('en-IN')}` },
        ].map(stat => (
          <div key={stat.label} className="stat-card">
            <div className="stat-label">{stat.label}</div>
            <div className="stat-value" style={{ fontSize: 'var(--fs-2xl)' }}>{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-2 gap-6">
        {/* Top Sellers */}
        <div className="card">
          <h2 className="font-bold text-lg mb-4">Top Sellers by Revenue</h2>
          {!data?.top_sellers?.length ? <p className="text-muted text-sm">No data yet.</p> : (
            <div style={{ display:'flex',flexDirection:'column',gap:'var(--sp-3)' }}>
              {data.top_sellers.map((sel, i) => (
                <div key={sel.seller_id} className="flex items-center gap-3">
                  <div style={{ width:28,height:28,borderRadius:'50%',background:'var(--clr-primary)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:'var(--fs-xs)' }}>{i+1}</div>
                  <div style={{ flex:1 }}>
                    <div className="font-semibold text-sm">{sel.business_name}</div>
                    <div className="text-xs text-muted">{sel.total_sub_orders} orders</div>
                  </div>
                  <div className="font-bold text-sm" style={{ color:'var(--clr-success)' }}>₹{Number(sel.total_gross_sales).toLocaleString('en-IN')}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Products */}
        <div className="card">
          <h2 className="font-bold text-lg mb-4">Top Products by Sales</h2>
          {!data?.top_products?.length ? <p className="text-muted text-sm">No data yet.</p> : (
            <div style={{ display:'flex',flexDirection:'column',gap:'var(--sp-3)' }}>
              {data.top_products.map((prod, i) => (
                <div key={prod.id} className="flex items-center gap-3">
                  <div style={{ width:28,height:28,borderRadius:'50%',background:'var(--clr-accent)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:'var(--fs-xs)' }}>{i+1}</div>
                  <div style={{ flex:1 }}>
                    <div className="font-semibold text-sm" style={{ overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:180 }}>{prod.title}</div>
                    <div className="text-xs text-muted">{prod.units_sold} units sold</div>
                  </div>
                  <div className="font-bold text-sm" style={{ color:'var(--clr-success)' }}>₹{Number(prod.revenue).toLocaleString('en-IN')}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
