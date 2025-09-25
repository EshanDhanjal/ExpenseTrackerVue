<template>
  <div>
    <header class="app-header">
      <nav>
        <router-link to="/">Login</router-link>
        <router-link to="/users">Users</router-link>
        <router-link to="/expenses">Expenses</router-link>
      </nav>
    </header>

    <router-view />
  </div>
</template>

<style scoped>
.app-header { padding: 12px 20px; background: #fafafa; border-bottom: 1px solid #eee }
.app-header nav { display:flex; gap:12px }
.app-header a { color: #3b82f6; text-decoration: none }
</style>

