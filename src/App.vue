<template>
  <div>
    <header class="app-header">
      <nav>
        <router-link to="/">Login</router-link>
        <router-link to="/users">Users</router-link>
        <router-link to="/expenses">Expenses</router-link>
        <router-link to="/about">About</router-link>
        <router-link to="/contact">Contact</router-link>
        <router-link to="/credits">Credits</router-link>
      </nav>
    </header>

    <v-app>
      <router-view />
    </v-app>
  </div>
</template>

<style scoped>
.app-header { padding: 12px 20px; background: #fafafa; border-bottom: 1px solid #eee }
.app-header nav { display:flex; gap:12px }
.app-header a { color: #3b82f6; text-decoration: none }
.app-header a.router-link-active { font-weight: bold; text-decoration: underline }
.app-header a:hover { text-decoration: underline }
</style>
<style>
body{
   background-color: #0694f9; /* Or use background-image */
  background-size: cover; /* Adjust as needed */
  background-attachment: fixed; /* Keep image fixed during scroll */
}
</style>

