import { ref } from 'vue'

export type User = { id: string; username: string; password?: string; fullName?: string; email?: string;expenses?: { category: string; cost: number; description: string }[] }
const STORAGE_KEY = 'vue-demo-users'

const users = ref<User[]>([])
const currentUser = ref<User | null>(null)

function loadUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) users.value = JSON.parse(raw)
  } catch (e) {
    users.value = []
  }
}

function saveUsers() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users.value))
  } catch (e) {
    // ignore
  }
}

function findByUsername(username: string) {
  return users.value.find(u => u.username === username)
}

function login(payload: { username: string; password: string }) {
  // if already logged in, prevent re-login
  if (currentUser.value) return currentUser.value

  let u = findByUsername(payload.username)
  if (u) {
    // update password in demo
    u.password = payload.password
  } else {
    u = { id: Date.now().toString(), username: payload.username, password: payload.password, fullName: '', email: '' }
    users.value.push(u)
  }
  saveUsers()
  currentUser.value = { ...u }
  return currentUser.value
}

function logout() {
  currentUser.value = null
}

function updateUser(updated: User) {
  // only allow updating your own user in this demo
  if (!currentUser.value || currentUser.value.id !== updated.id) return false
  const idx = users.value.findIndex(u => u.id === updated.id)
  if (idx >= 0) {
    users.value[idx] = { ...updated }
    saveUsers()
    currentUser.value = { ...updated }
    return true
  }
  return false
}

function deleteUser(id: string) {
  // only allow deleting your own user in this demo
  if (!currentUser.value || currentUser.value.id !== id) return false
  const idx = users.value.findIndex(u => u.id === id)
  if (idx >= 0) users.value.splice(idx, 1)
  saveUsers()
  if (currentUser.value && currentUser.value.id === id) currentUser.value = null
  return true
}

// initialize
loadUsers()

export function useUsers() {
  return {
    users,
    currentUser,
    login,
    logout,
    updateUser,
    deleteUser,
  }
}
