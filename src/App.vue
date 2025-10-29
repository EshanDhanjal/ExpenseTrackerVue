<script setup lang="ts">
import router from './router'
import { useUsers } from './stores/useUsers'
import { computed, ref } from 'vue'

const links = [
  { name: 'GitHub', url: 'https://github.com' },
  { name: 'Instagram', url: 'https://instagram.com' },
  { name: 'Facebook', url: 'https://facebook.com' },
  { name: 'X', url: 'https://twitter.com' },
  { name: 'Linkedin', url: 'https://www.linkedin.com/' },
]

// Define currentUser as a ref (or get it from your store if needed)
 const currentUser = useUsers().currentUser

 const usersLinkLabel = computed(() =>
currentUser.value?.username === 'admin' ? 'Users' : (currentUser.value ? 'My Info' : 'Users')
)

function logOut() {
  currentUser.value = null
  router.push({ name: 'home' })
}
</script>
<template>
  <div>
    <header class="app-header pa-5" justify="center">
      <nav>
        <router-link to="/">Home</router-link>
        <router-link to="/login">Login</router-link>
        <router-link to="/users" v-if="currentUser">{{usersLinkLabel}}</router-link>
        <router-link to="/expenses" v-if="currentUser">My Expenses</router-link>
        <router-link to="/about">About</router-link>
        <router-link to="/contact">Contact</router-link>
        <router-link to="/credits">Credits</router-link>
      </nav>
    </header>

    <v-app>
      <router-view />

      <v-footer class="app-footer" padless>
        <div class="footer-inner">
          <div class="links">
            <v-btn
              v-for="link in links"
              :key="link.name"
              variant="text"
              rounded
              :href="link.url"
              target="_blank"
              rel="noopener"
            >
              {{ link.name }}
            </v-btn>

          </div>
          <div>
            <v-btn v-if="currentUser" @click="logOut" color="red">
              Log Out
            </v-btn>
            </div>
          <div class="copyright">
            {{ new Date().getFullYear() }} — <strong>Foxtrot</strong>
          </div>
        </div>
      </v-footer>
    </v-app>
  </div>
</template>

<style scoped>
.app-header { padding: 12px 20px; background: #fafafa; border-bottom: 1px solid #eee }
.app-header nav { display:flex; gap:12px }
.app-header a { color: #3b82f6; text-decoration: none }
.app-header a.router-link-active { font-weight: bold; text-decoration: underline }
.app-header a:hover { text-decoration: underline }
.app-footer { background: transparent; padding: 12px 20px; }
.footer-inner { display:flex; align-items:center; justify-content:space-between; gap:12px; max-width:1200px; margin:0 auto; width:100%; }
.footer-inner .links { display:flex; gap:8px }
.footer-inner .copyright { color: var(--color-text); }
</style>

