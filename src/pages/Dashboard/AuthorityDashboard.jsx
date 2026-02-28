import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import '../../styles/Dashboard.css'
import '../../styles/global.css'

const DEPT_INFO = {
  water:       { name: 'Water Supply',          icon: '💧' },
  electricity: { name: 'Electricity',           icon: '⚡' },
  roads:       { name: 'Road & Infrastructure', icon: '🛣️' },
  'road--infrastructure': { name: 'Road & Infrastructure', icon: '🛣️' },
  public:      { name: 'Public Services',       icon: '🌿' },
  'public-services': { name: 'Public Services', icon: '🌿' },
  sanitation:  { name: 'Sanitation',            icon: '🗑️' },
}

const STATUS_CLASSES = {
  'Submitted':    'sb-submitted',
  'Under Review': 'sb-underreview',
  'Assigned':     'sb-assigned',
  'In Progress':  'sb-inprogress',
  'On Hold':      'sb-onhold',
  'Resolved':     'sb-resolved',
  'Closed':       'sb-closed',
}
const PRIORITY_CLASSES = { Urgent: 'pb-urgent', High: 'pb-high', Normal: 'pb-normal', Low: 'pb-low' }
const PRIORITY_DOTS = { Urgent: '🔴', High: '🟠', Normal: '🔵', Low: '⚪' }

function calcSLA(created) {
  if (!created) return '—'
  const diff = Date.now() - new Date(created).getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(hours / 24)
  const hrs = hours % 24
  return `${days}d ${hrs}h ago`
}

