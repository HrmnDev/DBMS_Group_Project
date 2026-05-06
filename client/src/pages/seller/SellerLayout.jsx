import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const links = [
  { to: '/seller',          label: '📊 Dashboard',  exact: true },
  { to: '/seller/products', label: '📦 Products' },
  { to: '/seller/orders',   label: '🛍️ Orders' },
]

export default function SellerLayout({ children, title }) {
  const { user, logoutUser } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">ShopMart</div>
        <div className="sidebar-section">
          <div className="sidebar-section-label">Seller Portal</div>
          {links.map(l => (
            <NavLink
              key={l.to} to={l.to}
              end={l.exact}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            >{l.label}</NavLink>
          ))}
        </div>
        <div style={{ padding: '0 var(--sp-6)', marginTop: 'auto' }}>
          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--clr-text-dim)', marginBottom: 'var(--sp-2)' }}>
            {user?.business_name || user?.full_name}
          </div>
          <button className="btn btn-secondary btn-sm btn-full" onClick={() => { logoutUser(); navigate('/') }}>Sign Out</button>
        </div>
      </aside>
      <main className="dashboard-main">
        {title && <h1 className="page-title mb-6">{title}</h1>}
        {children}
      </main>
    </div>
  )
}
