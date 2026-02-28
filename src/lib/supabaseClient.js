import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

function isValidSupabaseUrl(url) {
  if (!url || typeof url !== 'string') return false
  if (url.includes('your_') || url.includes('your-project')) return false
  return url.startsWith('http://') || url.startsWith('https://')
}

function isValidKey(key) {
  if (!key || typeof key !== 'string') return false
  if (key.includes('your_') || key.includes('placeholder')) return false
  return true
}

const effectiveUrl = isValidSupabaseUrl(supabaseUrl)
  ? supabaseUrl
  : 'https://placeholder.supabase.co'

const effectiveAnonKey = isValidKey(supabaseAnonKey)
  ? supabaseAnonKey
  : 'placeholder-key'

if (!isValidSupabaseUrl(supabaseUrl)) {
  console.warn('⚠️ VITE_SUPABASE_URL is missing or invalid. Copy .env.example to .env.local and set valid values.')
}
if (!isValidKey(supabaseAnonKey)) {
  console.warn('⚠️ VITE_SUPABASE_ANON_KEY is missing or invalid.')
}

export const supabase = createClient(effectiveUrl, effectiveAnonKey)
export default supabase
