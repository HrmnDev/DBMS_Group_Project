import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import { getWishlist, removeWishlist, addToCart, getCart } from '../../services/api'
import { useToast } from '../../context/ToastContext'

export default function Wishlist() {
  const [items, setItems]   = useState([])
  const [loading, setLoading] = useState(true)
  const [cartCount, setCartCount] = useState(0)
  const navigate = useNavigate()
  const toast = useToast()

  const fetch = () => {
    getWishlist().then(r => setItems(r.data.data)).catch(() => {}).finally(() => setLoading(false))
    getCart().then(r => setCartCount(r.data.data.items.length)).catch(() => {})
  }
  useEffect(fetch, [])

  const remove = async pid => {
    await removeWishlist(pid)
    toast('Removed from wishlist', 'info')
    fetch()
  }

  return (
    <div>
      <Navbar cartCount={cartCount} />
      <div className="container" style={{ paddingTop: 'var(--sp-8)', paddingBottom: 'var(--sp-16)' }}>
        <h1 className="page-title">My Wishlist</h1>
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">❤️</div>
            <h3>Your wishlist is empty</h3>
            <button className="btn btn-primary mt-4" onClick={() => navigate('/')}>Browse Products</button>
          </div>
        ) : (
          <div className="grid grid-4">
            {items.map(item => (
              <div key={item.id} className="product-card">
                <img
                  className="product-card-img"
                  src={item.image || 'https://via.placeholder.com/400/1a2234/6366f1?text=P'}
                  alt={item.title}
                  onClick={() => navigate(`/products/${item.product_id}`)}
                  style={{ cursor: 'pointer' }}
                  onError={e => { e.target.src = 'https://via.placeholder.com/400/1a2234/6366f1?text=P' }}
                />
                <div className="product-card-body">
                  <div className="product-card-title" onClick={() => navigate(`/products/${item.product_id}`)} style={{ cursor: 'pointer' }}>{item.title}</div>
                  <div className="price-main mb-4">₹{Number(item.base_price).toLocaleString('en-IN')}</div>
                  <div className="flex gap-2">
                    <button className="btn btn-primary btn-sm flex-1" onClick={() => navigate(`/products/${item.product_id}`)}>View</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => remove(item.product_id)} style={{ color: 'var(--clr-danger)' }}>❌</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
