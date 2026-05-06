import { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import { getCoupons, createCoupon, toggleCoupon } from '../../services/api'
import { useToast } from '../../context/ToastContext'

const empty = { code: '', discount_type: 'percentage', discount_value: '', min_order_value: '', max_discount: '', usage_limit: '', valid_until: '' }

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm]       = useState(empty)
  const [showForm, setShowForm] = useState(false)
  const toast = useToast()

  const fetch = () => getCoupons().then(r => setCoupons(r.data.data)).catch(() => {}).finally(() => setLoading(false))
  useEffect(fetch, [])

  const handleCreate = async () => {
    try {
      await createCoupon({ ...form, discount_value: parseFloat(form.discount_value), min_order_value: parseFloat(form.min_order_value||0), max_discount: form.max_discount ? parseFloat(form.max_discount) : null, usage_limit: form.usage_limit ? parseInt(form.usage_limit) : null })
      toast('Coupon created!', 'success')
      setShowForm(false); setForm(empty); fetch()
    } catch (err) { toast(err.response?.data?.error || 'Error', 'error') }
  }

  const toggle = async (id, isActive) => {
    await toggleCoupon(id, !isActive)
    toast(`Coupon ${isActive ? 'deactivated' : 'activated'}`, 'success')
    fetch()
  }

  return (
    <AdminLayout title="Coupon Management">
      <div className="flex justify-between items-center mb-6">
        <p className="text-muted text-sm">{coupons.length} coupons</p>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Create Coupon</button>
      </div>

      {showForm && (
        <div className="card mb-6">
          <h3 className="font-bold mb-4">New Coupon</h3>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'var(--sp-3)' }}>
            {[['code','Code'],['discount_value','Discount Value'],['min_order_value','Min Order (₹)'],['max_discount','Max Discount (₹)'],['usage_limit','Usage Limit'],['valid_until','Valid Until']].map(([k,l]) => (
              <div key={k} className="form-group">
                <label className="form-label">{l}</label>
                <input className="form-input" type={['discount_value','min_order_value','max_discount','usage_limit'].includes(k)?'number':k==='valid_until'?'datetime-local':'text'} value={form[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} />
              </div>
            ))}
            <div className="form-group">
              <label className="form-label">Discount Type</label>
              <select className="form-select" value={form.discount_type} onChange={e=>setForm(f=>({...f,discount_type:e.target.value}))}>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed (₹)</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {loading ? <div className="spinner" /> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Min Order</th><th>Used/Limit</th><th>Valid Until</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {coupons.map(c => (
                <tr key={c.id}>
                  <td><code style={{ background:'var(--clr-bg-elevated)',padding:'2px 6px',borderRadius:'var(--r-sm)',fontSize:'var(--fs-sm)',color:'var(--clr-primary)' }}>{c.code}</code></td>
                  <td className="text-sm text-muted">{c.discount_type}</td>
                  <td className="font-semibold">{c.discount_type==='percentage'?`${c.discount_value}%`:`₹${c.discount_value}`}</td>
                  <td className="text-sm">₹{c.min_order_value}</td>
                  <td className="text-sm">{c.used_count}/{c.usage_limit||'∞'}</td>
                  <td className="text-sm text-muted">{c.valid_until ? new Date(c.valid_until).toLocaleDateString('en-IN') : '—'}</td>
                  <td><span className={`badge ${c.is_active?'badge-success':'badge-danger'}`}>{c.is_active?'Active':'Inactive'}</span></td>
                  <td><button className="btn btn-secondary btn-sm" onClick={() => toggle(c.id, c.is_active)}>{c.is_active?'Deactivate':'Activate'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  )
}
