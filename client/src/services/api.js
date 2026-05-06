import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token from localStorage on every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Auth ─────────────────────────────────────────────────
export const register    = data  => api.post('/auth/register', data)
export const login       = data  => api.post('/auth/login', data)
export const getMe       = ()    => api.get('/auth/me')
export const updateProfile = d => api.patch('/auth/profile', d)
export const changePassword= d => api.patch('/auth/password', d)

// ── Products ─────────────────────────────────────────────
export const getProducts   = params => api.get('/products', { params })
export const getProduct    = id     => api.get(`/products/${id}`)
export const getCategories = ()     => api.get('/products/categories')

// ── Cart ─────────────────────────────────────────────────
export const getCart       = ()            => api.get('/cart')
export const addToCart     = data          => api.post('/cart/items', data)
export const updateCartItem = (id, qty)   => api.patch(`/cart/items/${id}`, { quantity: qty })
export const removeCartItem = id          => api.delete(`/cart/items/${id}`)
export const validateCoupon = code        => api.post('/cart/coupon', { code })

// ── Orders ───────────────────────────────────────────────
export const placeOrder    = data => api.post('/orders', data)
export const getOrders     = ()   => api.get('/orders')
export const getOrder      = id   => api.get(`/orders/${id}`)
export const cancelSubOrder= id   => api.post(`/orders/${id}/cancel`)
export const returnSubOrder= (id,reason) => api.post(`/orders/${id}/return`, { reason })
export const getAddresses  = ()   => api.get('/orders/addresses/list')
export const addAddress    = d    => api.post('/orders/addresses/new', d)

// ── Reviews ──────────────────────────────────────────────
export const submitReview  = data => api.post('/reviews', data)
export const getReviews    = pid  => api.get('/reviews', { params: { productId: pid } })
export const postResponse  = (id, body) => api.post(`/reviews/${id}/response`, { body })

// ── Wishlist ─────────────────────────────────────────────
export const getWishlist   = ()   => api.get('/wishlist')
export const addToWishlist = pid  => api.post('/wishlist', { product_id: pid })
export const removeWishlist= pid  => api.delete(`/wishlist/${pid}`)

// ── Seller ───────────────────────────────────────────────
export const getSellerDashboard = ()   => api.get('/seller/dashboard')
export const getSellerInventory = ()   => api.get('/seller/inventory')
export const getSellerOrders    = params => api.get('/seller/orders', { params })
export const getSellerOrder     = id   => api.get(`/seller/orders/${id}`)
export const updateOrderStatus  = (id, data) => api.patch(`/seller/orders/${id}/status`, data)
export const getSellerProducts  = ()   => api.get('/seller/products')
export const createProduct      = d    => api.post('/seller/products', d)
export const updateProduct      = (id, d) => api.patch(`/seller/products/${id}`, d)
export const deleteProduct      = id   => api.delete(`/seller/products/${id}`)

// ── Admin ────────────────────────────────────────────────
export const getAdminStats     = ()      => api.get('/admin/stats')
export const getAdminUsers     = params  => api.get('/admin/users', { params })
export const updateUserStatus  = (id, s) => api.patch(`/admin/users/${id}/status`, { status: s })
export const getAdminOrders    = params  => api.get('/admin/orders', { params })
export const getReturns        = ()      => api.get('/admin/returns')
export const processReturn     = (id, d) => api.post(`/admin/returns/${id}/process`, d)
export const getCoupons        = ()      => api.get('/admin/coupons')
export const createCoupon      = d       => api.post('/admin/coupons', d)
export const toggleCoupon      = (id, a) => api.patch(`/admin/coupons/${id}`, { is_active: a })
export const getAdminCategories= ()      => api.get('/admin/categories')
export const createCategory    = d       => api.post('/admin/categories', d)
export const createSubcategory = d       => api.post('/admin/subcategories', d)
export const getCommissionRates= ()      => api.get('/admin/commission-rates')
export const updateCommission  = d       => api.put('/admin/commission-rates', d)

export default api
