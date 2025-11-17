import { ref } from 'vue'
// NOTE: The Neon client and dotenv are server-side packages and should not be
// imported into browser bundles. Importing `dotenv` or `@neondatabase/serverless`
// from files under `src/` will cause Vite to attempt bundling Node-only modules
// which leads to build/runtime errors (e.g. "fs" or other Node core modules not
// found). If you need a server-side DB connection, create it in `backend/` or
// a dedicated server endpoint and keep client code free of Node-specific imports.
// For the purposes of this demo the DB client is intentionally omitted from
// the client-side store.

/**
 * User model stored in the demo app.
 * - `password` is optional because we may not expose it in some flows.
 * - `expenses` is an optional list embedded on the user for this demo.
 */
export type User = {
  id: string
  username: string
  password?: string
  fullName?: string
  email?: string
  expenses?: { id?: string; category: string; cost: number; description: string; date?: string }[]
}

// localStorage key used to persist users for the demo application.
const STORAGE_KEY = 'vue-demo-users'

// Reactive state exposed by this store. Consumers will get refs so they stay
// reactive when used inside components.
const users = ref<User[]>([])
const currentUser = ref<User | null>(null)

/**
 * Load users from localStorage into the `users` ref.
 * If parsing fails we safely reset to an empty array so the app continues to run.
 */
function loadUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) users.value = JSON.parse(raw)
  } catch {
    // If localStorage is corrupted or unavailable, fall back to an empty list.
    users.value = []
  }
}

/**
 * Persist the current `users` ref into localStorage.
 * Any errors (quota, unavailable storage) are ignored to avoid crashing the app.
 */
function saveUsers() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users.value))
  } catch {
    // ignore storage errors in this demo
  }
}

/**
 * Find a user by username.
 * - Returns the user object from the in-memory `users` array, or `undefined`.
 */
export function findByUsername(username: string) {
  return users.value.find((u) => u.username === username)
}

/**
 * Login or create a demo user.
 * - This function is intentionally simple for the demo: it creates a user if
 *   none exists and stores the password in localStorage (NOT secure). In a real
 *   app you would never store plaintext passwords or handle authentication this way.
 * - If already logged in the current user is returned unchanged.
 */
function login(payload: { username: string; password: string }) {
  // if already logged in, prevent re-login
  if (currentUser.value) return currentUser.value

  let u = findByUsername(payload.username)
  if (u) {
    // For the demo we update the stored password to match the latest login
    // attempt. In production this is insecure and only present to keep the
    // example self-contained.
    u.password = payload.password
  } else {
    // Create a new demo user with a timestamp-based id.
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
  // expose a shallow copy so consumers don't accidentally mutate the stored object
  currentUser.value = { ...u }
  return currentUser.value
}

/**
 * Log the current user out by clearing `currentUser`.
 */
function logout() {
  currentUser.value = null
}

/**
 * Update a user record.
 * - Only the currently logged-in user can update themselves, unless the
 *   current user is the `admin` user which can update anyone.
 * - Returns `true` on success and `false` if the operation is not permitted
 *   or the user does not exist.
 */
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

/**
 * Delete a user by id.
 * - Only the current user (self-delete) or `admin` may delete users.
 * - If the current user deletes themselves they'll be logged out.
 */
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

// initialize the in-memory list from localStorage so the store starts with
// any previously persisted demo users.
loadUsers()

// Ensure an `admin` user exists for demo convenience. This block creates a
// predictable admin account and saves it at the front of the list if it's
// missing from storage.
if (!findByUsername('admin')) {
  const adminUser: User = {
    id: 'admin',
    username: 'admin',
    // NOTE: this demo password is intentionally weak and persisted in localStorage.
    password: '123456789',
    fullName: 'Administrator',
    email: '',
  }
  users.value.unshift(adminUser)
  saveUsers()
}

/**
 * Expose the store API. Components import `useUsers()` to access reactive
 * `users` and `currentUser` refs and call actions such as `login`/`logout`.
 */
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
