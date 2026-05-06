import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import StarRating from '../../components/StarRating'
import { getProduct, addToCart, addToWishlist, getCart } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const toast = useToast()
  const [product, setProduct]   = useState(null)
  const [loading, setLoading]   = useState(true)
  const [selVariant, setSelVariant] = useState(null)
  const [qty, setQty]           = useState(1)
  const [selImage, setSelImage] = useState(0)
  const [cartCount, setCartCount] = useState(0)
  const [adding, setAdding]     = useState(false)

  useEffect(() => {
    getProduct(id)
      .then(r => {
        setProduct(r.data.data)
        if (r.data.data.variants.length > 0) setSelVariant(r.data.data.variants[0])
      })
      .catch(() => navigate('/'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (user?.role === 'buyer') {
      getCart().then(r => setCartCount(r.data.data.items.length)).catch(() => {})
    }
  }, [user])

  const discount = product?.compare_price
    ? Math.round((1 - product.base_price / product.compare_price) * 100) : 0

  const handleAddToCart = async () => {
    if (!user) { toast('Please login to add to cart', 'error'); navigate('/login'); return }
    if (!selVariant) { toast('Please select a variant', 'error'); return }
    setAdding(true)
    try {
      await addToCart({ variant_id: selVariant.id, quantity: qty })
      toast('Added to cart! 🛒', 'success')
      setCartCount(c => c + 1)
    } catch (err) {
      toast(err.response?.data?.error || 'Could not add to cart', 'error')
    } finally {
      setAdding(false)
    }
  }

  const handleWishlist = async () => {
    if (!user) { navigate('/login'); return }
    try {
      await addToWishlist(product.id)
      toast('Added to wishlist ❤️', 'success')
    } catch (err) {
      toast(err.response?.data?.error || 'Error', 'error')
    }
  }

  if (loading) return <div><Navbar /><div className="loading-page"><div className="spinner" /></div></div>
  if (!product) return null

  const activePrice = selVariant?.price ?? product.base_price

  return (
    <div>
      <Navbar cartCount={cartCount} />
      <div className="container" style={{ paddingTop: 'var(--sp-8)', paddingBottom: 'var(--sp-16)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-10)', alignItems: 'start' }}>

          {/* Image Gallery */}
          <div>
            <div style={{ borderRadius: 'var(--r-lg)', overflow: 'hidden', background: 'var(--clr-bg-elevated)', aspectRatio: '1', marginBottom: 'var(--sp-3)' }}>
              <img
                src={product.images[selImage]?.image_url || 'https://via.placeholder.com/600'}
                alt={product.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={e => { e.target.src = 'https://via.placeholder.com/600/1a2234/6366f1?text=No+Image' }}
              />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-2 flex-wrap">
                {product.images.map((img, i) => (
                  <div
                    key={img.id}
                    onClick={() => setSelImage(i)}
                    style={{
                      width: 72, height: 72, borderRadius: 'var(--r-md)',
                      overflow: 'hidden', cursor: 'pointer',
                      border: `2px solid ${i === selImage ? 'var(--clr-primary)' : 'var(--clr-border)'}`,
                    }}
                  >
                    <img src={img.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={e => { e.target.src = 'https://via.placeholder.com/72/1a2234/6366f1?text=X' }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Info Panel */}
          <div>
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--clr-primary)', fontWeight: 600, marginBottom: 'var(--sp-2)' }}>
              {product.category} / {product.subcategory}
            </div>
            <h1 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800, marginBottom: 'var(--sp-3)', lineHeight: 1.3 }}>{product.title}</h1>
            <div style={{ marginBottom: 'var(--sp-4)' }}>
              <StarRating rating={product.avg_rating} count={product.review_count} />
            </div>

            {/* Price */}
            <div style={{ marginBottom: 'var(--sp-6)' }}>
              <span className="price-main" style={{ fontSize: 'var(--fs-3xl)' }}>₹{Number(activePrice).toLocaleString('en-IN')}</span>
              {product.compare_price && (
                <>
                  <span className="price-compare" style={{ marginLeft: 'var(--sp-3)' }}>₹{Number(product.compare_price).toLocaleString('en-IN')}</span>
                  <span className="price-discount" style={{ marginLeft: 'var(--sp-2)', fontSize: 'var(--fs-sm)' }}>{discount}% off</span>
                </>
              )}
            </div>

            {/* Seller */}
            <div className="card" style={{ marginBottom: 'var(--sp-4)', padding: 'var(--sp-4)' }}>
              <div className="text-sm text-muted">Sold by</div>
              <div className="font-semibold">{product.business_name}</div>
              {product.tagline && <div className="text-sm text-muted">{product.tagline}</div>}
            </div>

            {/* Variants */}
            {product.variants.length > 0 && (
              <div style={{ marginBottom: 'var(--sp-6)' }}>
                <div className="form-label" style={{ marginBottom: 'var(--sp-3)' }}>Select Variant</div>
                <div className="flex gap-2 flex-wrap">
                  {product.variants.map(v => (
                    <button
                      key={v.id}
                      onClick={() => setSelVariant(v)}
                      className={`btn btn-sm ${selVariant?.id === v.id ? 'btn-primary' : 'btn-secondary'}`}
                      disabled={v.stock_qty === 0}
                      style={{ opacity: v.stock_qty === 0 ? 0.4 : 1 }}
                    >
                      {v.attributes && typeof v.attributes === 'object'
                        ? Object.values(v.attributes).join(' / ')
                        : v.sku}
                      {v.stock_qty === 0 && ' (OOS)'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Qty */}
            <div className="flex items-center gap-4 mb-4">
              <div className="form-label">Quantity</div>
              <div className="flex items-center gap-2">
                <button className="btn btn-secondary btn-sm" onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
                <span style={{ minWidth: 32, textAlign: 'center', fontWeight: 600 }}>{qty}</span>
                <button className="btn btn-secondary btn-sm" onClick={() => setQty(q => Math.min(selVariant?.stock_qty || 10, q + 1))}>+</button>
              </div>
              {selVariant && <span className="text-sm text-muted">{selVariant.stock_qty} in stock</span>}
            </div>

            {/* Actions */}
            <div className="flex gap-3 mb-6">
              <button
                className="btn btn-primary btn-lg flex-1"
                onClick={handleAddToCart}
                disabled={adding || !selVariant || selVariant.stock_qty === 0}
              >
                {adding ? 'Adding...' : '🛒 Add to Cart'}
              </button>
              {user?.role === 'buyer' && (
                <button className="btn btn-secondary btn-lg" onClick={handleWishlist}>❤️</button>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <div className="card">
                <div className="font-semibold mb-2">About this product</div>
                <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--clr-text-muted)', lineHeight: 1.7 }}>{product.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Reviews */}
        <div style={{ marginTop: 'var(--sp-12)' }}>
          <h2 className="section-title">Customer Reviews</h2>
          {product.reviews.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--sp-8)' }}>
              <div className="empty-icon">💬</div>
              <p>No reviews yet. Be the first to review!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              {product.reviews.map(r => (
                <div key={r.id} className="card">
                  <div className="flex items-center gap-3 mb-3">
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--clr-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 'var(--fs-sm)' }}>
                      {r.buyer_name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <div className="font-semibold text-sm">{r.buyer_name}</div>
                      <StarRating rating={r.rating} />
                    </div>
                    <div className="text-xs text-muted" style={{ marginLeft: 'auto' }}>
                      {new Date(r.created_at).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                  {r.title && <div className="font-semibold mb-1">{r.title}</div>}
                  {r.body && <p className="text-sm text-muted" style={{ lineHeight: 1.6 }}>{r.body}</p>}
                  {r.seller_response && (
                    <div style={{ marginTop: 'var(--sp-3)', padding: 'var(--sp-3)', background: 'var(--clr-bg-elevated)', borderRadius: 'var(--r-md)', borderLeft: '3px solid var(--clr-primary)' }}>
                      <div className="text-xs font-semibold text-muted mb-1">Seller Response</div>
                      <p className="text-sm">{r.seller_response}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
