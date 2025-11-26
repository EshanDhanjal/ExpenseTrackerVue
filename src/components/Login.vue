<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-left">
        <div class="text-block">Welcome to Project Foxtrot</div>
      </div>
      <div class="login-right">
        <form class="login-card" @submit.prevent="onSubmit">
          <div v-if="errorMessage" class="login-error">{{ errorMessage }}</div>
          
          <label for="email">Username:</label>
          <input
            id="email"
            v-model="username"
            type="text"
            placeholder="Enter your email"
            autocomplete="username"
          />
          <div v-if="errors.username" class="error">{{ errors.username }}</div>

          <label for="password">Password:</label>
          <input
            id="password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Enter your password"
            autocomplete="current-password"
          />
          <div v-if="errors.password" class="error">{{ errors.password }}</div>

          <button type="submit" class="login-btn">Log In</button>
          <button type="button" class="register-btn" @click="openRegister">Create Account</button>

          <div v-if="submitError" class="submit-error">{{ submitError }}</div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'

defineProps<{
  errorMessage?: string
}>()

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
  errors.username = undefined
  errors.password = undefined
  submitError.value = ''
  try {
    emit('open-register', { username: username.value.trim(), password: password.value })
  } catch {
    submitError.value = 'Failed to open registration.'
  }
}
</script>

<style scoped>
.login-page {
  display: block;
  padding: 40px 20px;
  min-height: calc(100vh - 100px);
}

.login-container {
  display: flex;
  max-width: 1000px;
  margin: 0 auto;
  gap: 40px;
  align-items: center;
}

.login-left {
  flex: 2;
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  color: white;
}

.text-block {
  color: white;
  font-size: 18px;
  font-weight: 500;
  text-align: center;
}

.login-right {
  flex: 1;
}

.login-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
}

.login-card label {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.login-card input {
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
  width: 100%;
  box-sizing: border-box;
}

.login-card input:focus {
  outline: none;
  border-color: #3498db;
  box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
}

.login-btn {
  padding: 10px 20px;
  background: #3498db;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: white;
  font-weight: 500;
  margin-top: 8px;
  transition: background 0.2s;
}

.login-btn:hover {
  background: #2980b9;
}

.register-btn {
  padding: 10px 20px;
  background: #95a5a6;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: white;
  font-weight: 500;
  margin-top: 8px;
  transition: background 0.2s;
  width: 100%;
}

.register-btn:hover {
  background: #7f8c8d;
}

.error {
  color: #b91c1c;
  font-size: 0.85rem;
}

.submit-error {
  margin-top: 8px;
  color: #b91c1c;
  text-align: center;
  font-size: 0.85rem;
}

.login-error {
  padding: 12px;
  background-color: #fee2e2;
  border: 1px solid #ef4444;
  border-radius: 4px;
  color: #991b1b;
  font-size: 0.9rem;
  margin-bottom: 16px;
  text-align: center;
  font-weight: 500;
}

@media (max-width: 768px) {
  .login-container {
    flex-direction: column;
  }

  .login-left {
    min-height: 200px;
  }
}
</style>
