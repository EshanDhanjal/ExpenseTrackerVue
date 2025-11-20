<script setup lang="ts">
import { ref, computed } from 'vue'
import { useUsers } from '../stores/useUsers'
import type { User as LocalUser } from '../stores/useUsers'
import { useUsersRemote } from '../stores/useUsersRemote'
import { useAuth } from '../stores/useAuth'
import type { RemoteUser } from '../stores/useUsersRemote'
import { useRouter } from 'vue-router'

type ExpenseRow = { category: string; cost: number; description: string; date?: string }
type User = {
  id: string
  username: string
  fullName?: string
  email?: string
  expenses?: ExpenseRow[]
}

const router = useRouter()
const { users, currentUser, updateUser, deleteUser } = useUsers()
const { usersRemote, loadingUsers, usersError } = useUsersRemote()
const { token, currentUser: authUser, logout } = useAuth()
const editing = ref<User | null>(null)
const reportDialog = ref(false)
const reportUser = ref<User | null>(null)
// Full report across all users
const allReportDialog = ref(false)
const selectedReportUserId = ref<string>('all')
const usersWithExpenses = ref<User[]>([])

// Prefer remote users when authenticated, else fallback to local demo users.
// Map remote user shape to local User interface so template can rely on unified fields.
const effectiveUsers = computed<User[]>(() => {
  if (token.value) {
    return usersRemote.value.map((u: RemoteUser) => ({
      id: u.id,
      username: u.username,
      fullName: u.full_name ?? '',
      email: u.email ?? '',
      expenses: [],
    }))
  }
  return users.value
})

const usersList = computed(() => {
  const sorted = [...effectiveUsers.value].sort((a, b) => {
    // Admin always first
    if (a.username === 'admin') return -1
    if (b.username === 'admin') return 1
    // Alphabetical for others
    return (a.username || '').localeCompare(b.username || '')
  })
  return sorted
})

const moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

// Unified current user (remote auth takes precedence)
const displayCurrentUser = computed(() => authUser.value || currentUser.value)
const isAdmin = computed(() => displayCurrentUser.value?.username === 'admin')

function dateMs(date?: string) {
  if (!date) return 0
  const parts = String(date).split('-')
  if (parts.length === 3) {
    const y = Number(parts[0])
    const m = Number(parts[1]) - 1
    const d = Number(parts[2])
    return new Date(y, m, d).getTime()
  }
  // fallback
  const t = Date.parse(date)
  return isNaN(t) ? 0 : t
}

const sortedExpenses = (exps: ExpenseRow[] = []) =>
  [...exps].sort((a, b) => dateMs(b.date) - dateMs(a.date))

const reportExpenses = computed(() => sortedExpenses(reportUser.value?.expenses ?? []))
const reportTotalCost = computed(() =>
  reportExpenses.value.reduce((sum, e) => {
    const c = Number(e.cost) || 0
    if (e.category === 'Income') return sum + c
    return sum - c
  }, 0),
)

function totalFor(expenses: ExpenseRow[] = []) {
  return expenses.reduce((sum, e) => {
    const c = Number(e.cost) || 0
    return e.category === 'Income' ? sum + c : sum - c
  }, 0)
}

// (Removed unused allReportRows computation to satisfy lint rules)

// Dropdown items and filtered list for full report
const userSelectItems = computed(() => [
  { title: 'All Users', value: 'all' },
  ...usersList.value.map((u) => ({
    title: u.username + (u.fullName ? ` (${u.fullName})` : ''),
    value: u.id,
  })),
])

const usersToShow = computed(() => {
  const source = usersWithExpenses.value.length > 0 ? usersWithExpenses.value : usersList.value
  return selectedReportUserId.value === 'all'
    ? source
    : source.filter((u) => u.id === selectedReportUserId.value)
})

