<template>
  <div class="overlay">
    <div class="dialog">
      <h2>Create Account</h2>
      <form @submit.prevent="submit">
        <label>Username</label>
        <input v-model.trim="form.username" autocomplete="username" />
        <div v-if="errors.username" class="error">{{ errors.username }}</div>

        <label>Full Name</label>
        <input v-model.trim="form.fullName" autocomplete="name" />
        <div v-if="errors.fullName" class="error">{{ errors.fullName }}</div>

        <label>Email</label>
        <input v-model.trim="form.email" type="email" autocomplete="email" />
        <div v-if="errors.email" class="error">{{ errors.email }}</div>

        <label>Password</label>
        <input
          v-model="form.password"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="new-password"
        />
        <div class="pw-toggle-row">
          <label><input type="checkbox" v-model="showPassword" /> Show password</label>
        </div>
        <div v-if="errors.password" class="error">{{ errors.password }}</div>

        <label>Confirm Password</label>
        <input
          v-model="form.confirm"
          :type="showConfirm ? 'text' : 'password'"
          autocomplete="new-password"
        />
        <div class="pw-toggle-row">
          <label><input type="checkbox" v-model="showConfirm" /> Show confirm password</label>
        </div>
        <div v-if="errors.confirm" class="error">{{ errors.confirm }}</div>

        <div class="actions">
          <button type="submit" class="primary" :disabled="submitting">Register</button>
          <button type="button" class="secondary" @click="close" :disabled="submitting">
            Cancel
          </button>
        </div>
        <div v-if="submitError" class="submit-error">{{ submitError }}</div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted, watch } from 'vue'
import { MIN_PASSWORD_LENGTH } from '../config'

const props = defineProps<{ initialUsername?: string; initialPassword?: string }>()

const emit = defineEmits<{
  (e: 'close'): void
  (
    e: 'register',
    payload: { username: string; password: string; fullName: string; email: string },
  ): Promise<void>
}>()

const form = reactive({ username: '', fullName: '', email: '', password: '', confirm: '' })
const errors = reactive<Record<string, string | undefined>>({})
const submitError = ref('')
const submitting = ref(false)
const showPassword = ref(false)
const showConfirm = ref(false)

function validate() {
  errors.username = !form.username ? 'Username required' : undefined
  errors.fullName = !form.fullName ? 'Full name required' : undefined
  const emailPattern = /.+@.+\..+/
  errors.email = !form.email
    ? 'Email required'
    : !emailPattern.test(form.email)
      ? 'Invalid email'
      : undefined
  errors.password =
    form.password.length < MIN_PASSWORD_LENGTH ? `Min ${MIN_PASSWORD_LENGTH} characters` : undefined
  errors.confirm = form.confirm !== form.password ? 'Passwords do not match' : undefined
  return Object.values(errors).every((v) => !v)
}

async function submit() {
  submitError.value = ''
  // Auto-fill from provided props if user hasn't typed these fields
  if (!form.username && props.initialUsername) form.username = props.initialUsername
  if (!form.password && props.initialPassword) form.password = props.initialPassword
  // If confirm is still empty, mirror password so user doesn't need to retype
  if (!form.confirm && form.password) form.confirm = form.password

  if (!validate()) return
  submitting.value = true
  try {
    await emit('register', {
      username: form.username.trim(),
      password: form.password,
      fullName: form.fullName.trim(),
      email: form.email.trim(),
    })
  } catch (err) {
    submitError.value = err instanceof Error ? err.message : 'Registration failed'
  } finally {
    submitting.value = false
  }
}

function close() {
  emit('close')
}

// Prefill username/password when provided
onMounted(() => {
  if (props.initialUsername && !form.username) form.username = props.initialUsername
  if (props.initialPassword && !form.password) {
    form.password = props.initialPassword
  }
})

// If props change while dialog is open, adopt them when fields are still empty
watch(
  () => [props.initialUsername, props.initialPassword] as const,
  ([u, p]) => {
    if (u && !form.username) form.username = u
    if (p && !form.password) form.password = p
  },
)
</script>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.dialog {
  width: 400px;
  max-width: 95%;
  background: var(--color-card-bg);
  color: var(--color-card-text);
  border-radius: 10px;
  padding: 24px 22px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
}
.dialog h2 {
  margin: 0 0 12px;
  text-align: center;
}
.dialog form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dialog input {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  background: var(--color-card-bg-soft);
  color: var(--color-card-text);
}
.actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin-top: 4px;
}
.primary {
  background: var(--color-accent);
  color: var(--color-card-text);
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
}
.secondary {
  background: var(--color-card-bg-soft);
  color: var(--color-card-text);
  border: 1px solid var(--color-border);
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
}
.error {
  color: #b91c1c;
  font-size: 0.8rem;
  margin-top: -4px;
}
.submit-error {
  color: #b91c1c;
  text-align: center;
  font-size: 0.85rem;
}
.pw-toggle-row {
  margin-top: 4px;
}
</style>
