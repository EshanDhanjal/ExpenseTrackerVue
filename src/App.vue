<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import Login from './components/Login.vue'

type User = {
  id: string
  username: string
  password?: string
  fullName?: string
  email?: string
}

const STORAGE_KEY = 'vue-demo-users'

const user = ref<null | User>(null)
const users = ref<User[]>([])
const editingUser = ref<User | null>(null)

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

onMounted(() => loadUsers())
watch(users, () => saveUsers(), { deep: true })

function createUserFromLogin(payload: { username: string; password: string }) {
  const existing = users.value.find(u => u.username === payload.username)
  if (existing) {
    // update stored password for demo (do NOT do this in production)
    existing.password = payload.password
    return existing
  }

  const newUser: User = {
    id: Date.now().toString(),
    username: payload.username,
    password: payload.password,
    fullName: '',
    email: ''
  }
  users.value.push(newUser)
  return newUser
}

function onLogin(payload: { username: string; password: string }) {
  // demo-only: accept any username/password and persist user to the list
  const u = createUserFromLogin(payload)
  user.value = { ...u }
}

function logout() {
  user.value = null
}

function editUser(u: User) {
  // clone into editingUser
  editingUser.value = { ...u }
}

function cancelEdit() {
  editingUser.value = null
}

function saveEdit() {
  if (!editingUser.value) return
  const idx = users.value.findIndex(u => u.id === editingUser.value!.id)
  if (idx >= 0) {
    users.value[idx] = { ...editingUser.value }
    // if the current logged-in user matches, update it too
    if (user.value && user.value.id === editingUser.value.id) {
      user.value = { ...editingUser.value }
    }
  }
  editingUser.value = null
}

function deleteUser(id: string) {
  const idx = users.value.findIndex(u => u.id === id)
  if (idx >= 0) users.value.splice(idx, 1)
  if (user.value && user.value.id === id) user.value = null
  if (editingUser.value && editingUser.value.id === id) editingUser.value = null
}
</script>

<template>
  <main>
   
    <Login v-if="!user" @login="onLogin" />

    <section v-else class="welcome">
      <div class="welcome-top">
        <div>
          <h2>Welcome, {{ user.username }}!</h2>
          <p>You are now logged in (demo).</p>
        </div>
        <div>
          <button @click="logout">Log out</button>
        </div>
      </div>

      <section class="users-panel">
        <h3>Users</h3>

        <table class="users-table">
          <thead>
            <tr>
              <th>Username</th>
              <th>Full name</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in users" :key="u.id">
              <td>{{ u.username }}</td>
              <td>{{ u.fullName }}</td>
              <td>{{ u.email }}</td>
              <td>
                <button @click="editUser(u)">Edit</button>
                <button @click="deleteUser(u.id)">Delete</button>
              </td>
            </tr>
            <tr v-if="users.length === 0">
              <td colspan="4">No users yet. Log in to create one.</td>
            </tr>
          </tbody>
        </table>

        <div v-if="editingUser" class="edit-form">
          <h4>Edit user</h4>
          <label>Username</label>
          <input v-model="editingUser.username" />
          <label>Full name</label>
          <input v-model="editingUser.fullName" />
          <label>Email</label>
          <input v-model="editingUser.email" />

          <div class="edit-actions">
            <button @click="saveEdit">Save</button>
            <button @click="cancelEdit">Cancel</button>
          </div>
        </div>
      </section>
    </section>
    
  </main>
</template>

<!-- logic moved into the top-level <script setup> -->

<style scoped>
.wrapper { padding: 12px; font-weight: 600 }

main {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.welcome {
  width: 900px;
  max-width: 95%;
  background: #1b0cc1;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 6px 18px rgba(0,0,0,0.06);
}

.welcome-top { display:flex; justify-content: space-between; align-items:center; gap:12px; margin-bottom:12px }
.users-panel { margin-top:16px }
.users-table { width:100%; border-collapse: collapse }
.users-table th, .users-table td { text-align:left; padding:8px; border-bottom:1px solid #d21616 }
.edit-form { margin-top:12px; display:flex; flex-direction:column; gap:8px }
.edit-actions { display:flex; gap:8px; margin-top:8px }

button { padding: 8px 10px; border-radius: 6px; cursor: pointer }
</style>

