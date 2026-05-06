import { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import { getAdminCategories, createCategory, createSubcategory, getCommissionRates, updateCommission } from '../../services/api'
import { useToast } from '../../context/ToastContext'

export default function AdminCategories() {
  const [cats, setCats] = useState([])
  const [rates, setRates] = useState([])
  const [loading, setLoading] = useState(true)
  const [newCat, setNewCat] = useState({ name:'', slug:'', description:'' })
  const [newSub, setNewSub] = useState({ category_id:'', name:'', slug:'' })
  const [rateEdits, setRateEdits] = useState({})
  const toast = useToast()

  const fetch = () => {
    Promise.all([getAdminCategories(), getCommissionRates()])
      .then(([c, r]) => { setCats(c.data.data); setRates(r.data.data) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }
  useEffect(fetch, [])

  const addCat = async () => {
    if (!newCat.name || !newCat.slug) { toast('Name and slug required', 'error'); return }
    try {
      await createCategory(newCat)
      toast('Category created!', 'success')
      setNewCat({ name:'',slug:'',description:'' }); fetch()
    } catch (err) { toast(err.response?.data?.error||'Error','error') }
  }

  const addSub = async () => {
    if (!newSub.category_id || !newSub.name || !newSub.slug) { toast('All fields required', 'error'); return }
    try {
      await createSubcategory(newSub)
      toast('Subcategory created!', 'success')
      setNewSub({category_id:'',name:'',slug:''}); fetch()
    } catch (err) { toast(err.response?.data?.error||'Error','error') }
  }

  const saveRate = async (category_id) => {
    try {
      await updateCommission({ category_id, rate_percentage: parseFloat(rateEdits[category_id]) })
      toast('Rate updated!', 'success'); fetch()
    } catch (err) { toast('Error','error') }
  }

  if (loading) return <AdminLayout title="Categories & Commission"><div className="spinner" /></AdminLayout>

  return (
    <AdminLayout title="Categories & Commission">
      <div className="grid grid-2 gap-6 mb-8">
        {/* Add Category */}
        <div className="card">
          <h3 className="font-bold mb-4">Add Category</h3>
          <div style={{ display:'flex',flexDirection:'column',gap:'var(--sp-3)' }}>
            <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={newCat.name} onChange={e=>setNewCat(f=>({...f,name:e.target.value}))} /></div>
            <div className="form-group"><label className="form-label">Slug</label><input className="form-input" placeholder="electronics" value={newCat.slug} onChange={e=>setNewCat(f=>({...f,slug:e.target.value}))} /></div>
            <div className="form-group"><label className="form-label">Description</label><input className="form-input" value={newCat.description} onChange={e=>setNewCat(f=>({...f,description:e.target.value}))} /></div>
            <button className="btn btn-primary btn-sm" onClick={addCat}>Add Category</button>
          </div>
        </div>
        {/* Add Subcategory */}
        <div className="card">
          <h3 className="font-bold mb-4">Add Subcategory</h3>
          <div style={{ display:'flex',flexDirection:'column',gap:'var(--sp-3)' }}>
            <div className="form-group">
              <label className="form-label">Parent Category</label>
              <select className="form-select" value={newSub.category_id} onChange={e=>setNewSub(f=>({...f,category_id:e.target.value}))}>
                <option value="">Select...</option>
                {cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={newSub.name} onChange={e=>setNewSub(f=>({...f,name:e.target.value}))} /></div>
            <div className="form-group"><label className="form-label">Slug</label><input className="form-input" value={newSub.slug} onChange={e=>setNewSub(f=>({...f,slug:e.target.value}))} /></div>
            <button className="btn btn-primary btn-sm" onClick={addSub}>Add Subcategory</button>
          </div>
        </div>
      </div>

      {/* Categories List */}
      <div className="card mb-6">
        <h3 className="font-bold mb-4">Categories</h3>
        {cats.map(cat => (
          <div key={cat.id} style={{ marginBottom:'var(--sp-4)' }}>
            <div className="font-semibold text-sm mb-2" style={{ color:'var(--clr-primary)' }}>{cat.name}</div>
            <div className="flex gap-2 flex-wrap">
              {cat.subcategories?.map(sub => (
                <span key={sub.id} className="badge badge-default">{sub.name}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Commission Rates */}
      <div className="card">
        <h3 className="font-bold mb-4">Commission Rates</h3>
        <div style={{ display:'flex',flexDirection:'column',gap:'var(--sp-3)' }}>
          {cats.map(cat => {
            const rate = rates.find(r => r.category_id === cat.id)
            return (
              <div key={cat.id} className="flex items-center gap-4">
                <span className="text-sm font-semibold" style={{ minWidth:120 }}>{cat.name}</span>
                <input
                  type="number" step="0.5"
                  className="form-input" style={{ maxWidth:100 }}
                  placeholder={rate?.rate_percentage || '10'}
                  value={rateEdits[cat.id] !== undefined ? rateEdits[cat.id] : (rate?.rate_percentage || '')}
                  onChange={e=>setRateEdits(r=>({...r,[cat.id]:e.target.value}))}
                />
                <span className="text-muted text-sm">%</span>
                <button className="btn btn-primary btn-sm" onClick={() => saveRate(cat.id)}>Save</button>
              </div>
            )
          })}
        </div>
      </div>
    </AdminLayout>
  )
}
