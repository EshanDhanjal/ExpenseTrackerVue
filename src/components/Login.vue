<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <div class="login-page">
    <form class="login-card" @submit.prevent="onSubmit">
      <h2>Sign in</h2>

      <label for="username">Username</label>
      <input
        id="username"
        v-model="username"
        type="text"
        placeholder="Enter your username"
        autocomplete="username"
      />
      <div v-if="errors.username" class="error">{{ errors.username }}</div>

      <label for="password">Password</label>
      <div class="password-row">
        <input
          id="password"
          v-model="password"
          :type="showPassword ? 'text' : 'password'"
          placeholder="Enter your password"
          autocomplete="current-password"
        />
        <button type="button" class="toggle" @click="showPassword = !showPassword">
          {{ showPassword ? 'Hide' : 'Show' }}
        </button>
      </div>
      <div v-if="errors.password" class="error">{{ errors.password }}</div>

      <div class="actions">
        <button type="submit" class="primary">Log in</button>
        <button type="button" class="secondary" @click="openRegister">Create account</button>
      </div>

      <div v-if="submitError" class="submit-error">{{ submitError }}</div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
const emit = defineEmits<{
  (e: 'login', payload: { username: string; password: string }): void
  (e: 'open-register', payload: { username: string; password: string }): void
}>()
const username = ref('')
const password = ref('')
const showPassword = ref(false)
const errors = reactive<{ username?: string; password?: string }>({})
const submitError = ref('')

function validate() {
  errors.username = undefined
  errors.password = undefined
  submitError.value = ''
  const uname = username.value.trim()
  if (!uname) errors.username = 'Username is required.'
  if (!password.value) errors.password = 'Password is required.'
  return !errors.username && !errors.password
}

function onSubmit() {
  if (!validate()) return
  try {
    emit('login', { username: username.value.trim(), password: password.value })
  } catch {
    submitError.value = 'Failed to submit login.'
  }
}

function openRegister() {
  // Do NOT require username/password to open register; pass what the user has typed (can be empty)
  errors.username = undefined
  errors.password = undefined
  submitError.value = ''
  try {
    emit('open-register', { username: username.value.trim(), password: password.value })
  } catch {
    submitError.value = 'Failed to open registration.'
  }
}

onMounted(() => {
  const el = document.getElementById('username') as HTMLInputElement | null
  el?.focus()
})
</script>

<style scoped>
.login-page {
  display: block;
  padding: 24px 0;
}
.login-card {
  width: 320px;
  max-width: 100%;
  margin: 1.5rem auto; /* center horizontally and add top spacing */
  background: var(--color-card-bg);
  color: var(--color-card-text);
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.login-card h2 {
  margin: 0 0 8px 0;
  text-align: center;
}
label {
  font-size: 0.9rem;
}
.login-card input {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  outline: none;
  color: var(--color-card-text);
  background: var(--color-card-bg-soft);
}
.password-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.password-row .toggle {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  background: var(--color-card-bg-soft);
  cursor: pointer;
}
.actions {
  display: flex;
  justify-content: center;
  margin-top: 8px;
  gap: 8px;
}
.primary {
  background: var(--color-accent);
  color: var(--color-card-text);
  padding: 8px 14px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
.secondary {
  background: var(--color-card-bg-soft);
  color: var(--color-card-text);
  padding: 8px 14px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
}
.error {
  color: #b91c1c;
  font-size: 0.85rem;
}
.submit-error {
  margin-top: 8px;
  color: #b91c1c;
  text-align: center;
}
</style>
