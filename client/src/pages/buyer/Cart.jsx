import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import { getCart, updateCartItem, removeCartItem, validateCoupon } from '../../services/api'
import { useToast } from '../../context/ToastContext'

export default function Cart() {
  const [cart, setCart]         = useState({ items: [], subtotal: 0 })
  const [loading, setLoading]   = useState(true)
  const [coupon, setCoupon]     = useState('')
  const [couponData, setCouponData] = useState(null)
  const [couponErr, setCouponErr]   = useState('')
  const navigate = useNavigate()
  const toast = useToast()

  const fetchCart = () => {
    getCart().then(r => setCart(r.data.data)).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(fetchCart, [])

  const changeQty = async (item, qty) => {
    try {
      await updateCartItem(item.id, qty)
      fetchCart()
    } catch (err) {
      toast(err.response?.data?.error || 'Error', 'error')
    }
  }

  const remove = async item => {
    await removeCartItem(item.id)
    toast('Item removed', 'info')
    fetchCart()
  }

  const applyCoupon = async () => {
    setCouponErr(''); setCouponData(null)
    try {
      const res = await validateCoupon(coupon)
      setCouponData(res.data.data)
    } catch (err) {
      setCouponErr(err.response?.data?.error || 'Invalid coupon')
    }
  }

  const discount = couponData
    ? couponData.discount_type === 'percentage'
      ? Math.min(cart.subtotal * couponData.discount_value / 100, couponData.max_discount || Infinity)
      : couponData.discount_value
    : 0

  const grand = Math.max(0, cart.subtotal - discount)

  return (
    <div>
      <Navbar cartCount={cart.items.length} />
      <div className="container" style={{ paddingTop: 'var(--sp-8)', paddingBottom: 'var(--sp-16)' }}>
        <h1 className="page-title">Your Cart</h1>

        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : cart.items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🛒</div>
            <h3>Your cart is empty</h3>
            <p className="mb-6">Add some products to get started</p>
            <button className="btn btn-primary" onClick={() => navigate('/')}>Browse Products</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 'var(--sp-8)', alignItems: 'start' }}>
            {/* Cart Items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              {cart.items.map(item => (
                <div key={item.id} className="card" style={{ display: 'flex', gap: 'var(--sp-4)', alignItems: 'flex-start' }}>
                  <img
                    src={item.image || 'https://via.placeholder.com/100/1a2234/6366f1?text=P'}
                    alt={item.title}
                    style={{ width: 100, height: 100, objectFit: 'cover', borderRadius: 'var(--r-md)', flexShrink: 0 }}
                    onError={e => { e.target.src = 'https://via.placeholder.com/100/1a2234/6366f1?text=P' }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--fs-base)', fontWeight: 600, marginBottom: 'var(--sp-1)' }}>{item.title}</div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--clr-text-muted)', marginBottom: 'var(--sp-2)' }}>
                      {item.attributes && typeof item.attributes === 'object' && Object.values(item.attributes).join(' / ')}
                    </div>
                    {item.product_status !== 'active' && (
                      <span className="badge badge-danger">Unavailable</span>
                    )}
                    {item.stock_qty < item.quantity && item.product_status === 'active' && (
                      <span className="badge badge-warning">Only {item.stock_qty} left</span>
                    )}
                    <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 700, color: 'var(--clr-primary)' }}>
                      ₹{Number(item.unit_price).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--sp-3)' }}>
                    <div className="flex items-center gap-2">
                      <button className="btn btn-secondary btn-sm" onClick={() => changeQty(item, item.quantity - 1)}>−</button>
                      <span style={{ minWidth: 24, textAlign: 'center', fontWeight: 600 }}>{item.quantity}</span>
                      <button className="btn btn-secondary btn-sm" onClick={() => changeQty(item, item.quantity + 1)} disabled={item.quantity >= item.stock_qty}>+</button>
                    </div>
                    <div style={{ fontWeight: 700 }}>₹{Number(item.unit_price * item.quantity).toLocaleString('en-IN')}</div>
                    <button className="btn btn-sm" style={{ color: 'var(--clr-danger)', background: 'rgba(239,68,68,0.1)' }} onClick={() => remove(item)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div style={{ position: 'sticky', top: '80px' }}>
              <div className="card">
                <h3 className="font-bold text-lg mb-4">Order Summary</h3>

                {/* Coupon */}
                <div className="form-group mb-4">
                  <label className="form-label">Coupon Code</label>
                  <div className="flex gap-2">
                    <input className="form-input" placeholder="Enter code" value={coupon} onChange={e => setCoupon(e.target.value.toUpperCase())} />
                    <button className="btn btn-secondary" onClick={applyCoupon} disabled={!coupon}>Apply</button>
                  </div>
                  {couponErr && <div style={{ color: 'var(--clr-danger)', fontSize: 'var(--fs-xs)' }}>{couponErr}</div>}
                  {couponData && <div style={{ color: 'var(--clr-success)', fontSize: 'var(--fs-xs)' }}>✅ Coupon applied!</div>}
                </div>

                <div className="divider" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)' }}>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">Subtotal ({cart.items.length} items)</span>
                    <span>₹{Number(cart.subtotal).toLocaleString('en-IN')}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted">Discount</span>
                      <span style={{ color: 'var(--clr-success)' }}>−₹{Number(discount).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">Shipping</span>
                    <span style={{ color: 'var(--clr-success)' }}>FREE</span>
                  </div>
                </div>
                <div className="divider" />
                <div className="flex justify-between font-bold text-xl mb-6">
                  <span>Total</span>
                  <span style={{ color: 'var(--clr-primary)' }}>₹{Number(grand).toLocaleString('en-IN')}</span>
                </div>
                <button
                  className="btn btn-primary btn-full btn-lg"
                  onClick={() => navigate('/checkout', { state: { coupon_code: couponData ? coupon : null, grand } })}
                >
                  Proceed to Checkout →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
