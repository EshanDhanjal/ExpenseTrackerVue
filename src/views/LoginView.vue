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
      <router-link to="/expenses">Go to Expenses</router-link>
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
    throw err
  }
}
</script>

<style scoped>
.page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}

.already {
  text-align: center;
  padding: 20px;
}

.error-msg {
  margin-top: 12px;
  color: #b91c1c;
  text-align: center;
  font-size: 0.9rem;
}
</style>
