<template>
  <div class="page">
    <div v-if="!currentUser">
      <Login @login="onLogin" />
    </div>
    <div v-else class="already">
      <p>You are already logged in as <strong>{{ currentUser.username }}</strong>.</p>
      <router-link to="/users">Go to Users</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import Login from '../components/Login.vue'
import { useRouter } from 'vue-router'
import { useUsers } from '../stores/useUsers'

const router = useRouter()
const { login, currentUser } = useUsers()

function onLogin(payload: { username: string; password: string }) {
  // if already logged in, ignore
  if (currentUser.value) return
  login(payload)
  router.push({ name: 'users' })
}
</script>

<style scoped>
.page { display:flex; align-items:center; justify-content:center; min-height:100vh }
</style>
