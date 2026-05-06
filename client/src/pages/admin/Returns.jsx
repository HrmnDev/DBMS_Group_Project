import { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import { getReturns, processReturn } from '../../services/api'
import { useToast } from '../../context/ToastContext'

export default function AdminReturns() {
  const [returns, setReturns] = useState([])
  const [loading, setLoading] = useState(true)
  const [notes, setNotes]     = useState({})
  const toast = useToast()

  const fetch = () => getReturns().then(r => setReturns(r.data.data)).catch(() => {}).finally(() => setLoading(false))
  useEffect(fetch, [])

  const process = async (id, approve) => {
    try {
      const res = await processReturn(id, { approve, admin_note: notes[id] || null })
      toast(res.data.data.message, 'success')
      fetch()
    } catch (err) { toast(err.response?.data?.error || 'Error', 'error') }
  }

  return (
    <AdminLayout title="Return Requests">
      {loading ? <div className="spinner" /> : returns.length === 0 ? (
        <div className="empty-state"><div className="empty-icon">✅</div><p>No pending returns</p></div>
      ) : (
        <div style={{ display:'flex',flexDirection:'column',gap:'var(--sp-4)' }}>
          {returns.map(r => (
            <div key={r.id} className="card">
              <div className="flex justify-between items-start flex-wrap gap-3 mb-3">
                <div>
                  <div className="font-bold mb-1">Return #{r.id} — Sub-order #{r.sub_order_id}</div>
                  <div className="text-sm text-muted">Buyer: {r.buyer_name}</div>
                  <div className="text-sm text-muted">Requested: {new Date(r.requested_at).toLocaleDateString('en-IN')}</div>
                </div>
                <span className="badge badge-warning">{r.status}</span>
              </div>
              <div className="card" style={{ background:'var(--clr-bg-elevated)', marginBottom:'var(--sp-4)' }}>
                <div className="text-xs text-muted font-semibold mb-1">REASON</div>
                <p className="text-sm">{r.reason}</p>
              </div>
              <div className="form-group mb-4">
                <label className="form-label">Admin Note (optional)</label>
                <input className="form-input" placeholder="Internal note..." value={notes[r.id]||''} onChange={e=>setNotes(n=>({...n,[r.id]:e.target.value}))} style={{ maxWidth:400 }} />
              </div>
              <div className="flex gap-3">
                <button className="btn btn-success" onClick={() => process(r.id, true)}>✅ Approve Return</button>
                <button className="btn btn-danger"  onClick={() => process(r.id, false)}>❌ Reject Return</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}
