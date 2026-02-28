import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import '../../styles/Dashboard.css'
import '../../styles/global.css'

export default function CitizenDashboard() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Nav */}
      <nav className="topnav">
        <div className="nav-logo" onClick={() => navigate('/')}>🏛️ CivicFlow</div>
        <div className="nav-right">
          <div className="nav-user">
            <div className="nav-avatar">{(profile?.full_name || 'C')[0].toUpperCase()}</div>
            <span>{profile?.full_name || 'Citizen'}</span>
          </div>
          <button className="btn-nav-logout" onClick={() => { logout(); navigate('/') }}>Sign out</button>
        </div>
      </nav>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Welcome banner */}
        <div style={{ background: 'var(--gradient)', color: 'white', borderRadius: 'var(--radius-lg)', padding: '2rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.25rem' }}>
              Welcome, {profile?.full_name || 'Citizen'}!
            </h2>
            <p style={{ fontSize: '0.85rem', opacity: 0.85 }}>Manage your complaints and track their resolution status</p>
          </div>
          <button
            style={{ background: 'white', color: '#764ba2', border: 'none', borderRadius: '8px', padding: '0.75rem 1.5rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)', fontSize: '0.9rem' }}
            onClick={() => navigate('/complaint/new')}
          >
            + File New Complaint
          </button>
        </div>

        {/* Stats */}
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '2rem' }}>
          <div className="stat-card">
            <div className="stat-card-num" style={{ color: 'var(--primary)' }}>0</div>
            <div className="stat-card-label">Total Complaints</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-num" style={{ color: 'var(--success)' }}>0</div>
            <div className="stat-card-label">Resolved</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-num" style={{ color: 'var(--warning)' }}>0</div>
            <div className="stat-card-label">Pending</div>
          </div>
        </div>

        {/* Complaints list */}
        <div className="section-box">
          <div className="section-box-header">
            <h3>Your Complaints</h3>
          </div>
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-3)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📋</div>
            <p style={{ marginBottom: '0.75rem' }}>No complaints filed yet.</p>
            <button
              style={{ background: 'var(--gradient)', color: 'white', border: 'none', borderRadius: '8px', padding: '0.6rem 1.25rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)' }}
              onClick={() => navigate('/complaint/new')}
            >
              Submit your first complaint →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
