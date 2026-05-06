import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'

// Buyer Pages
import Home        from './pages/buyer/Home'
import ProductDetail from './pages/buyer/ProductDetail'
import Cart        from './pages/buyer/Cart'
import Checkout    from './pages/buyer/Checkout'
import Orders      from './pages/buyer/Orders'
import OrderDetail from './pages/buyer/OrderDetail'
import Wishlist    from './pages/buyer/Wishlist'

// Seller Pages
import SellerDashboard from './pages/seller/Dashboard'
import SellerProducts  from './pages/seller/Products'
import SellerOrders    from './pages/seller/Orders'
import SellerOrderDetail from './pages/seller/OrderDetail'

// Admin Pages
import AdminDashboard  from './pages/admin/Dashboard'
import AdminUsers      from './pages/admin/Users'
import AdminOrders     from './pages/admin/Orders'
import AdminCoupons    from './pages/admin/Coupons'
import AdminCategories from './pages/admin/Categories'
import AdminReturns    from './pages/admin/Returns'

// Auth Pages
import Login    from './pages/Login'
import Register from './pages/Register'

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading-page"><div className="spinner" /></div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/"            element={<Home />} />
      <Route path="/products/:id" element={<ProductDetail />} />
      <Route path="/login"       element={<Login />} />
      <Route path="/register"    element={<Register />} />

      {/* Buyer */}
      <Route path="/cart"    element={<ProtectedRoute roles={['buyer']}><Cart /></ProtectedRoute>} />
      <Route path="/checkout" element={<ProtectedRoute roles={['buyer']}><Checkout /></ProtectedRoute>} />
      <Route path="/orders"  element={<ProtectedRoute roles={['buyer']}><Orders /></ProtectedRoute>} />
      <Route path="/orders/:id" element={<ProtectedRoute roles={['buyer']}><OrderDetail /></ProtectedRoute>} />
      <Route path="/wishlist" element={<ProtectedRoute roles={['buyer']}><Wishlist /></ProtectedRoute>} />

      {/* Seller */}
      <Route path="/seller"           element={<ProtectedRoute roles={['seller']}><SellerDashboard /></ProtectedRoute>} />
      <Route path="/seller/products"  element={<ProtectedRoute roles={['seller']}><SellerProducts /></ProtectedRoute>} />
      <Route path="/seller/orders"    element={<ProtectedRoute roles={['seller']}><SellerOrders /></ProtectedRoute>} />
      <Route path="/seller/orders/:id" element={<ProtectedRoute roles={['seller']}><SellerOrderDetail /></ProtectedRoute>} />

      {/* Admin */}
      <Route path="/admin"             element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/users"       element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />
      <Route path="/admin/orders"      element={<ProtectedRoute roles={['admin']}><AdminOrders /></ProtectedRoute>} />
      <Route path="/admin/coupons"     element={<ProtectedRoute roles={['admin']}><AdminCoupons /></ProtectedRoute>} />
      <Route path="/admin/categories"  element={<ProtectedRoute roles={['admin']}><AdminCategories /></ProtectedRoute>} />
      <Route path="/admin/returns"     element={<ProtectedRoute roles={['admin']}><AdminReturns /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
