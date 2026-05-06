import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import StarRating from '../../components/StarRating'
import { getProducts, getCategories, getCart } from '../../services/api'
import { useAuth } from '../../context/AuthContext'

function ProductCard({ product }) {
  const navigate = useNavigate()
  const discount = product.compare_price
    ? Math.round((1 - product.base_price / product.compare_price) * 100)
    : 0

  return (
    <div className="product-card" onClick={() => navigate(`/products/${product.id}`)}>
      <img
        className="product-card-img"
        src={product.primary_image || 'https://via.placeholder.com/400x400/1a2234/6366f1?text=No+Image'}
        alt={product.title}
        onError={e => { e.target.src = 'https://via.placeholder.com/400x400/1a2234/6366f1?text=No+Image' }}
      />
      <div className="product-card-body">
        <div className="product-card-seller">{product.business_name}</div>
        <div className="product-card-title">{product.title}</div>
        <div style={{ marginBottom: 'var(--sp-2)' }}>
          <StarRating rating={product.avg_rating} count={product.review_count} />
        </div>
        <div className="product-card-price">
          <span className="price-main">₹{Number(product.base_price).toLocaleString('en-IN')}</span>
          {product.compare_price && <span className="price-compare">₹{Number(product.compare_price).toLocaleString('en-IN')}</span>}
          {discount > 0 && <span className="price-discount">{discount}% off</span>}
        </div>
        {product.total_stock === 0 && (
          <div style={{ marginTop: 'var(--sp-2)', fontSize: 'var(--fs-xs)', color: 'var(--clr-danger)', fontWeight: 600 }}>OUT OF STOCK</div>
        )}
      </div>
    </div>
  )
}

export default function Home() {
  const { user } = useAuth()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [cartCount, setCartCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ q: '', category: '', minPrice: '', maxPrice: '', minRating: '', sort: '' })
  const [searchParams] = useSearchParams()

  useEffect(() => {
    // Pre-fill search from URL
    const q = searchParams.get('q') || ''
    setFilters(f => ({ ...f, q }))
  }, [searchParams])

  useEffect(() => {
    getCategories().then(r => setCategories(r.data.data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (user?.role === 'buyer') {
      getCart().then(r => setCartCount(r.data.data.items.length)).catch(() => {})
    }
  }, [user])

  useEffect(() => {
    setLoading(true)
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
    getProducts(params)
      .then(r => setProducts(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [filters])

  const upd = k => e => setFilters(f => ({ ...f, [k]: e.target.value }))

  return (
    <div>
      <Navbar cartCount={cartCount} />

      {/* Hero */}
      {!filters.q && !filters.category && (
        <section className="hero">
          <div className="container">
            <h1 className="hero-title">
              Discover. Shop.<br /><span>Save More.</span>
            </h1>
            <p className="hero-subtitle">
              India's fastest-growing multi-seller marketplace. Find the best deals on electronics, fashion, sports and more.
            </p>
            <div className="hero-actions">
              <button className="btn btn-primary btn-lg" onClick={() => document.getElementById('products-section').scrollIntoView({ behavior: 'smooth' })}>
                Shop Now →
              </button>
              {!user && (
                <Link to="/register" className="btn btn-secondary btn-lg">Sell on ShopMart</Link>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Category Pills */}
      <div style={{ background: 'var(--clr-bg-card)', borderBottom: '1px solid var(--clr-border)', padding: 'var(--sp-4) 0' }}>
        <div className="container">
          <div className="flex gap-2 flex-wrap">
            <button
              className={`btn btn-sm ${!filters.category ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilters(f => ({ ...f, category: '' }))}
            >All</button>
            {categories.map(c => (
              <button
                key={c.id}
                className={`btn btn-sm ${filters.category === c.slug ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilters(f => ({ ...f, category: c.slug }))}
              >{c.name}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="container" id="products-section" style={{ paddingTop: 'var(--sp-8)', paddingBottom: 'var(--sp-16)' }}>
        {/* Filters Row */}
        <div className="flex gap-4 flex-wrap items-center mb-6">
          <input
            className="form-input"
            style={{ maxWidth: 260 }}
            placeholder="🔍 Search products..."
            value={filters.q}
            onChange={upd('q')}
          />
          <input className="form-input" style={{ maxWidth: 140 }} type="number" placeholder="Min ₹" value={filters.minPrice} onChange={upd('minPrice')} />
          <input className="form-input" style={{ maxWidth: 140 }} type="number" placeholder="Max ₹" value={filters.maxPrice} onChange={upd('maxPrice')} />
          <select className="form-select" style={{ maxWidth: 160 }} value={filters.minRating} onChange={upd('minRating')}>
            <option value="">Any Rating</option>
            <option value="4">4★ & above</option>
            <option value="3">3★ & above</option>
          </select>
          <select className="form-select" style={{ maxWidth: 180 }} value={filters.sort} onChange={upd('sort')}>
            <option value="">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
          {(filters.q || filters.category || filters.minPrice || filters.maxPrice || filters.minRating || filters.sort) && (
            <button className="btn btn-secondary btn-sm" onClick={() => setFilters({ q: '', category: '', minPrice: '', maxPrice: '', minRating: '', sort: '' })}>
              Clear Filters ✕
            </button>
          )}
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🛒</div>
            <h3>No products found</h3>
            <p>Try adjusting your filters</p>
          </div>
        ) : (
          <>
            <p className="text-muted text-sm mb-4">{products.length} products found</p>
            <div className="grid grid-4">
              {products.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
