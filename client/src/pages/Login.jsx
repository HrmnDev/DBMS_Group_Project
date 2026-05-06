import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const { loginUser } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await login({ ...form, email: form.email.trim().toLowerCase() })
      const { token, role, ...userData } = res.data.data
      loginUser(token, { ...userData, role })
      toast('Welcome back!', 'success')
      if (role === 'admin')  navigate('/admin')
      else if (role === 'seller') navigate('/seller')
      else navigate('/')
    } catch (err) {
      toast(err.response?.data?.error || 'Login failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--clr-bg)', padding: 'var(--sp-4)' }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--sp-8)' }}>
          <Link to="/" className="navbar-logo" style={{ fontSize: 'var(--fs-3xl)' }}>ShopMart</Link>
          <p style={{ color: 'var(--clr-text-muted)', marginTop: 'var(--sp-2)' }}>Sign in to your account</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
            <div className="form-group">
              <label className="form-label">Email address</label>
              <input className="form-input" type="email" placeholder="you@example.com" required
                value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" placeholder="Password" required
                value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
            </div>

            <div className="alert alert-info" style={{ fontSize: 'var(--fs-xs)', padding: 'var(--sp-3)' }}>
              <strong>Demo accounts</strong> (password: <code>Password@123</code>)<br/>
              Admin: admin@shopmart.com &nbsp;|&nbsp; Seller: rahul@techmart.com &nbsp;|&nbsp; Buyer: ananya@gmail.com
            </div>

            <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="divider" />
          <p style={{ textAlign: 'center', fontSize: 'var(--fs-sm)', color: 'var(--clr-text-muted)' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: 'var(--clr-primary)', fontWeight: 600 }}>Create one</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
