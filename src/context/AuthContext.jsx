import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    async function initAuth() {
      try {
        const { data: { session } } = await supabase.auth.getSession()

        if (session?.user && mounted) {
          setUser(session.user)
          const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single()
          if (data && mounted) setProfile(data)
        } else if (mounted) {
          // Fallback: localStorage-based profile (for demo / local dev)
          try {
            const raw = localStorage.getItem('current_user') || localStorage.getItem('fake_user')
            if (raw) {
              const localProfile = JSON.parse(raw)
              setUser({ id: localProfile.email })
              setProfile(localProfile)
            }
          } catch (e) {
            console.error('Error loading local profile:', e)
          }
        }
      } catch (err) {
        console.warn('Auth init error:', err.message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user && mounted) {
        setUser(session.user)
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()
        if (data && mounted) setProfile(data)
      } else if (mounted) {
        try {
          const raw = localStorage.getItem('current_user') || localStorage.getItem('fake_user')
          if (raw) {
            const lp = JSON.parse(raw)
            setUser({ id: lp.email })
            setProfile(lp)
          } else {
            setUser(null)
            setProfile(null)
          }
        } catch {
          setUser(null)
          setProfile(null)
        }
      }
    })

    return () => {
      mounted = false
      subscription?.unsubscribe()
    }
  }, [])

  const logout = async () => {
    try { await supabase.auth.signOut() } catch {}
    localStorage.removeItem('current_user')
    localStorage.removeItem('fake_user')
    setUser(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
