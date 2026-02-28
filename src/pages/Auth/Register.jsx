import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import '../../styles/Auth.css'
import '../../styles/global.css'

export default function Register() {
  const [searchParams] = useSearchParams()
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    address: '',
    role: searchParams.get('role') === 'authority' ? 'Authority' : 'Citizen',
    departmentId: '',
  })
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const navigate = useNavigate()

  // Static department list (used when Supabase is not configured)
  const staticDepts = [
    { id: 'water', name: 'Water Supply' },
    { id: 'electricity', name: 'Electricity' },
    { id: 'roads', name: 'Road & Infrastructure' },
    { id: 'public', name: 'Public Services' },
    { id: 'sanitation', name: 'Sanitation' },
  ]

  useEffect(() => {
    fetchDepartments()
  }, [])

  const fetchDepartments = async () => {
    try {
      const { data } = await supabase.from('departments').select('*')
      setDepartments(data && data.length > 0 ? data : staticDepts)
    } catch {
      setDepartments(staticDepts)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!formData.fullName.trim()) { setError('Full name is required'); return }
    if (!formData.email.trim()) { setError('Email is required'); return }
    if (formData.role === 'Authority' && !formData.departmentId) { setError('Please select your department'); return }

    setLoading(true)
    try {
      const profile = {
        id: formData.email,
        full_name: formData.fullName,
        email: formData.email,
        role: formData.role,
        address: formData.address || null,
        department_id: formData.departmentId || null,
      }
      localStorage.setItem('fake_user', JSON.stringify(profile))
      localStorage.setItem('current_user', JSON.stringify(profile))
      setSuccess('Account created! Redirecting...')

      setTimeout(() => {
        if (formData.role === 'Citizen') navigate('/complaint/new')
        else navigate('/dashboard/authority')
      }, 900)
    } catch (err) {
      setError(err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-layout">
      {/* Left panel */}
      <div className="auth-panel">
        <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🏛️</div>
        <h2>Join CivicFlow</h2>
        <p>Help build a better city. Report issues directly to the right department and track every step toward resolution.</p>
        <div className="auth-feature">
          <div className="auth-feature-icon">🤖</div>
          <div className="auth-feature-text">
            <h4>AI-Powered Routing</h4>
            <p>Gemini AI categorizes your complaint instantly</p>
          </div>
        </div>
        <div className="auth-feature">
          <div className="auth-feature-icon">⚡</div>
          <div className="auth-feature-text">
            <h4>Fast Resolution</h4>
            <p>Direct routing means faster department action</p>
          </div>
        </div>
        <div className="auth-feature">
          <div className="auth-feature-icon">📍</div>
          <div className="auth-feature-text">
            <h4>GPS Tracking</h4>
            <p>Precise location for quicker field response</p>
          </div>
        </div>
      </div>

      {/* Form area */}
      <div className="auth-form-area">
        <div className="auth-form-box">
          <div className="auth-logo">🏛️ CivicFlow</div>
          <h2>Create Account</h2>
          <p className="auth-subtitle">Get started — it only takes a minute</p>

          {error && <div className="alert alert-error">❌ {error}</div>}
          {success && <div className="alert alert-success">✅ {success}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>👤 Full Name</label>
              <input name="fullName" type="text" value={formData.fullName} onChange={handleChange} placeholder="Your full name" required disabled={loading} />
            </div>
            <div className="form-group">
              <label>✉️ Email Address</label>
              <input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="your@email.com" required disabled={loading} />
            </div>
            <div className="form-group">
              <label>🎭 Role</label>
              <select name="role" value={formData.role} onChange={handleChange} disabled={loading}>
                <option value="Citizen">Citizen — Report Issues</option>
                <option value="Authority">Authority Officer — Manage Complaints</option>
              </select>
            </div>
            {formData.role === 'Authority' && (
              <div className="form-group">
                <label>🏢 Department</label>
                <select name="departmentId" value={formData.departmentId} onChange={handleChange} disabled={loading}>
                  <option value="">— Select Department —</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="form-group">
              <label>📍 Address</label>
              <textarea name="address" value={formData.address} onChange={handleChange} rows="2" placeholder="Your area / locality" disabled={loading} />
            </div>
            <button type="submit" className="btn-auth-primary" disabled={loading}>
              {loading ? '⏳ Creating Account...' : 'Register →'}
            </button>
          </form>

          <div className="auth-link-row">
            Already registered? <span onClick={() => navigate('/login')}>Sign in here</span>
          </div>
        </div>
      </div>
    </div>
  )
}
