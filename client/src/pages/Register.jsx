import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Register() {
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'buyer', business_name: '' })
  const [loading, setLoading] = useState(false)
  const { loginUser } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const upd = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await register({ ...form, email: form.email.trim().toLowerCase() })
      const { token, role, ...userData } = res.data.data
      loginUser(token, { ...userData, role })
      toast('Account created!', 'success')
      navigate(role === 'seller' ? '/seller' : '/')
    } catch (err) {
      toast(err.response?.data?.error || 'Registration failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--clr-bg)', padding: 'var(--sp-4)' }}>
      <div style={{ width: '100%', maxWidth: 460 }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--sp-8)' }}>
          <Link to="/" className="navbar-logo" style={{ fontSize: 'var(--fs-3xl)' }}>ShopMart</Link>
          <p style={{ color: 'var(--clr-text-muted)', marginTop: 'var(--sp-2)' }}>Create your account</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" placeholder="John Doe" required value={form.full_name} onChange={upd('full_name')} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" placeholder="you@example.com" required value={form.email} onChange={upd('email')} />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" placeholder="Min 8 characters" required value={form.password} onChange={upd('password')} />
            </div>
            <div className="form-group">
              <label className="form-label">Account Type</label>
              <select className="form-select" value={form.role} onChange={upd('role')}>
                <option value="buyer">Buyer - I want to shop</option>
                <option value="seller">Seller - I want to sell</option>
              </select>
            </div>
            {form.role === 'seller' && (
              <div className="form-group">
                <label className="form-label">Business Name</label>
                <input className="form-input" placeholder="Your Store Name" required value={form.business_name} onChange={upd('business_name')} />
              </div>
            )}
            <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
          <div className="divider" />
          <p style={{ textAlign: 'center', fontSize: 'var(--fs-sm)', color: 'var(--clr-text-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--clr-primary)', fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
