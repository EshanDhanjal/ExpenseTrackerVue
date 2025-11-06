import { ref } from 'vue'

export type User = {
  id: string
  username: string
  password?: string
  fullName?: string
  email?: string
  expenses?: { id?: string; category: string; cost: number; description: string; date?: string }[]
}
const STORAGE_KEY = 'vue-demo-users'

const users = ref<User[]>([])
const currentUser = ref<User | null>(null)
// ARI WORK HERE
function loadUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) users.value = JSON.parse(raw)
  } catch (e) {
    users.value = []
  }
}
// ARI WORK HERE
function saveUsers() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users.value))
  } catch (e) {
    // ignore
  }
}

export function findByUsername(username: string) {
  return users.value.find((u) => u.username === username)
}

function login(payload: { username: string; password: string }) {
  // if already logged in, prevent re-login
  if (currentUser.value) return currentUser.value

  let u = findByUsername(payload.username)
  if (u) {
    // update password in demo
    u.password = payload.password
  } else {
    u = {
      id: Date.now().toString(),
      username: payload.username,
      password: payload.password,
      fullName: '',
      email: '',
    }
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
  // allow updating your own user, or if you're admin allow updating anyone
  if (!currentUser.value) return false
  const isAdmin = currentUser.value.username === 'admin'
  if (!isAdmin && currentUser.value.id !== updated.id) return false
  const idx = users.value.findIndex((u) => u.id === updated.id)
  if (idx >= 0) {
    users.value[idx] = { ...updated }
    saveUsers()
    // only replace currentUser when the updated user is the currently logged-in user
    if (currentUser.value.id === updated.id) currentUser.value = { ...updated }
    return true
  }
  return false
}

function deleteUser(id: string) {
  // allow deleting your own user, or if you're admin allow deleting anyone
  if (!currentUser.value) return false
  const isAdmin = currentUser.value.username === 'admin'
  if (!isAdmin && currentUser.value.id !== id) return false
  const idx = users.value.findIndex((u) => u.id === id)
  if (idx >= 0) users.value.splice(idx, 1)
  saveUsers()
  // if current user deleted themselves, log them out
  if (currentUser.value && currentUser.value.id === id) currentUser.value = null
  return true
}

// initialize
loadUsers()

// ensure admin user exists for the demo
if (!findByUsername('admin')) {
  const adminUser: User = {
    id: 'admin',
    username: 'admin',
    password: '123456789',
    fullName: 'Administrator',
    email: '',
  }
  users.value.unshift(adminUser)
  saveUsers()
}

export function useUsers() {
  return {
    users,
    currentUser,
    login,
    logout,
    updateUser,
    deleteUser,
    findByUsername,
  }
}
