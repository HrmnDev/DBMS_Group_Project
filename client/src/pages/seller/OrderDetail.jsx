import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import SellerLayout from './SellerLayout'
import { getSellerOrder, updateOrderStatus } from '../../services/api'
import { useToast } from '../../context/ToastContext'

export default function SellerOrderDetail() {
  const { id } = useParams()
  const toast = useToast()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [tracking, setTracking] = useState('')

  useEffect(() => {
    getSellerOrder(id).then(r => setOrder(r.data.data)).catch(() => navigate('/seller/orders'))
  }, [id])

  const STATUS_FLOW = { placed: 'confirmed', confirmed: 'shipped', shipped: 'delivered' }

  const advance = async () => {
    const next = STATUS_FLOW[order.status]
    if (!next) return
    try {
      const payload = { status: next }
      if (next === 'shipped') {
        if (!tracking.trim()) { toast('Enter tracking number', 'error'); return }
        payload.tracking_no = tracking
      }
      await updateOrderStatus(id, payload)
      toast(`Marked as ${next}`, 'success')
      getSellerOrder(id).then(r => setOrder(r.data.data))
    } catch (err) { toast(err.response?.data?.error || 'Error', 'error') }
  }

  if (!order) return <SellerLayout><div className="spinner" /></SellerLayout>

  return (
    <SellerLayout title={`Sub-Order #${order.id}`}>
      <button className="btn btn-secondary btn-sm mb-6" onClick={() => navigate('/seller/orders')}>← Back</button>
      <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--sp-6)',marginBottom:'var(--sp-6)' }}>
        <div className="card">
          <div className="font-semibold mb-3">Shipping To</div>
          <div className="text-sm">{order.ship_name}</div>
          <div className="text-sm text-muted">{order.address_line1}{order.address_line2?`, ${order.address_line2}`:''}</div>
          <div className="text-sm text-muted">{order.city}, {order.state} – {order.pincode}</div>
          <div className="text-sm text-muted">{order.ship_phone}</div>
        </div>
        <div className="card">
          <div className="font-semibold mb-3">Buyer Info</div>
          <div className="text-sm">{order.buyer_name}</div>
          <div className="text-sm text-muted">{order.buyer_phone}</div>
          <div className="text-sm text-muted">Payment: {order.payment_method?.replace(/_/g,' ')}</div>
          <div className="text-sm text-muted">Placed: {new Date(order.placed_at).toLocaleDateString('en-IN')}</div>
        </div>
      </div>

      <div className="card mb-6">
        <h3 className="font-bold mb-4">Items</h3>
        {order.items?.map(item => (
          <div key={item.id} style={{ display:'flex',gap:'var(--sp-3)',alignItems:'center',borderBottom:'1px solid var(--clr-border)',paddingBottom:'var(--sp-3)',marginBottom:'var(--sp-3)' }}>
            <img src={item.image||'https://via.placeholder.com/60/1a2234/6366f1?text=P'} alt="" style={{ width:60,height:60,objectFit:'cover',borderRadius:'var(--r-md)' }} onError={e=>{e.target.src='https://via.placeholder.com/60/1a2234/6366f1?text=P'}}/>
            <div style={{ flex:1 }}>
              <div className="font-semibold text-sm">{item.product_title}</div>
              <div className="text-xs text-muted">Qty: {item.quantity} × ₹{Number(item.unit_price).toLocaleString('en-IN')}</div>
            </div>
            <div className="font-bold">₹{Number(item.quantity*item.unit_price).toLocaleString('en-IN')}</div>
          </div>
        ))}
        <div className="flex justify-between font-bold text-lg">
          <span>Subtotal</span>
          <span style={{ color:'var(--clr-primary)' }}>₹{Number(order.subtotal).toLocaleString('en-IN')}</span>
        </div>
      </div>

      <div className="card">
        <h3 className="font-bold mb-4">Update Status</h3>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-muted text-sm">Current:</span>
          <span className="badge badge-info">{order.status}</span>
        </div>
        {order.tracking_no && <div className="alert alert-info text-sm mb-3">📦 Tracking: {order.tracking_no}</div>}
        {order.status === 'confirmed' && (
          <div className="form-group mb-4" style={{ maxWidth:360 }}>
            <label className="form-label">Tracking Number</label>
            <input className="form-input" placeholder="e.g. DTDC123456" value={tracking} onChange={e=>setTracking(e.target.value)} />
          </div>
        )}
        {STATUS_FLOW[order.status] && (
          <button className="btn btn-primary" onClick={advance}>Mark as {STATUS_FLOW[order.status]} →</button>
        )}
      </div>
    </SellerLayout>
  )
}
