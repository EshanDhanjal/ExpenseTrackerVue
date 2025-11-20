<script setup lang="ts">
import router from './router'
import { useUsers } from './stores/useUsers'
import { useAuth } from './stores/useAuth'
import { computed } from 'vue'

// Use backend auth when available, fallback to local demo users
const { token, currentUser: authUser, logout: authLogout } = useAuth()
const { currentUser: localUser, logout: localLogout } = useUsers()
const isAuthed = computed(() => !!(token.value || authUser.value))
const displayUser = computed(() => authUser.value || localUser.value)
const isAdmin = computed(
  () => authUser.value?.username === 'admin' || localUser.value?.username === 'admin',
)

function logOut() {
  // Clear auth state
  authLogout()
  // Clear local demo user state
  localLogout()
  // Redirect to home
  router.push({ name: 'home' })
}
</script>
<template>
  <div>
    <header class="app-header">
      <div class="header-content">
        <router-link to="/" class="logo">Project Foxtrot</router-link>
        <nav class="header-nav">
          <router-link to="/about">About</router-link>
          <router-link to="/credits">Credits</router-link>
          <router-link to="/contact">Contact</router-link>
          <router-link v-if="displayUser" to="/users">{{
            isAdmin ? 'Users' : 'My Info'
          }}</router-link>
          <router-link v-if="isAuthed" to="/expenses">My Expenses</router-link>
          <router-link v-if="!isAuthed" to="/login">Login</router-link>
          <button v-if="isAuthed" @click="logOut" class="logout-btn">Log Out</button>
        </nav>
      </div>
      <div class="header-divider"></div>
    </header>

    <v-app>
      <router-view />
    </v-app>
  </div>
</template>

<style scoped>
.app-header {
  background: #f0f0f0;
  padding: 0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.logo {
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
  text-decoration: none;
  cursor: pointer;
}

.logo:hover {
  color: #1a252f;
}

.header-nav {
  display: flex;
  gap: 20px;
  align-items: center;
}

.header-nav a {
  color: #555;
  text-decoration: none;
  font-size: 14px;
  transition: color 0.2s;
}

.header-nav a:hover {
  color: #3498db;
  text-decoration: underline;
}

.header-nav a.router-link-active {
  color: #3498db;
  font-weight: 500;
}

.logout-btn {
  background: #e74c3c;
  border: 1px solid #c0392b;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  color: white;
  font-size: 14px;
  transition: background 0.2s;
}

.logout-btn:hover {
  background: #c0392b;
  color: white;
}

.header-divider {
  height: 1px;
  background: #ddd;
  width: 100%;
}
</style>
