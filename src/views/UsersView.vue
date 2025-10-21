<template>
  <div class="page">
    <section class="users-wrap">
      <h2>Users</h2>

  <div class="logged-in">Logged in as: <strong>{{ currentUser?.username }}</strong></div>
  <table class="users-table">
        <thead>
          <tr><th>Username</th><th>Full name</th><th>Email</th><th>Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="u in usersList" :key="u.id">
            <td>{{ u.username }}</td>
            <td>{{ u.fullName }}</td>
            <td>{{ u.email }}</td>
            <td>
              <button class="pa-3" v-if="currentUser && (currentUser.id === u.id || currentUser.username === 'admin')" @click="startEdit(u)">Edit</button>
              <button class="pa-3" v-if="currentUser && (currentUser.id === u.id || currentUser.username === 'admin')" @click="onDelete(u.id)">Delete</button>
              <button class="pa-3" v-if="currentUser && (currentUser.id === u.id || currentUser.username === 'admin')" @click="getReport(u.id)">Get Report</button>
            </td>
          </tr>
          <tr v-if="usersList.length === 0"><td colspan="4">No users yet.</td></tr>
        </tbody>
      </table>

      <div v-if="editing" class="edit-form">
        <h3>Edit</h3>
        <label>Username</label>
        <input v-model="editing.username" />
        <label>Full name</label>
        <input v-model="editing.fullName" />
        <label>Email</label>
        <input v-model="editing.email" />
        <div class="actions">
          <button @click="saveEdit">Save</button>
          <button @click="cancelEdit">Cancel</button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useUsers } from '../stores/useUsers'

type User = { id: string; username: string; fullName?: string; email?: string }

const { users, currentUser, updateUser, deleteUser } = useUsers()
const editing = ref<User | null>(null)

const usersList = computed(() => users.value)
function startEdit(u: User) { editing.value = { ...u } }
function cancelEdit() { editing.value = null }
function saveEdit() {
  if (!editing.value) return
  updateUser(editing.value)
  editing.value = null
}

function onDelete(id: string) {
  const ok = deleteUser(id)
  if (!ok) {
    // optional: show a message or ignore
    // console.warn('Not allowed to delete this user')
  }
}

function getReport(id: string){
  if (!currentUser.value) return
  alert(`Generating report for ${currentUser.value.username}`)
  for(const u of users.value){
    if(u.id === id){
      console.log(`Report for user: ${u.username}, Full Name: ${u.fullName}, Email: ${u.email}`)
      for(let i = 0; i < (u.expenses?.length ?? 0); i++){
        const expense = u.expenses![i];
        console.log(`Expense: ${expense.category}, Cost: ${expense.cost}, Description: ${expense.description}`)
      }
    }
  }
}
</script>

<style scoped>
.page { display:block; padding: 24px 0 }
.users-wrap { width:900px; max-width:95%; background:var(--color-card-bg); color:var(--color-card-text); padding:20px; border-radius:8px; box-shadow:0 6px 18px rgba(0,0,0,0.06); margin: 1.5rem auto }
.users-table { width:100%; border-collapse:collapse }
.users-table th,.users-table td { padding:8px; border-bottom:1px solid var(--color-border); text-align:left }
.edit-form { margin-top:12px; display:flex; flex-direction:column; gap:8px }
.actions { display:flex; gap:8px }
</style>