export default function AuthorityDashboard() {
  const { user, profile, logout } = useAuth()
  const navigate = useNavigate()
  const [complaints, setComplaints] = useState([])
  const [categoriesMap, setCategoriesMap] = useState({})
  const [departmentName, setDepartmentName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [editData, setEditData] = useState({ status: '', remarks: '', assigned_officer: '', expected_resolution: '', beforeFiles: [], afterFiles: [] })

  useEffect(() => {
    if (!profile) return
    if (profile.role !== 'Authority') { setError('Only Authority users can access this dashboard.'); return }
    if (!profile.department_id) { setError('No department assigned. Please select a department during registration.'); return }
    fetchDepartmentName()
    fetchCategories()
    fetchComplaints()
  }, [profile])

  async function fetchDepartmentName() {
    try {
      const { data } = await supabase.from('departments').select('name').eq('id', profile.department_id).single()
      if (data?.name) setDepartmentName(data.name)
      else setDepartmentName(DEPT_INFO[profile.department_id]?.name || profile.department_id)
    } catch {
      setDepartmentName(DEPT_INFO[profile.department_id]?.name || profile.department_id)
    }
  }

  async function fetchCategories() {
    try {
      const { data } = await supabase.from('categories').select('*')
      const map = {}
      ;(data || []).forEach(c => { map[c.id] = c.name })
      setCategoriesMap(map)
    } catch {}
  }

  async function fetchComplaints() {
    setLoading(true)
    setError('')
    try {
      const { data } = await supabase
        .from('complaints')
        .select('*')
        .eq('department_id', profile.department_id)
        .order('created_at', { ascending: false })
      setComplaints(data || [])
    } catch (err) {
      setError('Failed to load complaints from database. Check your Supabase configuration.')
    } finally {
      setLoading(false)
    }
  }

  function openModal(c) {
    setSelectedComplaint(c)
    setEditData({
      status: c.status,
      remarks: '',
      assigned_officer: c.assigned_officer || '',
      expected_resolution: c.expected_resolution_date ? c.expected_resolution_date.split('T')[0] : '',
      beforeFiles: [],
      afterFiles: [],
    })
    setShowModal(true)
  }

  function handleFileChange(e, field) {
    setEditData(prev => ({ ...prev, [field]: Array.from(e.target.files) }))
  }

  async function handleUpdate(e) {
    e.preventDefault()
    if (!selectedComplaint) return
    setLoading(true)
    try {
      const uploadedUrls = []
      for (const file of [...editData.beforeFiles, ...editData.afterFiles]) {
        const fname = `${Date.now()}-${file.name}`
        const { error: upErr } = await supabase.storage
          .from('resolution-images')
          .upload(`complaints/${selectedComplaint.id}/${fname}`, file)
        if (!upErr) {
          const { data: urlData } = supabase.storage.from('resolution-images').getPublicUrl(`complaints/${selectedComplaint.id}/${fname}`)
          uploadedUrls.push(urlData.publicUrl)
        }
      }

      await supabase.from('complaint_history').insert({
        complaint_id: selectedComplaint.id,
        actor_id: profile.id,
        from_status: selectedComplaint.status,
        to_status: editData.status,
        note: editData.remarks,
        images: uploadedUrls,
      })

      const updates = { status: editData.status }
      if (editData.assigned_officer) updates.assigned_officer = editData.assigned_officer
      if (editData.expected_resolution) updates.expected_resolution_date = editData.expected_resolution
      await supabase.from('complaints').update(updates).eq('id', selectedComplaint.id)

      setShowModal(false)
      fetchComplaints()
    } catch (err) {
      setError(err.message || 'Update failed')
    } finally {
      setLoading(false)
    }
  }

  const deptKey = profile?.department_id || 'water'
  const deptInfo = DEPT_INFO[deptKey] || { name: departmentName || 'Department', icon: '🏛️' }

  const filtered = complaints.filter(c =>
    (!filterStatus || c.status === filterStatus) &&
    (!filterPriority || c.priority === filterPriority)
  )

  const newCount = complaints.filter(c => c.status === 'Submitted').length
  const inProgressCount = complaints.filter(c => ['Under Review', 'Assigned', 'In Progress'].includes(c.status)).length
  const resolvedCount = complaints.filter(c => ['Resolved', 'Closed'].includes(c.status)).length

  return (
    <div className="dash-layout">
      {/* Sidebar */}
      <div className="dash-sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-text">🏛️ CivicFlow</div>
          <div className="sidebar-dept">{deptInfo.icon} {deptInfo.name}</div>
        </div>
        <div className="sidebar-nav">
          <div className="sidebar-nav-item active"><span>📋</span> Complaint Queue</div>
          <div className="sidebar-nav-item" onClick={() => navigate('/complaint/new')}><span>➕</span> New Complaint</div>
          <div className="sidebar-divider" />
          <div className="sidebar-section-label">Departments</div>
          <div className="sidebar-nav-item" onClick={() => navigate('/department/water-supply')}><span>💧</span> Water Supply</div>
          <div className="sidebar-nav-item" onClick={() => navigate('/department/electricity')}><span>⚡</span> Electricity</div>
          <div className="sidebar-nav-item" onClick={() => navigate('/department/roads')}><span>🛣️</span> Roads</div>
          <div className="sidebar-nav-item" onClick={() => navigate('/department/public-services')}><span>🌿</span> Public Services</div>
          <div className="sidebar-divider" />
          <div className="sidebar-nav-item" onClick={() => { logout(); navigate('/') }}><span>🚪</span> Sign Out</div>
        </div>
      </div>

      {/* Main */}
      <div className="dash-main">
        <div className="dash-topbar">
          <div>
            <h1>{deptInfo.icon} {deptInfo.name} Department</h1>
            <p>Logged in as: {profile?.full_name || 'Officer'} • Last updated: just now</p>
          </div>
          <div className="dash-topbar-actions">
            <button className="btn btn-outline btn-sm" onClick={fetchComplaints}>🔄 Refresh</button>
            <button
              className="btn btn-sm"
              style={{ background: 'var(--gradient)', color: 'white', border: 'none' }}
              onClick={() => navigate('/complaint/new')}
            >
              + New Complaint
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>⚠️ {error}</div>}

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-card-num" style={{ color: 'var(--danger)' }}>{newCount}</div>
            <div className="stat-card-label">Submitted</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-num" style={{ color: 'var(--warning)' }}>{inProgressCount}</div>
            <div className="stat-card-label">In Progress</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-num" style={{ color: 'var(--success)' }}>{resolvedCount}</div>
            <div className="stat-card-label">Resolved</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-num" style={{ color: 'var(--primary)' }}>{complaints.length}</div>
            <div className="stat-card-label">Total</div>
          </div>
        </div>

        {/* Queue */}
        <div className="section-box">
          <div className="section-box-header">
            <h3>🗂️ Complaint Queue</h3>
            <div className="table-filters">
              <select className="filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="">All Statuses</option>
                {['Submitted','Under Review','Assigned','In Progress','On Hold','Resolved','Closed'].map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select className="filter-select" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
                <option value="">All Priorities</option>
                {['Urgent','High','Normal','Low'].map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-3)' }}>⏳ Loading complaints...</div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-3)' }}>
                {complaints.length === 0 ? 'No complaints assigned to your department yet.' : 'No complaints match the selected filters.'}
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Complaint ID</th>
                    <th>Citizen</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Age</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(c => (
                    <tr key={c.id}>
                      <td><span style={{ fontWeight: 700, color: 'var(--primary)', fontFamily: 'monospace', fontSize: '0.8rem' }}>{c.complaint_uuid || c.id?.slice(0,8)}</span></td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{c.citizen_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-3)' }}>{c.email}</div>
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-2)', maxWidth: '160px' }}>{categoriesMap[c.category_id] || '—'}</td>
                      <td>
                        <span className={`priority-badge ${PRIORITY_CLASSES[c.priority] || 'pb-normal'}`}>
                          {PRIORITY_DOTS[c.priority] || ''} {c.priority}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-3)' }}>
                        {c.gps_lat && c.gps_lng ? (
                          <a href={`https://www.google.com/maps?q=${c.gps_lat},${c.gps_lng}`} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>📍 View Map</a>
                        ) : c.address ? '📍 ' + c.address?.substring(0,20) : '—'}
                      </td>
                      <td><span className={`status-badge ${STATUS_CLASSES[c.status] || ''}`}>{c.status}</span></td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-3)' }}>{calcSLA(c.created_at)}</td>
                      <td><button className="btn-manage" onClick={() => openModal(c)}>Manage</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && selectedComplaint && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false) }}>
          <div className="modal">
            <div className="modal-header">
              <div>
                <h3>Manage Complaint</h3>
                <p>{selectedComplaint.citizen_name} — {selectedComplaint.priority} Priority</p>
              </div>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ background: '#F8FAFC', border: '1px solid var(--border)', borderRadius: '8px', padding: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Description</div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-2)', lineHeight: 1.5 }}>{selectedComplaint.description}</p>
                {selectedComplaint.images?.length > 0 && (
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                    {selectedComplaint.images.map((img, i) => (
                      <img key={i} src={img} alt="complaint" style={{ width: 80, height: 64, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--border)' }} />
                    ))}
                  </div>
                )}
              </div>
              <form onSubmit={handleUpdate}>
                <div className="form-group">
                  <label>📌 Status</label>
                  <select value={editData.status} onChange={e => setEditData(p => ({ ...p, status: e.target.value }))}>
                    {['Submitted','Under Review','Assigned','In Progress','On Hold','Resolved','Closed'].map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>👮 Assign Officer</label>
                  <input type="text" value={editData.assigned_officer} onChange={e => setEditData(p => ({ ...p, assigned_officer: e.target.value }))} placeholder="Officer name or ID" />
                </div>
                <div className="form-group">
                  <label>📅 Expected Resolution Date</label>
                  <input type="date" value={editData.expected_resolution} onChange={e => setEditData(p => ({ ...p, expected_resolution: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>📝 Remarks / Notes</label>
                  <textarea value={editData.remarks} onChange={e => setEditData(p => ({ ...p, remarks: e.target.value }))} placeholder="Add internal notes..." rows="3" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>📸 Before Images</label>
                    <input type="file" accept="image/*" multiple onChange={e => handleFileChange(e, 'beforeFiles')} />
                  </div>
                  <div className="form-group">
                    <label>📸 After Images</label>
                    <input type="file" accept="image/*" multiple onChange={e => handleFileChange(e, 'afterFiles')} />
                  </div>
                </div>
                <div className="modal-footer" style={{ padding: 0, paddingTop: '0.75rem', border: 'none' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" style={{ width: 'auto', padding: '0.6rem 1.5rem' }} disabled={loading}>
                    {loading ? '⏳ Saving...' : '✅ Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
