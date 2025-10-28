<script setup lang="ts">
import { ref, computed } from 'vue'
import { useUsers } from '../stores/useUsers'

type User = { id: string; username: string; fullName?: string; email?: string; expenses?: any[] }

const { users, currentUser, updateUser, deleteUser } = useUsers()
const editing = ref<User | null>(null)
const reportDialog = ref(false)
const reportUser = ref<User | null>(null)

const usersList = computed(() => users.value)

const moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const reportExpenses = computed(() => reportUser.value?.expenses ?? [])
const reportTotalCost = computed(() =>
  reportExpenses.value.reduce((sum, e) => {
    const c = Number(e.cost) || 0
    if (e.category === 'Income') return sum + c
    return sum - c
  }, 0)
)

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
  const u = users.value.find(user => user.id === id)
  if (!u) return
  reportUser.value = u
  reportDialog.value = true
}

function closeReport() {
  reportDialog.value = false
  reportUser.value = null
}
</script>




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
        <input v-model="editing.username"/>
        <label>Full name</label>
        <input v-model="editing.fullName" />
        <label>Email</label>
        <input v-model="editing.email" />
        <div class="actions">
          <button @click="saveEdit">Save</button>
          <button @click="cancelEdit">Cancel</button>
        </div>
      </div>

      <!-- Report Dialog -->
      <v-dialog v-model="reportDialog" max-width="700">
        <v-card>
          <v-card-title>User Report</v-card-title>
          <v-card-text v-if="reportUser">
            <div style="margin-bottom:1rem">
              <p><strong>Username:</strong> {{ reportUser.username }}</p>
              <p><strong>Full Name:</strong> {{ reportUser.fullName || 'N/A' }}</p>
              <p><strong>Email:</strong> {{ reportUser.email || 'N/A' }}</p>
              <p><strong>User ID:</strong> {{ reportUser.id }}</p>
            </div>
            
            <h3 style="margin-top:1rem;margin-bottom:0.5rem">Expenses</h3>
            <div v-if="reportExpenses.length === 0" style="color:#666">No expenses recorded.</div>
            <table v-else style="width:100%;border-collapse:collapse;margin-top:0.5rem">
              <thead>
                <tr>
                  <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Category</th>
                  <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Amount</th>
                  <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Description</th>
                  <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Date</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(exp, idx) in reportExpenses" :key="idx">
                  <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">{{ exp.category }}</td>
                  <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">
                    <span :class="exp.category === 'Income' ? 'income-amount' : 'expense-amount'">
                      {{ exp.category === 'Income' ? '▲ +' : '▼ -' }}{{ moneyFmt.format(Number(exp.cost) || 0) }}
                    </span>
                  </td>
                  <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">{{ exp.description || 'N/A' }}</td>
                  <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">{{ exp.date || 'N/A' }}</td>
                </tr>
                <tr>
                  <td style="padding:.5rem"><strong>Total</strong></td>
                  <td style="padding:.5rem">
                    <strong>
                      <span :class="reportTotalCost > 0 ? 'income-amount' : (reportTotalCost < 0 ? 'expense-amount' : 'total-zero')">
                        {{ (reportTotalCost >= 0 ? '' : '-') + moneyFmt.format(Math.abs(reportTotalCost)) }}
                      </span>
                    </strong>
                  </td>
                  <td></td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn text @click="closeReport">Close</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </section>
  </div>
</template>

<style scoped>
.page { display:block; padding: 24px 0 }
.users-wrap { width:900px; max-width:95%; background:var(--color-card-bg); color:var(--color-card-text); padding:20px; border-radius:8px; box-shadow:0 6px 18px rgba(0,0,0,0.06); margin: 1.5rem auto }
.users-table { width:100%; border-collapse:collapse }
.users-table th,.users-table td { padding:8px; border-bottom:1px solid var(--color-border); text-align:left }
.edit-form { margin-top:12px; display:flex; flex-direction:column; gap:8px }
.edit-form input {
  padding: 8px 12px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
}
.edit-form input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
.actions { display:flex; gap:8px }
.income-amount { color: #29a431; font-weight:600 }
.expense-amount { color: #b71c1c; font-weight:600 }
.total-zero { color: #000; font-weight:700 }
</style>
