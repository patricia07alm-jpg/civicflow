import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../../styles/Auth.css'
import '../../styles/global.css'

export default function Login() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim()) { setError('Please enter your email'); return }
    setLoading(true)
    try {
      const raw = localStorage.getItem('current_user') || localStorage.getItem('fake_user')
      if (!raw) { setError('No account found. Please register first.'); setLoading(false); return }
      const profile = JSON.parse(raw)
      if (profile.email !== email.trim()) { setError('Email not found. Please check or register.'); setLoading(false); return }
      localStorage.setItem('current_user', JSON.stringify(profile))
      setSuccess('Signed in! Redirecting...')
      setTimeout(() => {
        if (profile.role === 'Citizen') navigate('/complaint/new')
        else navigate('/dashboard/authority')
      }, 700)
    } catch (err) {
      setError('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const demoLogin = (role) => {
    const profile = role === 'citizen'
      ? { id: 'demo-citizen', full_name: 'Demo Citizen', email: 'citizen@demo.com', role: 'Citizen' }
      : { id: 'demo-authority', full_name: 'Officer Priya Patel', email: 'authority@demo.com', role: 'Authority', department_id: 'water' }
    localStorage.setItem('current_user', JSON.stringify(profile))
    localStorage.setItem('fake_user', JSON.stringify(profile))
    setSuccess('Demo mode active! Redirecting...')
    setTimeout(() => {
      if (role === 'citizen') navigate('/complaint/new')
      else navigate('/dashboard/authority')
    }, 600)
  }

  return (
    <div className="auth-layout">
      <div className="auth-panel">
        <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🔐</div>
        <h2>Welcome Back</h2>
        <p>Sign in to continue managing civic complaints or filing new ones.</p>
        <div className="auth-feature">
          <div className="auth-feature-icon">👥</div>
          <div className="auth-feature-text">
            <h4>Citizens</h4>
            <p>Track your submitted complaints and their resolution status</p>
          </div>
        </div>
        <div className="auth-feature">
          <div className="auth-feature-icon">⚖️</div>
          <div className="auth-feature-text">
            <h4>Authorities</h4>
            <p>View your department queue and manage incoming issues</p>
          </div>
        </div>
      </div>
      <div className="auth-form-area">
        <div className="auth-form-box">
          <div className="auth-logo">🏛️ CivicFlow</div>
          <h2>Sign In</h2>
          <p className="auth-subtitle">Enter your registered email to continue</p>
          {error && <div className="alert alert-error">❌ {error}</div>}
          {success && <div className="alert alert-success">✅ {success}</div>}
          <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
            💡 Demo: Use the same email you registered with. No password required for this prototype.
          </div>
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>✉️ Email Address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" required disabled={loading} />
            </div>
            <button type="submit" className="btn-auth-primary" disabled={loading}>
              {loading ? '⏳ Signing in...' : 'Sign In →'}
            </button>
          </form>
          <div className="auth-link-row">
            No account yet? <span onClick={() => navigate('/register')}>Register here</span>
          </div>
          <div className="demo-links">
            <span onClick={() => demoLogin('citizen')}>🚀 Demo as Citizen</span>
            <span onClick={() => demoLogin('authority')}>🚀 Demo as Authority</span>
          </div>
        </div>
      </div>
    </div>
  )
}
