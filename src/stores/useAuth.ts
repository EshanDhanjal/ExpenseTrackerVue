import { ref } from 'vue'
import { MIN_PASSWORD_LENGTH, API_BASE_URL } from '../config'

// Simple auth store handling JWT token & current user profile from backend.
// Persists token/user in localStorage for session continuity.
// Backend base URL from config
const API_BASE: string = API_BASE_URL

export interface AuthUser {
  id: string
  username: string
  full_name?: string | null
  email?: string | null
}

const token = ref<string | null>(localStorage.getItem('auth_token'))
const currentUser = ref<AuthUser | null>(null)

// Restore user if present
try {
  const raw = localStorage.getItem('auth_user')
  if (raw) currentUser.value = JSON.parse(raw)
} catch { /* ignore parse errors */ }

export function useAuth() {
  async function login(payload: { username: string; password: string }) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.error || `Login failed (${res.status})`)
    }
    const data = await res.json() as { token: string; user: AuthUser }
    token.value = data.token
    currentUser.value = data.user
    localStorage.setItem('auth_token', data.token)
    localStorage.setItem('auth_user', JSON.stringify(data.user))
  }

  async function register(payload: { username: string; password: string; email: string; fullName: string }) {
    // Basic client-side validation mirroring backend requirements
    if (!payload.username || !payload.password || !payload.email || !payload.fullName) {
      throw new Error('All fields (username, full name, email, password) are required')
    }
  if (payload.password.length < MIN_PASSWORD_LENGTH) throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
    const emailPattern = /.+@.+\..+/
    if (!emailPattern.test(payload.email)) throw new Error('Invalid email address')
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.error || `Registration failed (${res.status})`)
    }
    const user = await res.json() as AuthUser
    // Auto-login after registration by performing login to get a token
    await login({ username: payload.username, password: payload.password })
    return user
  }

  function logout() {
    token.value = null
    currentUser.value = null
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
  }

  function authHeaders() {
    return token.value ? { Authorization: `Bearer ${token.value}` } : {}
  }

  return { token, currentUser, login, register, logout, authHeaders }
}

export { token as authToken, currentUser as authUser }
