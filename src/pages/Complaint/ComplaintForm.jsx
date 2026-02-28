import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { classifyComplaint } from '../../lib/gemini'
import '../../styles/ComplaintForm.css'
import '../../styles/global.css'

export default function ComplaintForm() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [departments, setDepartments] = useState([])
  const [formData, setFormData] = useState({
    citizen_name: '',
    contact_number: '',
    email: '',
    address: '',
    description: '',
    gpsLat: '',
    gpsLng: '',
  })
  const [images, setImages] = useState([])
  const [imagePreviews, setImagePreviews] = useState([])
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cameraActive, setCameraActive] = useState(false)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    if (profile) {
      setFormData(prev => ({
        ...prev,
        citizen_name: profile.full_name || '',
        email: profile.email || '',
        address: profile.address || '',
      }))
    }
    fetchDepartments()
    getGPS()
  }, [profile])

  useEffect(() => {
    const urls = images.map(img => URL.createObjectURL(img))
    setImagePreviews(urls)
    return () => urls.forEach(u => URL.revokeObjectURL(u))
  }, [images])

  const fetchDepartments = async () => {
    try {
      const { data } = await supabase.from('departments').select('id,name')
      setDepartments(data || [
        { id: 'water', name: 'Water Supply' },
        { id: 'electricity', name: 'Electricity' },
        { id: 'roads', name: 'Road & Infrastructure' },
        { id: 'public', name: 'Public Services' },
        { id: 'sanitation', name: 'Sanitation' },
      ])
    } catch {
      setDepartments([
        { id: 'water', name: 'Water Supply' },
        { id: 'electricity', name: 'Electricity' },
        { id: 'roads', name: 'Road & Infrastructure' },
        { id: 'public', name: 'Public Services' },
        { id: 'sanitation', name: 'Sanitation' },
      ])
    }
  }

  const getGPS = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => setFormData(prev => ({
        ...prev,
        gpsLat: pos.coords.latitude.toString(),
        gpsLng: pos.coords.longitude.toString(),
      })),
      () => setFormData(prev => ({ ...prev, gpsLat: '18.5204', gpsLng: '73.8567' }))
    )
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleImageUpload = (e) => setImages(Array.from(e.target.files))
  const handleDocUpload = (e) => setDocuments(Array.from(e.target.files))

  const handleStartCamera = async () => {
    setCameraActive(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      if (videoRef.current) videoRef.current.srcObject = stream
    } catch (err) {
      setError('Camera access denied: ' + err.message)
      setCameraActive(false)
    }
  }

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d')
      ctx.drawImage(videoRef.current, 0, 0, 320, 240)
      canvasRef.current.toBlob(blob => {
        if (blob) setImages(prev => [...prev, new File([blob], `capture_${Date.now()}.png`, { type: 'image/png' })])
      }, 'image/png')
    }
    handleStopCamera()
  }

  const handleStopCamera = () => {
    setCameraActive(false)
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop())
      videoRef.current.srcObject = null
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!formData.citizen_name || !formData.contact_number || !formData.email || !formData.address) {
      setError('Please fill in all required fields.')
      return
    }
    if (!formData.description.trim()) {
      setError('Please provide a detailed description of the issue.')
      return
    }
    if (images.length === 0) {
      setError('Please upload at least one photo as evidence.')
      return
    }
    setLoading(true)
    try {
      // Upload images to Supabase Storage (if configured)
      const imageUrls = []
      for (const img of images) {
        if (!img.size) continue
        try {
          const fileName = `${Date.now()}-${img.name}`
          const { error: upErr } = await supabase.storage
            .from('complaint-images')
            .upload(`complaints/${fileName}`, img, { cacheControl: '3600', upsert: true })
          if (!upErr) {
            const { data: urlData } = supabase.storage.from('complaint-images').getPublicUrl(`complaints/${fileName}`)
            if (urlData?.publicUrl) imageUrls.push(urlData.publicUrl)
          }
        } catch { /* skip failed upload, continue */ }
      }

      // Upload supporting docs
      const docUrls = []
      for (const doc of documents) {
        try {
          const fileName = `${Date.now()}-${doc.name}`
          await supabase.storage.from('supporting-documents').upload(`complaints/${fileName}`, doc)
          const { data: urlData } = supabase.storage.from('supporting-documents').getPublicUrl(`complaints/${fileName}`)
          if (urlData?.publicUrl) docUrls.push(urlData.publicUrl)
        } catch { /* skip */ }
      }

      // Call Gemini AI for categorization
      const aiResult = await classifyComplaint(formData.description, departments)

      // Insert complaint into Supabase
      const user_id = profile?.id || null
      if (user_id) {
        try {
          await supabase.from('complaints').insert({
            user_id,
            citizen_name: formData.citizen_name,
            email: formData.email,
            contact_number: formData.contact_number,
            address: formData.address,
            gps_lat: parseFloat(formData.gpsLat) || null,
            gps_lng: parseFloat(formData.gpsLng) || null,
            description: formData.description,
            images: imageUrls,
            supporting_documents: docUrls,
            department_id: aiResult.department_id,
            priority: aiResult.priority,
            status: 'Submitted',
          })
        } catch { /* DB not configured — continue anyway */ }
      }

      // Navigate to AI categorization page
      navigate('/ai-auto-categorisation', {
        state: {
          citizen_name: formData.citizen_name,
          email: formData.email,
          contact_number: formData.contact_number,
          address: formData.address,
          description: formData.description,
          images: imageUrls,
          gps_lat: formData.gpsLat,
          gps_lng: formData.gpsLng,
          ...aiResult,
        }
      })
    } catch (err) {
      setError(err.message || 'Failed to submit complaint. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="cf-layout">
      {/* Sidebar */}
      <div className="cf-sidebar">
        <h3>📋 Complaint Form</h3>
        <p>Fill in your details carefully. Gemini AI will read your description to categorize and route this complaint.</p>
        {[
          { n: '1', label: 'Your Details', desc: 'Name, contact & location', active: true },
          { n: '2', label: 'Description', desc: 'Describe the issue clearly' },
          { n: '3', label: 'Evidence', desc: 'Upload photos (required)' },
          { n: '4', label: 'AI Categorization', desc: 'Auto-routed to dept.' },
        ].map(s => (
          <div className="cf-sidebar-step" key={s.n}>
            <div className={`cf-sidebar-num ${s.active ? 'active' : ''}`}>{s.n}</div>
            <div className="cf-sidebar-text">
              <h4>{s.label}</h4>
              <p>{s.desc}</p>
            </div>
          </div>
        ))}
        <div className="cf-sidebar-tip">
          <p><strong>💡 Tip:</strong> Be specific — mention the exact issue, location, and how long it's been happening. This helps AI classify correctly.</p>
        </div>
      </div>

      {/* Main form */}
      <div className="cf-main">
        <div className="cf-header">
          <h2>File a Complaint</h2>
          <p>All fields marked * are required</p>
        </div>

        {error && <div className="alert alert-error">❌ {error}</div>}

        <form onSubmit={handleSubmit}>
          {/* Personal Details */}
          <div className="cf-section">
            <div className="cf-section-title">👤 Personal Details</div>
            <div className="form-row">
              <div className="form-group">
                <label>Full Name *</label>
                <input name="citizen_name" type="text" value={formData.citizen_name} onChange={handleChange} placeholder="Rajesh Sharma" required />
              </div>
              <div className="form-group">
                <label>Contact Number *</label>
                <input name="contact_number" type="tel" value={formData.contact_number} onChange={handleChange} placeholder="+91 98765 43210" required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Email Address *</label>
                <input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="you@email.com" required />
              </div>
              <div className="form-group">
                <label>Address / Location *</label>
                <input name="address" type="text" value={formData.address} onChange={handleChange} placeholder="Street, area, city" required />
              </div>
            </div>
            <div className="form-group">
              <label>📍 GPS Coordinates</label>
              <div className="gps-display">
                {formData.gpsLat
                  ? `✅ Location: ${parseFloat(formData.gpsLat).toFixed(5)}, ${parseFloat(formData.gpsLng).toFixed(5)} 📍`
                  : '📡 Fetching your location...'
                }
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="cf-section">
            <div className="cf-section-title">
              📝 Issue Description
              <span className="ai-note">— AI reads this to categorize</span>
            </div>
            <div className="form-group">
              <label>Detailed Description *</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="6"
                placeholder="Describe the problem in detail. Mention: What is happening? Where exactly? Since when? How severe is it?"
                required
              />
              <div className="form-hint">Be specific — the more detail you provide, the more accurately AI can categorize your complaint.</div>
            </div>
          </div>

          {/* Evidence */}
          <div className="cf-section">
            <div className="cf-section-title">📸 Photo Evidence (Required)</div>
            <div className="upload-zone" onClick={() => document.getElementById('img-upload').click()}>
              <div className="upload-zone-icon">📷</div>
              <p>Click to upload images or use camera below</p>
              <small>JPG, PNG accepted • Max 5MB each • At least 1 image required</small>
            </div>
            <input
              id="img-upload"
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageUpload}
              style={{ display: 'none' }}
            />
            {!cameraActive && (
              <button type="button" onClick={handleStartCamera} style={{ marginTop: '0.75rem', padding: '6px 14px', borderRadius: '6px', border: '1px solid var(--border)', background: 'white', cursor: 'pointer', fontSize: '0.82rem' }}>
                📷 Capture from Camera
              </button>
            )}
            {cameraActive && (
              <div style={{ marginTop: '0.75rem' }}>
                <video ref={videoRef} width="320" height="240" autoPlay style={{ borderRadius: '8px', border: '1px solid var(--border)' }} />
                <canvas ref={canvasRef} width="320" height="240" style={{ display: 'none' }} />
                <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                  <button type="button" onClick={handleCapture} style={{ padding: '6px 14px', borderRadius: '6px', background: 'var(--success)', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.82rem' }}>📸 Capture</button>
                  <button type="button" onClick={handleStopCamera} style={{ padding: '6px 14px', borderRadius: '6px', border: '1px solid var(--border)', background: 'white', cursor: 'pointer', fontSize: '0.82rem' }}>Cancel</button>
                </div>
              </div>
            )}
            {imagePreviews.length > 0 && (
              <>
                <div className="img-preview-grid">
                  {imagePreviews.map((url, i) => <img key={i} src={url} alt={`preview-${i}`} className="img-preview" />)}
                </div>
                <p className="img-count">✅ {images.length} image(s) selected</p>
              </>
            )}
            <div className="form-group" style={{ marginTop: '1.25rem' }}>
              <label>📄 Supporting Documents <span style={{ fontSize: '0.72rem', color: 'var(--text-4)', fontWeight: 400, textTransform: 'none' }}>(Optional)</span></label>
              <input type="file" multiple accept=".pdf,.doc,.docx,.xlsx" onChange={handleDocUpload} />
            </div>
          </div>

          {/* Submit bar */}
          <div className="cf-submit-bar">
            <div className="cf-submit-info">
              <strong>Ready to submit?</strong>
              AI will categorize and route this to the right department automatically.
            </div>
            <button type="submit" className="btn-cf-submit" disabled={loading}>
              {loading ? '⏳ Submitting...' : '🤖 Submit & Get AI Categorization →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
