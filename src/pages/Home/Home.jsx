import { useNavigate } from 'react-router-dom'
import './Home.css'

export default function Home() {
  const navigate = useNavigate()

  return (
    <div className="home-page">
      {/* ── HERO ── */}
      <section className="hero">
        <div className="hero-badge">🤖 Powered by Gemini AI</div>
        <h1>Smart Civic Grievance<br /><span>Resolution Platform</span></h1>
        <p>
          Submit your complaint once. Gemini AI instantly categorizes it and routes
          it to the right department. Track resolution in real-time.
        </p>
        <div className="hero-ctas">
          <button className="btn-hero btn-hero-white" onClick={() => navigate('/register')}>
            📝 File a Complaint
          </button>
          <button className="btn-hero btn-hero-outline" onClick={() => navigate('/login')}>
            🔐 Sign In
          </button>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="flow-section">
        <div className="section-label">How It Works</div>
        <div className="section-title">From Complaint to Resolution</div>
        <div className="section-sub">
          A seamless four-step process powered by AI to ensure every civic issue
          reaches the right authority fast.
        </div>
        <div className="flow-steps">
          {[
            { n: '1', title: 'Submit Complaint', desc: 'Citizen fills in details with photos & GPS location' },
            { n: '2', title: 'AI Categorizes', desc: 'Gemini AI reads description, assigns dept & priority' },
            { n: '3', title: 'Auto-Routed', desc: 'Complaint appears instantly in the correct department' },
            { n: '4', title: 'Resolved', desc: 'Authority updates status; citizen is kept informed' },
          ].map(s => (
            <div className="flow-step" key={s.n}>
              <div className="flow-step-num">{s.n}</div>
              <h4>{s.title}</h4>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── ROLE SELECTION ── */}
      <section className="role-section">
        <div className="section-label">Choose Your Role</div>
        <div className="section-title">Who Are You?</div>
        <div className="section-sub">Select your role to get started with CivicFlow</div>
        <div className="role-cards">
          <div className="role-card" onClick={() => navigate('/register?role=citizen')}>
            <div className="role-card-icon">👤</div>
            <h3>Citizen</h3>
            <p>Register to file complaints about water, electricity, roads, sanitation and more. Track status live.</p>
            <div className="role-tag">Register &amp; Report</div>
          </div>
          <div className="role-card" onClick={() => navigate('/register?role=authority')}>
            <div className="role-card-icon">🏛️</div>
            <h3>Authority Officer</h3>
            <p>Access your department dashboard to view, assign, and resolve AI-routed complaints.</p>
            <div className="role-tag">Manage Complaints</div>
          </div>
        </div>
        <p className="home-login-link">
          Already have an account?{' '}
          <span onClick={() => navigate('/login')}>Sign in here →</span>
        </p>
      </section>

      {/* ── FOOTER ── */}
      <footer className="home-footer">
        <div>🏛️ <strong>CivicFlow</strong> — AI-Driven Grievance Resolution System</div>
        <div>Built with React + Gemini AI + Supabase</div>
      </footer>
    </div>
  )
}
