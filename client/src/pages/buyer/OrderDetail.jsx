import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import StarRating from '../../components/StarRating'
import { getOrder, cancelSubOrder, returnSubOrder, submitReview } from '../../services/api'
import { useToast } from '../../context/ToastContext'

export default function OrderDetail() {
  const { id }   = useParams()
  const toast    = useToast()
  const navigate = useNavigate()
  const [order, setOrder]         = useState(null)
  const [loading, setLoading]     = useState(true)
  const [reviewForm, setReviewForm] = useState(null) // { sub_order_id, product_id, product_title }
  const [review, setReview]       = useState({ rating: 5, title: '', body: '' })
  const [returnForm, setReturnForm] = useState(null)
  const [reason, setReason]       = useState('')

  const fetch = () => {
    getOrder(id).then(r => setOrder(r.data.data)).catch(() => navigate('/orders')).finally(() => setLoading(false))
  }
  useEffect(fetch, [id])

  const doCancel = async subId => {
    try {
      await cancelSubOrder(subId)
      toast('Sub-order cancelled', 'success')
      fetch()
    } catch (err) { toast(err.response?.data?.error || 'Error', 'error') }
  }

  const doReturn = async subId => {
    if (!reason.trim()) { toast('Please enter a reason', 'error'); return }
    try {
      await returnSubOrder(subId, reason)
      toast('Return request submitted', 'success')
      setReturnForm(null); setReason('')
      fetch()
    } catch (err) { toast(err.response?.data?.error || 'Error', 'error') }
  }

  const doReview = async () => {
    try {
      await submitReview({ ...reviewForm, ...review })
      toast('Review submitted! ⭐', 'success')
      setReviewForm(null)
      fetch()
    } catch (err) { toast(err.response?.data?.error || 'Error', 'error') }
  }

  if (loading) return <div><Navbar /><div className="loading-page"><div className="spinner" /></div></div>
  if (!order) return null

  const statusBadge = status => {
    const map = { placed:'badge-primary', confirmed:'badge-info', shipped:'badge-warning', delivered:'badge-success', cancelled:'badge-danger', returned:'badge-danger', return_requested:'badge-warning' }
    return <span className={`badge ${map[status] || 'badge-default'}`}>{status.replace(/_/g,' ')}</span>
  }

  return (
    <div>
      <Navbar />
      <div className="container" style={{ paddingTop: 'var(--sp-8)', paddingBottom: 'var(--sp-16)' }}>
        <button className="btn btn-secondary btn-sm mb-4" onClick={() => navigate('/orders')}>← Back to Orders</button>
        <div className="flex items-center gap-4 mb-6">
          <h1 className="page-title" style={{ margin: 0 }}>Order #{order.id}</h1>
          {statusBadge(order.status)}
          <span className={`badge ${order.payment_status === 'paid' ? 'badge-success' : order.payment_status === 'refunded' ? 'badge-info' : 'badge-warning'}`}>
            {order.payment_status}
          </span>
        </div>

        {/* Order Meta */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-6)', marginBottom: 'var(--sp-8)' }}>
          <div className="card">
            <div className="font-semibold mb-3">Delivery Address</div>
            <div className="text-sm">{order.full_name}</div>
            <div className="text-sm text-muted">{order.address_line1}{order.address_line2 ? `, ${order.address_line2}` : ''}</div>
            <div className="text-sm text-muted">{order.city}, {order.state} – {order.pincode}</div>
            <div className="text-sm text-muted">{order.phone}</div>
          </div>
          <div className="card">
            <div className="font-semibold mb-3">Order Summary</div>
            <div className="flex justify-between text-sm text-muted"><span>Placed</span><span>{new Date(order.placed_at).toLocaleDateString('en-IN')}</span></div>
            <div className="flex justify-between text-sm text-muted"><span>Payment</span><span>{order.payment_method.replace(/_/g,' ')}</span></div>
            <div className="flex justify-between text-sm text-muted"><span>Subtotal</span><span>₹{Number(order.subtotal).toLocaleString('en-IN')}</span></div>
            {order.discount_amt > 0 && <div className="flex justify-between text-sm" style={{color:'var(--clr-success)'}}><span>Discount</span><span>−₹{Number(order.discount_amt).toLocaleString('en-IN')}</span></div>}
            <div className="divider" style={{margin:'var(--sp-2) 0'}}/>
            <div className="flex justify-between font-bold"><span>Total</span><span style={{color:'var(--clr-primary)'}}>₹{Number(order.grand_total).toLocaleString('en-IN')}</span></div>
          </div>
        </div>

        {/* Sub-Orders */}
        {order.sub_orders?.map(so => (
          <div key={so.id} className="card mb-4">
            <div className="flex justify-between items-center mb-4">
              <div>
                <div className="font-bold">{so.business_name}</div>
                <div className="text-xs text-muted">Sub-order #{so.id}</div>
              </div>
              {statusBadge(so.status)}
            </div>

            {so.tracking_no && (
              <div className="alert alert-info text-sm mb-4">
                📦 Tracking: <strong>{so.tracking_no}</strong>
              </div>
            )}

            {/* Items */}
            {so.items?.map(item => (
              <div key={item.id} style={{ display: 'flex', gap: 'var(--sp-3)', alignItems: 'center', marginBottom: 'var(--sp-3)', paddingBottom: 'var(--sp-3)', borderBottom: '1px solid var(--clr-border)' }}>
                <img src={item.image || 'https://via.placeholder.com/60/1a2234/6366f1?text=P'} alt={item.product_title}
                  style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 'var(--r-md)' }}
                  onError={e => { e.target.src = 'https://via.placeholder.com/60/1a2234/6366f1?text=P' }} />
                <div style={{ flex: 1 }}>
                  <div className="font-semibold text-sm">{item.product_title}</div>
                  <div className="text-xs text-muted">Qty: {item.quantity} × ₹{Number(item.unit_price).toLocaleString('en-IN')}</div>
                </div>
                <div className="font-bold">₹{Number(item.quantity * item.unit_price).toLocaleString('en-IN')}</div>
                {so.status === 'delivered' && (
                  <button className="btn btn-secondary btn-sm" onClick={() => setReviewForm({ sub_order_id: so.id, product_id: item.product_id, product_title: item.product_title })}>
                    ⭐ Review
                  </button>
                )}
              </div>
            ))}

            {/* Actions */}
            <div className="flex gap-2 flex-wrap">
              {['placed','confirmed'].includes(so.status) && (
                <button className="btn btn-sm" style={{ background:'rgba(239,68,68,0.1)', color:'var(--clr-danger)' }} onClick={() => doCancel(so.id)}>Cancel</button>
              )}
              {so.status === 'delivered' && (
                <button className="btn btn-secondary btn-sm" onClick={() => setReturnForm(so.id)}>Request Return</button>
              )}
            </div>
          </div>
        ))}

        {/* Return Form Modal */}
        {returnForm && (
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:300, padding:'var(--sp-4)' }}>
            <div className="card" style={{ maxWidth:480, width:'100%' }}>
              <h3 className="font-bold mb-4">Return Request</h3>
              <div className="form-group mb-4">
                <label className="form-label">Reason for return</label>
                <textarea className="form-textarea" placeholder="Describe the reason..." value={reason} onChange={e => setReason(e.target.value)} />
              </div>
              <div className="flex gap-3">
                <button className="btn btn-primary" onClick={() => doReturn(returnForm)}>Submit Return</button>
                <button className="btn btn-secondary" onClick={() => setReturnForm(null)}>Cancel</button>
              </div>
            </div>
          </div>
        )}

        {/* Review Form Modal */}
        {reviewForm && (
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:300, padding:'var(--sp-4)' }}>
            <div className="card" style={{ maxWidth:480, width:'100%' }}>
              <h3 className="font-bold mb-2">Review: {reviewForm.product_title}</h3>
              <div className="form-group mb-3">
                <label className="form-label">Rating</label>
                <div className="flex gap-2">
                  {[1,2,3,4,5].map(s => (
                    <button key={s} onClick={() => setReview(r=>({...r,rating:s}))} style={{ fontSize:28, background:'none', color: s<=review.rating ? 'var(--clr-warning)':'var(--clr-text-dim)',transition:'color 0.1s' }}>★</button>
                  ))}
                </div>
              </div>
              <div className="form-group mb-3">
                <label className="form-label">Title</label>
                <input className="form-input" placeholder="Summary" value={review.title} onChange={e=>setReview(r=>({...r,title:e.target.value}))} />
              </div>
              <div className="form-group mb-4">
                <label className="form-label">Review</label>
                <textarea className="form-textarea" placeholder="Your experience..." value={review.body} onChange={e=>setReview(r=>({...r,body:e.target.value}))} />
              </div>
              <div className="flex gap-3">
                <button className="btn btn-primary" onClick={doReview}>Submit Review</button>
                <button className="btn btn-secondary" onClick={() => setReviewForm(null)}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
