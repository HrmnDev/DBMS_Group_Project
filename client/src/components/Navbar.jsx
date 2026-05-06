import { useState } from 'react'
import { Link, useNavigate, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar({ cartCount = 0 }) {
  const { user, logoutUser } = useAuth()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)

  const handleSearch = e => {
    e.preventDefault()
    if (q.trim()) navigate(`/?q=${encodeURIComponent(q.trim())}`)
  }

  const handleLogout = () => {
    logoutUser()
    navigate('/')
  }

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo">ShopMart</Link>

        <form onSubmit={handleSearch} className="navbar-search">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search products..."
            value={q}
            onChange={e => setQ(e.target.value)}
          />
        </form>

        <div className="navbar-actions">
          <NavLink to="/" className={({isActive}) => `navbar-link${isActive ? ' active' : ''}`} end>Home</NavLink>

          {!user && (
            <>
              <NavLink to="/login" className="navbar-link">Login</NavLink>
              <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
            </>
          )}

          {user?.role === 'buyer' && (
            <>
              <NavLink to="/wishlist" className="navbar-link">❤️ Wishlist</NavLink>
              <NavLink to="/orders" className="navbar-link">📦 Orders</NavLink>
              <NavLink to="/cart" className="cart-btn">
                🛒 Cart
                {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
              </NavLink>
            </>
          )}

          {user?.role === 'seller' && (
            <>
              <NavLink to="/seller" className="navbar-link">📊 Dashboard</NavLink>
              <NavLink to="/seller/products" className="navbar-link">📦 Products</NavLink>
              <NavLink to="/seller/orders" className="navbar-link">🛍️ Orders</NavLink>
            </>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin" className="navbar-link">🛠️ Admin</NavLink>
          )}

          {user && (
            <div style={{ position: 'relative' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setMenuOpen(v => !v)}
              >
                👤 {user.full_name.split(' ')[0]}
              </button>
              {menuOpen && (
                <div style={{
                  position: 'absolute', right: 0, top: '110%',
                  background: 'var(--clr-bg-card)', border: '1px solid var(--clr-border)',
                  borderRadius: 'var(--r-md)', padding: '0.5rem 0',
                  minWidth: 160, zIndex: 200,
                  boxShadow: 'var(--shadow-md)'
                }}>
                  <div style={{ padding: '0.5rem 1rem', fontSize: 'var(--fs-xs)', color: 'var(--clr-text-muted)' }}>
                    {user.email}
                    <br/><strong style={{color: 'var(--clr-primary)', textTransform:'uppercase', fontSize: '10px'}}>{user.role}</strong>
                  </div>
                  <div className="divider" style={{margin: '0.25rem 0'}} />
                  <button
                    onClick={() => { setMenuOpen(false); handleLogout() }}
                    style={{ display:'block', width:'100%', textAlign:'left', padding:'0.5rem 1rem', background:'none', color:'var(--clr-danger)', fontSize:'var(--fs-sm)', cursor:'pointer' }}
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