function startEdit(u: User) {
  editing.value = { ...u }
}
function cancelEdit() {
  editing.value = null
}
function saveEdit() {
  if (!editing.value) return
  if (editing.value.username.trim() === '') {
    alert('Username cannot be empty.')
    return
  }
  if (editing.value.fullName && editing.value.fullName.length > 25) {
    alert('Full name cannot exceed 25 characters.')
    return
  }
  // Normalize expenses to match User type (ensure description string)
  const normalized = editing.value.expenses?.map((e) => ({
    id: (e as unknown as { id?: string }).id,
    category: e.category,
    cost: Number(e.cost) || 0,
    description: e.description,
    date: e.date,
  }))
  updateUser({
    id: editing.value.id,
    username: editing.value.username,
    fullName: editing.value.fullName,
    email: editing.value.email,
    expenses: normalized,
  } as LocalUser)
  editing.value = null
}

function onDelete(id: string) {
  if (!confirm('Are you sure you want to delete this user?')) return

  // If using remote auth, delete from backend
  if (token.value) {
    deleteRemoteUser(id)
  } else {
    // Local user deletion
    const ok = deleteUser(id)
    if (!ok) {
      alert('Failed to delete user. You may not have permission.')
    }
  }
}

async function deleteRemoteUser(userId: string) {
  const { authHeaders } = useAuth()
  try {
    const headers: HeadersInit = { ...(authHeaders() as Record<string, string>) }
    const res = await fetch(`http://localhost:5000/api/users/${userId}`, {
      method: 'DELETE',
      headers,
    })
    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(error.error || `Failed to delete user (${res.status})`)
    }
    // Refresh the user list after deletion
    const { fetchRemoteUsers } = useUsersRemote()
    await fetchRemoteUsers()
    alert('User deleted successfully')
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    alert(`Failed to delete user: ${message}`)
    console.error('Error deleting user:', err)
  }
}

function getReport(id: string) {
  // Find user from the effective users list (works for both local and remote)
  const u = effectiveUsers.value.find((user) => user.id === id)
  if (!u) {
    console.warn('User not found:', id)
    return
  }

  // If remote user and has token, fetch their expenses from backend
  if (token.value && u.expenses?.length === 0) {
    fetchUserExpenses(id).then((expenses) => {
      reportUser.value = { ...u, expenses }
      reportDialog.value = true
    })
  } else {
    reportUser.value = u
    reportDialog.value = true
  }
}

async function fetchUserExpenses(userId: string): Promise<ExpenseRow[]> {
  const { authHeaders } = useAuth()
  try {
    const headers: HeadersInit = { ...(authHeaders() as Record<string, string>) }
    const res = await fetch(`http://localhost:5000/api/expenses?userId=${userId}`, { headers })
    if (!res.ok) throw new Error(`Failed to fetch expenses (${res.status})`)
    const data = await res.json()

    // Map backend expense shape to frontend ExpenseRow
    return data.map((e: any) => ({
      category: e.expense_type || 'Other Expense',
      cost: Number(e.amount) || 0,
      description: e.description || '',
      date: `${e.year}-${String(e.month).padStart(2, '0')}-${String(e.day).padStart(2, '0')}`,
    }))
  } catch (err) {
    console.error('Error fetching expenses:', err)
    return []
  }
}

function closeReport() {
  reportDialog.value = false
  reportUser.value = null
}

async function openAllReport() {
  // If remote users (token exists), fetch expenses for all users
  if (token.value) {
    const usersWithExpensesData = await Promise.all(
      usersList.value.map(async (u) => {
        const expenses = await fetchUserExpenses(u.id)
        return { ...u, expenses }
      }),
    )
    usersWithExpenses.value = usersWithExpensesData
  } else {
    // Local users already have expenses in their data
    usersWithExpenses.value = usersList.value
  }
  allReportDialog.value = true
}

function closeAllReport() {
  allReportDialog.value = false
  usersWithExpenses.value = []
}

function onLogout() {
  if (token.value) {
    logout()
    router.push({ name: 'login' })
  }
}
</script>

