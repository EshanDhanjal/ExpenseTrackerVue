<script setup lang="ts">
import { useUsers } from '@/stores/useUsers';
import { ref } from 'vue'

// Replace this with your actual user authentication logic
const currentUser = useUsers().currentUser

</script>

<template>
  <div class="home-page" justify="center" align="center">
    <h1 v-if="currentUser"> Hi {{ currentUser.username }}!</h1>
    <h1>Welcome to the Expense Tracker App</h1>
    <p>This application helps you manage and track your expenses efficiently.</p>
    <router-link to="/login" v-if="!currentUser">
      <v-btn color="primary">Login to Get Started</v-btn>
    </router-link>
    <router-link to="/expenses" v-else>
      <v-btn color="primary">View my Expenses</v-btn>
    </router-link>
  </div>
</template>