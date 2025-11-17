<template>
  <div class="page">
    <div v-if="!currentUser">
  <Login @login="onLogin" @open-register="onOpenRegister" />
  <RegisterDialog
    v-if="showRegister"
    :initial-username="prefill?.username"
    :initial-password="prefill?.password"
    @close="showRegister=false"
    @register="onRegister"
  />
      <div v-if="loginError" class="error-msg">{{ loginError }}</div>
    </div>
    <div v-else class="already">
      <p>You are already logged in as <strong>{{ currentUser.username }}</strong>.</p>
      <router-link to="/users">Go to Users</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import Login from '../components/Login.vue'
import RegisterDialog from '../components/RegisterDialog.vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../stores/useAuth'
import { ref } from 'vue'

const router = useRouter()
const { login, register, currentUser } = useAuth()
const showRegister = ref(false)
const loginError = ref('')

// Troubleshooting notes:
// 1) Ensure backend is running (npm run dev in /backend) and .env has JWT_SECRET & DATABASE_URL.
// 2) Old users created before hashing (plaintext password_hash) cannot log in; create a new account via Register.
// 3) If you see CORS or network errors, verify port 5000 is correct or adjust API_BASE in useAuth.ts.
// 4) Registration auto-logs you in; failures return an error message here.

async function onLogin(payload: { username: string; password: string }) {
  if (currentUser.value) return
  loginError.value = ''
  try {
  await login(payload)
  router.push({ name: 'expenses' })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Login failed'
    loginError.value = message
  }
}

function onOpenRegister(payload: { username: string; password: string }) {
  // pre-fill dialog with username/password if provided
  prefill.value = payload
  showRegister.value = true
}

const prefill = ref<{ username: string; password: string } | null>(null)

async function onRegister(payload: { username: string; password: string; fullName: string; email: string }) {
  if (currentUser.value) return
  loginError.value = ''
  try {
    await register(payload)
    showRegister.value = false
    router.push({ name: 'expenses' })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Registration failed'
    loginError.value = message
    // Re-throw so RegisterDialog can display the error inline
    throw err
  }
}
</script>

<style scoped>
.page { display:flex; align-items:center; justify-content:center; min-height:100vh }
.error-msg { margin-top:12px; color:#b91c1c; text-align:center; font-size:.9rem }
</style>