<template>
  <div class="page">
    <section class="users-wrap">
      <h2>Users</h2>

      <div class="logged-in" v-if="displayCurrentUser">
        Logged in as: <strong>{{ displayCurrentUser?.username }}</strong>
        <v-btn v-if="token" size="small" variant="tonal" style="margin-left: 8px" @click="onLogout"
          >Log out</v-btn
        >
      </div>
      <div v-else class="logged-out">Not logged in. Showing local demo users.</div>

      <div v-if="token">
        <div v-if="loadingUsers">Loading remote users...</div>
        <div v-else-if="usersError" class="error">{{ usersError }}</div>
      </div>
      <v-btn v-if="isAdmin" @click="openAllReport"> Generate Full Report </v-btn>
      <table class="users-table">
        <thead>
          <tr>
            <th>Username</th>
            <th>Full name</th>
            <th>Email</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="u in usersList" :key="u.id">
            <tr v-if="displayCurrentUser && (isAdmin || displayCurrentUser.id === u.id)">
              <td>{{ u.username }}</td>
              <td>{{ u.fullName }}</td>
              <td>{{ u.email }}</td>
              <td>
                <button
                  class="pa-3"
                  v-if="displayCurrentUser && (displayCurrentUser.id === u.id || isAdmin)"
                  @click="startEdit(u)"
                >
                  Edit
                </button>
                <button
                  class="pa-3"
                  v-if="
                    u.username !== 'admin' &&
                    displayCurrentUser &&
                    (displayCurrentUser.id === u.id || isAdmin)
                  "
                  @click="onDelete(u.id)"
                >
                  Delete
                </button>
                <button
                  class="pa-3"
                  v-if="displayCurrentUser && (displayCurrentUser.id === u.id || isAdmin)"
                  @click="getReport(u.id)"
                >
                  Get Report
                </button>
              </td>
            </tr>
          </template>
          <tr v-if="usersList.length === 0 && !loadingUsers">
            <td colspan="4">No users yet.</td>
          </tr>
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

      <!-- Report Dialog -->
      <v-dialog v-model="reportDialog" max-width="700">
        <v-card>
          <v-card-title>User Report</v-card-title>
          <v-card-text v-if="reportUser">
            <div style="margin-bottom: 1rem">
              <p><strong>Username:</strong> {{ reportUser.username }}</p>
              <p><strong>Full Name:</strong> {{ reportUser.fullName || 'N/A' }}</p>
              <p><strong>Email:</strong> {{ reportUser.email || 'N/A' }}</p>
              <p><strong>User ID:</strong> {{ reportUser.id }}</p>
            </div>

            <h3 style="margin-top: 1rem; margin-bottom: 0.5rem">Expenses</h3>
            <div v-if="reportExpenses.length === 0" style="color: #666">No expenses recorded.</div>
            <table v-else style="width: 100%; border-collapse: collapse; margin-top: 0.5rem">
              <thead>
                <tr>
                  <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">
                    Category
                  </th>
                  <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">
                    Amount
                  </th>
                  <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">
                    Description
                  </th>
                  <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(exp, idx) in reportExpenses" :key="idx">
                  <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">
                    {{ exp.category }}
                  </td>
                  <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">
                    <span :class="exp.category === 'Income' ? 'income-amount' : 'expense-amount'">
                      {{ exp.category === 'Income' ? '▲ +' : '▼ -'
                      }}{{ moneyFmt.format(Number(exp.cost) || 0) }}
                    </span>
                  </td>
                  <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">
                    {{ exp.description || 'N/A' }}
                  </td>
                  <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">
                    {{ exp.date || 'N/A' }}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 0.5rem"><strong>Total</strong></td>
                  <td style="padding: 0.5rem">
                    <strong>
                      <span
                        :class="
                          reportTotalCost > 0
                            ? 'income-amount'
                            : reportTotalCost < 0
                              ? 'expense-amount'
                              : 'total-zero'
                        "
                      >
                        {{
                          (reportTotalCost >= 0 ? '' : '-') +
                          moneyFmt.format(Math.abs(reportTotalCost))
                        }}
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

      <!-- All Users Report Dialog -->
      <v-dialog v-model="allReportDialog" max-width="900">
        <v-card>
          <v-card-title>All Users Reports</v-card-title>
          <v-card-text style="max-height: 70vh; overflow: auto">
            <div style="display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem">
              <v-select
                v-model="selectedReportUserId"
                :items="userSelectItems"
                item-title="title"
                item-value="value"
                label="Select user"
                dense
                style="max-width: 320px"
              />
            </div>
            <div v-for="u in usersToShow" :key="u.id" style="margin-bottom: 1.5rem">
              <div style="margin-bottom: 0.5rem">
                <p><strong>Username:</strong> {{ u.username }}</p>
                <p><strong>Full Name:</strong> {{ u.fullName || 'N/A' }}</p>
                <p><strong>Email:</strong> {{ u.email || 'N/A' }}</p>
                <p><strong>User ID:</strong> {{ u.id }}</p>
              </div>
              <h3 style="margin: 0.5rem 0">Expenses</h3>
              <div v-if="(u.expenses?.length ?? 0) === 0" style="color: #666">
                No expenses recorded.
              </div>
              <table v-else style="width: 100%; border-collapse: collapse; margin-top: 0.25rem">
                <thead>
                  <tr>
                    <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">
                      Category
                    </th>
                    <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">
                      Amount
                    </th>
                    <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">
                      Description
                    </th>
                    <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(exp, idx) in sortedExpenses(u.expenses ?? [])" :key="idx">
                    <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">
                      {{ exp.category }}
                    </td>
                    <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">
                      <span :class="exp.category === 'Income' ? 'income-amount' : 'expense-amount'">
                        {{ exp.category === 'Income' ? '▲ +' : '▼ -'
                        }}{{ moneyFmt.format(Number(exp.cost) || 0) }}
                      </span>
                    </td>
                    <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">
                      {{ exp.description || 'N/A' }}
                    </td>
                    <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">
                      {{ exp.date || 'N/A' }}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 0.5rem"><strong>Total</strong></td>
                    <td style="padding: 0.5rem">
                      <strong>
                        <span
                          :class="
                            totalFor(u.expenses || []) > 0
                              ? 'income-amount'
                              : totalFor(u.expenses || []) < 0
                                ? 'expense-amount'
                                : 'total-zero'
                          "
                        >
                          {{
                            (totalFor(u.expenses || []) >= 0 ? '' : '-') +
                            moneyFmt.format(Math.abs(totalFor(u.expenses || [])))
                          }}
                        </span>
                      </strong>
                    </td>
                    <td></td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
              <hr style="border: none; border-top: 1px solid #ddd; margin: 1rem 0 0 0" />
            </div>
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn text @click="closeAllReport">Close</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </section>
  </div>
</template>

<style scoped>
.page {
  display: block;
  padding: 24px 0;
}
.users-wrap {
  width: 900px;
  max-width: 95%;
  background: var(--color-card-bg);
  color: var(--color-card-text);
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.06);
  margin: 1.5rem auto;
}
.users-table {
  width: 100%;
  border-collapse: collapse;
}
.users-table th,
.users-table td {
  padding: 8px;
  border-bottom: 1px solid var(--color-border);
  text-align: left;
}

.users-table button {
  padding: 6px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: #fff;
  color: #333;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s ease;
}

.users-table button:hover {
  background: #3b82f6;
  color: white;
  border-color: #3b82f6;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
}

.users-table button:active {
  transform: translateY(0);
}

.edit-form {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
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
.actions {
  display: flex;
  gap: 8px;
}
.income-amount {
  color: #29a431;
  font-weight: 600;
}
.expense-amount {
  color: #b71c1c;
  font-weight: 600;
}
.total-zero {
  color: #000;
  font-weight: 700;
}
</style>
