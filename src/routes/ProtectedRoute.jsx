import { useAuth } from '../context/AuthContext'
import { Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, profile, loading } = useAuth()
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    if (!user || !profile) {
      setIsAuthorized(false)
      setChecking(false)
      return
    }
    const roleAllowed = allowedRoles.length === 0 || allowedRoles.includes(profile.role)
    setIsAuthorized(roleAllowed)
    setChecking(false)
  }, [user, profile, allowedRoles])

  if (loading || checking) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
          <p style={{ color: '#64748b' }}>Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  if (!isAuthorized) return <Navigate to="/dashboard/citizen" replace />
  return children
}
