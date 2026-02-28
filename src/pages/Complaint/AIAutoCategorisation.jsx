import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import '../../styles/global.css'
import './AIAutoCategorisation.css'

const STEPS = [
  'Reading complaint description',
  'Identifying problem type & keywords',
  'Assessing severity & intensity',
  'Matching to correct department',
  'Preparing categorization report',
]

const PRIORITY_CONFIG = {
  Urgent: { class: 'badge-urgent', dot: '🔴', sla: '24 hours' },
  High:   { class: 'badge-high',   dot: '🟠', sla: '48 hours' },
  Normal: { class: 'badge-normal', dot: '🔵', sla: '5 working days' },
  Low:    { class: 'badge-low',    dot: '⚪', sla: '10 working days' },
}

export default function AIAutoCategorisation() {
  const location = useLocation()
  const navigate = useNavigate()
  const data = location.state
  const [phase, setPhase] = useState('processing') // 'processing' | 'result'
  const [currentStep, setCurrentStep] = useState(0)
  const [doneSteps, setDoneSteps] = useState([])
  const [confWidth, setConfWidth] = useState(0)

  useEffect(() => {
    if (!data) { navigate('/complaint/new'); return }
    runAnimation()
  }, [])

  const runAnimation = () => {
    let step = 0
    const advance = () => {
      if (step < STEPS.length) {
        setCurrentStep(step)
        step++
        setTimeout(advance, 700 + Math.random() * 300)
      } else {
        setDoneSteps([0, 1, 2, 3, 4])
        setCurrentStep(-1)
        setTimeout(() => {
          setPhase('result')
          setTimeout(() => setConfWidth(data?.confidence || 88), 300)
        }, 400)
      }
      if (step > 0) setDoneSteps(prev => [...prev, step - 1])
    }
    setTimeout(advance, 300)
  }

  const handleForward = () => {
    const deptSlugMap = {
      'Water Supply':          '/department/water-supply',
      'Water':                 '/department/water-supply',
      'Electricity':           '/department/electricity',
      'Road & Infrastructure': '/department/roads',
      'Roads & Infrastructure':'/department/roads',
      'Public Services':       '/department/public-services',
      'Sanitation':            '/department/public-services',
    }
    const slug = deptSlugMap[data?.department_name] || '/dashboard/authority'
    navigate(slug, { state: { complaintData: data } })
  }

  const pc = PRIORITY_CONFIG[data?.priority] || PRIORITY_CONFIG.Normal

  if (!data) return null

  return (
    <div className="ai-page">
      {/* Progress steps */}
      <div className="ai-progress-bar">
        <div className="ap-step done"><div className="ap-dot">✓</div><span>Details</span></div>
        <div className="ap-line done" />
        <div className={`ap-step ${phase === 'processing' ? 'active' : 'done'}`}>
          <div className="ap-dot">{phase === 'result' ? '✓' : '2'}</div>
          <span>AI Review</span>
        </div>
        <div className={`ap-line ${phase === 'result' ? 'done' : ''}`} />
        <div className={`ap-step ${phase === 'result' ? 'active' : ''}`}>
          <div className="ap-dot">3</div>
          <span>Department</span>
        </div>
      </div>

      {/* Processing card */}
      {phase === 'processing' && (
        <div className="ai-processing-card">
          <div className="ai-orb">🤖</div>
          <h2>Gemini AI is Analyzing...</h2>
          <p>Reading your complaint to determine department, category, and urgency</p>
          <ul className="ai-step-list">
            {STEPS.map((label, i) => (
              <li key={i} className={doneSteps.includes(i) ? 'done' : i === currentStep ? 'running' : ''}>
                <div className={`step-icon ${doneSteps.includes(i) ? 'done' : i === currentStep ? 'running' : ''}`}>
                  {doneSteps.includes(i) ? '✓' : i + 1}
                </div>
                {label}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Result card */}
      {phase === 'result' && (
        <div className="ai-result">
          <div className="alert alert-success">✅ AI categorization complete! Review the result and forward to the department.</div>

          {/* Complaint summary */}
          <div className="complaint-summary">
            <h4>📋 Submitted Complaint</h4>
            <div className="cs-row"><span className="cs-key">Citizen</span><span className="cs-val">{data.citizen_name}</span></div>
            <div className="cs-row"><span className="cs-key">Contact</span><span className="cs-val">{data.contact_number}</span></div>
            <div className="cs-row"><span className="cs-key">Address</span><span className="cs-val">{data.address}</span></div>
            <div className="cs-row">
              <span className="cs-key">Description</span>
              <span className="cs-val cs-desc">{data.description?.length > 120 ? data.description.substring(0, 120) + '...' : data.description}</span>
            </div>
            {data.images?.length > 0 && (
              <div className="cs-images">
                {data.images.map((img, i) => <img key={i} src={img} alt={`photo-${i}`} className="cs-img" />)}
              </div>
            )}
          </div>

          {/* AI Results grid */}
          <div className="result-grid">
            <div className="result-card highlight">
              <div className="result-card-label">🏢 Department Assigned</div>
              <div className="result-card-value">{data.department_name || 'Public Services'}</div>
              <div className="result-card-sub">Automatically matched by Gemini AI</div>
            </div>
            <div className="result-card">
              <div className="result-card-label">🔖 Problem Category</div>
              <div className="result-card-value">{data.category || 'General Issue'}</div>
              <div style={{ marginTop: '8px' }}>
                <span className={`badge ${pc.class}`}>{pc.dot} {data.priority || 'Normal'} Priority</span>
              </div>
            </div>
            <div className="result-card">
              <div className="result-card-label">⏱️ Estimated SLA</div>
              <div className="result-card-value">{data.sla || pc.sla}</div>
              <div className="result-card-sub">Based on priority level</div>
            </div>
            <div className="result-card">
              <div className="result-card-label">📊 AI Confidence</div>
              <div className="confidence-row">
                <div className="conf-bar-wrap"><div className="conf-bar-fill" style={{ width: confWidth + '%' }} /></div>
                <span className="conf-pct">{data.confidence || 88}%</span>
              </div>
              <div className="result-card-sub" style={{ marginTop: '4px' }}>
                {data.source === 'gemini' ? 'Gemini AI analysis' : 'Keyword analysis'}
              </div>
            </div>
          </div>

          {/* Reasoning */}
          <div className="reasoning-box">
            <label>🧠 AI Reasoning</label>
            <p>{data.reasoning || 'Complaint has been analyzed and categorized based on the description provided.'}</p>
          </div>

          {/* Actions */}
          <div className="ai-actions">
            <button className="btn btn-outline" onClick={() => navigate('/complaint/new')}>← Edit Complaint</button>
            <button className="btn btn-primary" style={{ width: 'auto', padding: '0.75rem 2rem' }} onClick={handleForward}>
              📤 Forward to {data.department_name || 'Department'} →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
