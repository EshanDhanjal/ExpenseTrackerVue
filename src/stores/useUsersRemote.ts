import { ref, watch } from 'vue'
import { useAuth } from './useAuth'

// Remote users store: fetches user list from backend (protected route)
// Requires a valid JWT token via useAuth.
const API_BASE = 'http://localhost:5000/api'

export interface RemoteUser {
  id: string
  username: string
  full_name?: string | null
  email?: string | null
}

const usersRemote = ref<RemoteUser[]>([])
const loadingUsers = ref(false)
const usersError = ref<string | null>(null)

async function fetchRemoteUsers() {
  const { authHeaders, token } = useAuth()
  if (!token.value) {
    usersRemote.value = []
    return
  }
  loadingUsers.value = true
  usersError.value = null
  try {
    const headers: HeadersInit = { ...(authHeaders() as Record<string,string>) }
    const res = await fetch(`${API_BASE}/users`, { headers })
    if (!res.ok) throw new Error(`Failed to load users (${res.status})`)
    usersRemote.value = await res.json()
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error loading users'
    usersError.value = msg
  } finally {
    loadingUsers.value = false
  }
}

// Auto-fetch when token changes (login/logout)
const { token } = useAuth()
watch(() => token.value, () => { fetchRemoteUsers() }, { immediate: true })

export function useUsersRemote() {
  return { usersRemote, loadingUsers, usersError, fetchRemoteUsers }
}
