import { useState, useEffect } from 'react'
import SellerLayout from './SellerLayout'
import { getSellerProducts, createProduct, updateProduct, deleteProduct } from '../../services/api'
import { useToast } from '../../context/ToastContext'

const emptyForm = { subcategory_id: '', title: '', description: '', base_price: '', compare_price: '', variants: [{ sku: '', attributes: { size: '', color: '' }, price: '', stock_qty: 10 }], images: [''] }

export default function SellerProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId]     = useState(null)
  const [form, setForm]         = useState(emptyForm)
  const toast = useToast()

  const fetch = () => {
    getSellerProducts().then(r => setProducts(r.data.data)).catch(() => {}).finally(() => setLoading(false))
  }
  useEffect(fetch, [])

  const handleSubmit = async () => {
    try {
      const payload = {
        ...form,
        base_price: parseFloat(form.base_price),
        compare_price: form.compare_price ? parseFloat(form.compare_price) : null,
        images: form.images.filter(Boolean),
        variants: form.variants.map(v => ({
          sku: v.sku,
          attributes: { size: v.attributes.size, color: v.attributes.color },
          price: v.price ? parseFloat(v.price) : null,
          stock_qty: parseInt(v.stock_qty)
        }))
      }
      if (editId) {
        await updateProduct(editId, payload)
        toast('Product updated!', 'success')
      } else {
        await createProduct(payload)
        toast('Product created!', 'success')
      }
      setShowForm(false); setEditId(null); setForm(emptyForm)
      fetch()
    } catch (err) {
      toast(err.response?.data?.error || 'Error', 'error')
    }
  }

  const handleDelete = async id => {
    if (!confirm('Delete this product?')) return
    try {
      await deleteProduct(id)
      toast('Product deleted', 'success')
      fetch()
    } catch (err) {
      toast('Error deleting', 'error')
    }
  }

  const handleToggleStatus = async (id, status) => {
    await updateProduct(id, { status: status === 'active' ? 'inactive' : 'active' })
    toast('Status updated', 'success')
    fetch()
  }

  return (
    <SellerLayout title="My Products">
      <div className="flex justify-between items-center mb-6">
        <p className="text-muted text-sm">{products.length} products</p>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditId(null); setForm(emptyForm) }}>+ Add Product</button>
      </div>

      {loading ? <div className="spinner" /> : products.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <p>No products yet. Add your first product!</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Image</th><th>Title</th><th>Price</th><th>Stock</th><th>Rating</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td><img src={p.primary_image || 'https://via.placeholder.com/48/1a2234/6366f1?text=P'} alt="" style={{ width:48,height:48,objectFit:'cover',borderRadius:'var(--r-md)' }} onError={e=>{e.target.src='https://via.placeholder.com/48/1a2234/6366f1?text=P'}}/></td>
                  <td style={{ maxWidth:220 }}>
                    <div className="font-semibold text-sm" style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.title}</div>
                    <div className="text-xs text-muted">{p.category} / {p.subcategory}</div>
                  </td>
                  <td className="font-semibold">₹{Number(p.base_price).toLocaleString('en-IN')}</td>
                  <td><span className={p.total_stock === 0 ? 'badge badge-danger' : 'badge badge-success'}>{p.total_stock || 0}</span></td>
                  <td>⭐ {parseFloat(p.avg_rating || 0).toFixed(1)} ({p.review_count})</td>
                  <td><span className={`badge ${p.status==='active'?'badge-success':'badge-warning'}`}>{p.status}</span></td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-secondary btn-sm" onClick={() => handleToggleStatus(p.id, p.status)}>
                        {p.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button className="btn btn-sm" style={{ background:'rgba(239,68,68,0.1)', color:'var(--clr-danger)' }} onClick={() => handleDelete(p.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Form Modal */}
      {showForm && (
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:300,padding:'var(--sp-4)',overflowY:'auto' }}>
          <div className="card" style={{ maxWidth:600,width:'100%',maxHeight:'90vh',overflowY:'auto' }}>
            <h3 className="font-bold text-lg mb-4">{editId ? 'Edit' : 'Add'} Product</h3>
            <div style={{ display:'flex',flexDirection:'column',gap:'var(--sp-3)' }}>
              <div className="form-group">
                <label className="form-label">Subcategory ID</label>
                <input className="form-input" type="number" placeholder="e.g. 1" value={form.subcategory_id} onChange={e=>setForm(f=>({...f,subcategory_id:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" placeholder="Product title" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" placeholder="Product description" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} />
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--sp-3)' }}>
                <div className="form-group">
                  <label className="form-label">Base Price (₹)</label>
                  <input className="form-input" type="number" placeholder="999" value={form.base_price} onChange={e=>setForm(f=>({...f,base_price:e.target.value}))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Compare Price (₹)</label>
                  <input className="form-input" type="number" placeholder="1499 (optional)" value={form.compare_price} onChange={e=>setForm(f=>({...f,compare_price:e.target.value}))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Image URL</label>
                <input className="form-input" placeholder="https://..." value={form.images[0]} onChange={e=>setForm(f=>({...f,images:[e.target.value]}))} />
              </div>
              <div className="form-group">
                <label className="form-label">Variant SKU</label>
                <input className="form-input" placeholder="SKU-001" value={form.variants[0]?.sku} onChange={e=>setForm(f=>({...f,variants:[{...f.variants[0],sku:e.target.value}]}))} />
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--sp-3)' }}>
                <div className="form-group">
                  <label className="form-label">Stock Qty</label>
                  <input className="form-input" type="number" value={form.variants[0]?.stock_qty} onChange={e=>setForm(f=>({...f,variants:[{...f.variants[0],stock_qty:e.target.value}]}))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Variant Price (₹, optional)</label>
                  <input className="form-input" type="number" placeholder="Leave blank to use base price" value={form.variants[0]?.price} onChange={e=>setForm(f=>({...f,variants:[{...f.variants[0],price:e.target.value}]}))} />
                </div>
              </div>
              <div className="flex gap-3">
                <button className="btn btn-primary" onClick={handleSubmit}>{editId ? 'Update' : 'Create'} Product</button>
                <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </SellerLayout>
  )
}
