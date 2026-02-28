import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import '../../styles/Dashboard.css'
import '../../styles/global.css'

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

export default function DepartmentTemplate({ deptName, deptIcon, deptId }) {
  const location = useLocation()
  const navigate = useNavigate()
  const complaintData = location.state?.complaintData

  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [editData, setEditData] = useState({ status: '', remarks: '', assigned_officer: '', expected_resolution: '' })
  const [showModal, setShowModal] = useState(false)
  const [updateLoading, setUpdateLoading] = useState(false)

  useEffect(() => { fetchComplaints() }, [])

  async function fetchComplaints() {
    setLoading(true)
    try {
      // Try to fetch by department name first, then by ID
      let query = supabase.from('complaints').select('*').order('created_at', { ascending: false })
      const { data: deptData } = await supabase.from('departments').select('id').eq('name', deptName).single()
      if (deptData?.id) {
        const { data } = await query.eq('department_id', deptData.id)
        setComplaints(data || [])
      } else {
        const { data } = await query.eq('department_id', deptId)
        setComplaints(data || [])
      }
    } catch (err) {
      console.error('Error fetching complaints:', err)
      setComplaints([])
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
    })
    setShowModal(true)
  }

  async function handleUpdate(e) {
    e.preventDefault()
    if (!selectedComplaint) return
    setUpdateLoading(true)
    try {
      const updates = { status: editData.status }
      if (editData.assigned_officer) updates.assigned_officer = editData.assigned_officer
      if (editData.expected_resolution) updates.expected_resolution_date = editData.expected_resolution
      await supabase.from('complaints').update(updates).eq('id', selectedComplaint.id)
      setShowModal(false)
      fetchComplaints()
    } catch (err) {
      console.error('Update error:', err)
    } finally {
      setUpdateLoading(false)
    }
  }

  const newC = complaints.filter(c => c.status === 'Submitted').length
  const inP = complaints.filter(c => ['Under Review','Assigned','In Progress'].includes(c.status)).length
  const res = complaints.filter(c => ['Resolved','Closed'].includes(c.status)).length

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Nav */}
      <nav className="topnav">
        <div className="nav-logo" onClick={() => navigate('/')}>🏛️ CivicFlow</div>
        <div className="nav-right">
          <button className="btn-nav-logout" onClick={() => navigate('/dashboard/authority')}>← Back to Dashboard</button>
        </div>
      </nav>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-1)' }}>
            {deptIcon} {deptName} Department
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-3)', marginTop: '4px' }}>Complaint management dashboard</p>
        </div>

        {/* Newly forwarded complaint highlight */}
        {complaintData && (
          <div style={{ background: '#EFF6FF', border: '2px solid #BFDBFE', borderRadius: 'var(--radius)', padding: '1.5rem', marginBottom: '2rem' }}>
            <div style={{ fontWeight: 700, color: 'var(--primary)', marginBottom: '0.75rem', fontSize: '1rem' }}>📥 Complaint Just Forwarded by AI</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.875rem' }}>
              <div>
                <p><strong>Citizen:</strong> {complaintData.citizen_name}</p>
                <p><strong>Contact:</strong> {complaintData.contact_number}</p>
                <p><strong>Email:</strong> {complaintData.email}</p>
                <p><strong>Location:</strong> {complaintData.address}</p>
              </div>
              <div>
                <p><strong>Description:</strong> {complaintData.description?.substring(0,120)}...</p>
                <p><strong>Priority:</strong> <span style={{ color: complaintData.priority === 'Urgent' ? 'var(--danger)' : complaintData.priority === 'High' ? 'var(--warning)' : 'var(--primary)', fontWeight: 700 }}>{complaintData.priority}</span></p>
                <p><strong>AI Category:</strong> {complaintData.category}</p>
              </div>
            </div>
            {complaintData.images?.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <strong style={{ fontSize: '0.8rem' }}>📸 Evidence:</strong>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                  {complaintData.images.map((img, i) => (
                    <img key={i} src={img} alt={`complaint-${i}`} style={{ width: 80, height: 64, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stats */}
        <div className="stats-grid" style={{ marginBottom: '2rem' }}>
          <div className="stat-card"><div className="stat-card-num" style={{ color: 'var(--danger)' }}>{newC}</div><div className="stat-card-label">New</div></div>
          <div className="stat-card"><div className="stat-card-num" style={{ color: 'var(--warning)' }}>{inP}</div><div className="stat-card-label">In Progress</div></div>
          <div className="stat-card"><div className="stat-card-num" style={{ color: 'var(--success)' }}>{res}</div><div className="stat-card-label">Resolved</div></div>
          <div className="stat-card"><div className="stat-card-num" style={{ color: 'var(--primary)' }}>{complaints.length}</div><div className="stat-card-label">Total</div></div>
        </div>

        {/* Table */}
        <div className="section-box">
          <div className="section-box-header">
            <h3>📋 All Complaints ({complaints.length})</h3>
            <button className="btn btn-outline btn-sm" onClick={fetchComplaints}>🔄 Refresh</button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-3)' }}>⏳ Loading complaints...</div>
            ) : complaints.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-3)' }}>No complaints assigned to this department yet.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th><th>Citizen</th><th>Description</th><th>Priority</th>
                    <th>Location</th><th>Status</th><th>Date</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map(c => (
                    <tr key={c.id}>
                      <td><span style={{ fontWeight: 700, color: 'var(--primary)', fontFamily: 'monospace', fontSize: '0.8rem' }}>{c.complaint_uuid || c.id?.slice(0,8)}</span></td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.citizen_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-3)' }}>{c.contact_number}</div>
                      </td>
                      <td style={{ maxWidth: '180px', fontSize: '0.82rem', color: 'var(--text-2)' }}>{c.description?.substring(0,60)}...</td>
                      <td><span className={`priority-badge ${PRIORITY_CLASSES[c.priority] || 'pb-normal'}`}>{PRIORITY_DOTS[c.priority] || ''} {c.priority}</span></td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-3)' }}>
                        {c.gps_lat ? <a href={`https://www.google.com/maps?q=${c.gps_lat},${c.gps_lng}`} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>📍 View</a> : c.address?.substring(0,20)}
                      </td>
                      <td><span className={`status-badge ${STATUS_CLASSES[c.status] || ''}`}>{c.status}</span></td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-3)' }}>{c.created_at?.split('T')[0]}</td>
                      <td><button className="btn-manage" onClick={() => openModal(c)}>Manage</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Manage Modal */}
      {showModal && selectedComplaint && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowModal(false) }}>
          <div className="modal">
            <div className="modal-header">
              <div>
                <h3>Manage Complaint</h3>
                <p>{selectedComplaint.citizen_name} — {selectedComplaint.priority} Priority</p>
              </div>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ background: '#F8FAFC', border: '1px solid var(--border)', borderRadius: 8, padding: '1rem', marginBottom: '1rem', fontSize: '0.875rem', color: 'var(--text-2)', lineHeight: 1.5 }}>
                {selectedComplaint.description}
              </div>
              <form onSubmit={handleUpdate}>
                <div className="form-group">
                  <label>📌 Status</label>
                  <select value={editData.status} onChange={e => setEditData(p => ({ ...p, status: e.target.value }))}>
                    {['Submitted','Under Review','Assigned','In Progress','On Hold','Resolved','Closed'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>👮 Assign Officer</label>
                  <input type="text" value={editData.assigned_officer} onChange={e => setEditData(p => ({ ...p, assigned_officer: e.target.value }))} placeholder="Officer name or ID" />
                </div>
                <div className="form-group">
                  <label>📅 Expected Resolution</label>
                  <input type="date" value={editData.expected_resolution} onChange={e => setEditData(p => ({ ...p, expected_resolution: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>📝 Remarks</label>
                  <textarea value={editData.remarks} onChange={e => setEditData(p => ({ ...p, remarks: e.target.value }))} rows="3" placeholder="Internal notes..." />
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', paddingTop: '0.75rem' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" style={{ width: 'auto', padding: '0.6rem 1.5rem' }} disabled={updateLoading}>
                    {updateLoading ? '⏳ Saving...' : '✅ Save Changes'}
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
