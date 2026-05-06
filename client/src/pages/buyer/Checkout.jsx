import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import { getAddresses, addAddress, placeOrder } from '../../services/api'
import { useToast } from '../../context/ToastContext'

const PAYMENT_METHODS = [
  { value: 'upi',         label: '📱 UPI', desc: 'Pay via UPI apps' },
  { value: 'credit_card', label: '💳 Credit Card', desc: 'Visa, Mastercard, Amex' },
  { value: 'debit_card',  label: '💳 Debit Card', desc: 'All major banks' },
  { value: 'wallet',      label: '👛 Wallet', desc: 'ShopMart Wallet' },
  { value: 'cod',         label: '💵 Cash on Delivery', desc: 'Pay when you receive' },
]

export default function Checkout() {
  const { state } = useLocation()
  const navigate  = useNavigate()
  const toast     = useToast()
  const [addresses, setAddresses] = useState([])
  const [selAddr, setSelAddr]     = useState(null)
  const [payment, setPayment]     = useState('upi')
  const [loading, setLoading]     = useState(true)
  const [placing, setPlacing]     = useState(false)
  const [showAddAddr, setShowAddAddr] = useState(false)
  const [newAddr, setNewAddr]     = useState({ label: 'Home', full_name: '', phone: '', address_line1: '', city: '', state: '', pincode: '', is_default: false })

  useEffect(() => {
    getAddresses()
      .then(r => {
        setAddresses(r.data.data)
        const def = r.data.data.find(a => a.is_default) || r.data.data[0]
        if (def) setSelAddr(def.id)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const saveAddress = async () => {
    try {
      const res = await addAddress(newAddr)
      const saved = { ...newAddr, id: res.data.data.id }
      setAddresses(a => [...a, saved])
      setSelAddr(res.data.data.id)
      setShowAddAddr(false)
      toast('Address saved!', 'success')
    } catch (err) {
      toast(err.response?.data?.error || 'Error saving address', 'error')
    }
  }

  const handleOrder = async () => {
    if (!selAddr) { toast('Please select an address', 'error'); return }
    setPlacing(true)
    try {
      const res = await placeOrder({
        address_id: selAddr,
        payment_method: payment,
        coupon_code: state?.coupon_code || null,
      })
      toast('Order placed successfully! 🎉', 'success')
      navigate(`/orders/${res.data.data.order_id}`)
    } catch (err) {
      toast(err.response?.data?.error || 'Order failed', 'error')
    } finally {
      setPlacing(false)
    }
  }

  if (loading) return <div><Navbar /><div className="loading-page"><div className="spinner" /></div></div>

  return (
    <div>
      <Navbar />
      <div className="container" style={{ paddingTop: 'var(--sp-8)', paddingBottom: 'var(--sp-16)' }}>
        <h1 className="page-title">Checkout</h1>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 'var(--sp-8)', alignItems: 'start' }}>
          <div>
            {/* Delivery Address */}
            <div className="card mb-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-lg">Delivery Address</h2>
                <button className="btn btn-secondary btn-sm" onClick={() => setShowAddAddr(v => !v)}>+ Add New</button>
              </div>

              {showAddAddr && (
                <div style={{ background: 'var(--clr-bg-elevated)', borderRadius: 'var(--r-lg)', padding: 'var(--sp-4)', marginBottom: 'var(--sp-4)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-3)' }}>
                  {[['label','Label'],['full_name','Full Name'],['phone','Phone'],['address_line1','Address'],['city','City'],['state','State'],['pincode','Pincode']].map(([k,l]) => (
                    <div key={k} className="form-group" style={{ gridColumn: k === 'address_line1' ? 'span 2' : undefined }}>
                      <label className="form-label">{l}</label>
                      <input className="form-input" value={newAddr[k]} onChange={e => setNewAddr(a => ({...a, [k]: e.target.value}))} />
                    </div>
                  ))}
                  <div style={{ gridColumn: 'span 2', display: 'flex', gap: 'var(--sp-3)' }}>
                    <button className="btn btn-primary" onClick={saveAddress}>Save Address</button>
                    <button className="btn btn-secondary" onClick={() => setShowAddAddr(false)}>Cancel</button>
                  </div>
                </div>
              )}

              {addresses.length === 0 && !showAddAddr ? (
                <p className="text-muted text-sm">No addresses saved. Add one above.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
                  {addresses.map(a => (
                    <div
                      key={a.id}
                      onClick={() => setSelAddr(a.id)}
                      style={{
                        padding: 'var(--sp-4)', borderRadius: 'var(--r-md)',
                        border: `2px solid ${selAddr === a.id ? 'var(--clr-primary)' : 'var(--clr-border)'}`,
                        background: selAddr === a.id ? 'rgba(99,102,241,0.06)' : 'transparent',
                        cursor: 'pointer', transition: 'all 0.2s'
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span style={{ fontSize: 20 }}>{selAddr === a.id ? '🔵' : '⚪'}</span>
                        <div>
                          <div className="font-semibold text-sm">{a.full_name} &nbsp;<span className="badge badge-default">{a.label}</span></div>
                          <div className="text-sm text-muted">{a.address_line1}, {a.city}, {a.state} – {a.pincode}</div>
                          <div className="text-xs text-muted">{a.phone}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment Method */}
            <div className="card">
              <h2 className="font-bold text-lg mb-4">Payment Method</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
                {PAYMENT_METHODS.map(m => (
                  <div
                    key={m.value}
                    onClick={() => setPayment(m.value)}
                    style={{
                      padding: 'var(--sp-4)', borderRadius: 'var(--r-md)',
                      border: `2px solid ${payment === m.value ? 'var(--clr-primary)' : 'var(--clr-border)'}`,
                      background: payment === m.value ? 'rgba(99,102,241,0.06)' : 'transparent',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 'var(--sp-3)'
                    }}
                  >
                    <span style={{ fontSize: 20 }}>{payment === m.value ? '🔵' : '⚪'}</span>
                    <div>
                      <div className="font-semibold text-sm">{m.label}</div>
                      <div className="text-xs text-muted">{m.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Total */}
          <div style={{ position: 'sticky', top: '80px' }}>
            <div className="card">
              <h3 className="font-bold text-lg mb-4">Order Total</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)' }}>
                {state?.grand && (
                  <div className="flex justify-between font-bold text-xl">
                    <span>Total to Pay</span>
                    <span style={{ color: 'var(--clr-primary)' }}>₹{Number(state.grand).toLocaleString('en-IN')}</span>
                  </div>
                )}
                <p className="text-xs text-muted">By placing this order, you agree to ShopMart's Terms of Service. Payment is simulated for demo purposes.</p>
              </div>
              <button
                className="btn btn-primary btn-full btn-lg"
                onClick={handleOrder}
                disabled={placing || !selAddr}
              >
                {placing ? 'Placing Order...' : '✅ Place Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
