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
const { users, currentUser: localUser, updateUser, deleteUser } = useUsers()
const { usersRemote, loadingUsers, usersError } = useUsersRemote()
const { token, currentUser: authUser, logout } = useAuth()
const editing = ref<User | null>(null)
const editDialog = ref(false)
const deleteDialog = ref(false)
const userToDelete = ref<User | null>(null)
const reportDialog = ref(false)
const reportUser = ref<User | null>(null)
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

// Prefer backend auth user for display; fallback to local demo user
const displayCurrentUser = computed(() => authUser.value || localUser.value)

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

function dateMs(date?: string) {
  if (!date) return 0
  const parts = String(date).split('-')
  if (parts.length === 3) {
    const y = Number(parts[0])
    const m = Number(parts[1]) - 1
    const d = Number(parts[2])
    return new Date(y, m, d).getTime()
  }
  const t = Date.parse(date)
  return isNaN(t) ? 0 : t
}

const sortedExpenses = (exps: any[] = []) =>
  [...exps].sort((a, b) => dateMs(b?.date) - dateMs(a?.date))

const reportExpenses = computed(() => sortedExpenses(reportUser.value?.expenses ?? []))
const reportTotalCost = computed(() =>
  reportExpenses.value.reduce((sum, e) => {
    const c = Number(e.cost) || 0
    if (e.category === 'Income') return sum + c
    return sum - c
  }, 0),
)

function totalFor(expenses: any[] = []) {
  return expenses.reduce((sum, e) => {
    const c = Number(e?.cost) || 0
    return e?.category === 'Income' ? sum + c : sum - c
  }, 0)
}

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

const isAdmin = computed(() => displayCurrentUser.value?.username === 'admin')

function startEdit(u: User) {
  editing.value = { ...u }
  editDialog.value = true
}
function cancelEdit() {
  editing.value = null
  editDialog.value = false
}
async function saveEdit() {
  if (!editing.value) return
  if (editing.value.fullName && editing.value.fullName.trim() === '') {
    alert('Full name cannot be empty.')
    return
  }
  if (editing.value.fullName && editing.value.fullName.length > 100) {
    alert('Full name cannot exceed 100 characters.')
    return
  }
  if (editing.value.email && editing.value.email.trim() === '') {
    alert('Email cannot be empty.')
    return
  }

  // If using remote auth, update via backend
  if (token.value) {
    try {
      const { authHeaders } = useAuth()
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(authHeaders() as Record<string, string>),
      }

      const payload: Record<string, string> = {}
      if (editing.value.fullName) payload.fullName = editing.value.fullName
      if (editing.value.email) payload.email = editing.value.email
      // Only include password if it was changed (not empty)
      const passwordInput = document.querySelector<HTMLInputElement>('input[type="password"]')
      if (passwordInput?.value) {
        payload.password = passwordInput.value
      }

      const res = await fetch(`http://localhost:5000/api/users/${editing.value.id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: 'Unknown error' }))
        throw new Error(error.error || `Failed to update user (${res.status})`)
      }

      alert('User updated successfully')
      editing.value = null
      editDialog.value = false

      // Refresh the user list
      const { fetchRemoteUsers } = useUsersRemote()
      await fetchRemoteUsers()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      alert(`Failed to update user: ${message}`)
      console.error('Error updating user:', err)
    }
  } else {
    // Local user update (fallback for demo mode)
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
    editDialog.value = false
  }
}

function onDelete(id: string) {
  if (!confirm('Are you sure you want to delete this user?')) return

  // Check if user is deleting themselves
  const isDeletingSelf = displayCurrentUser.value?.id === id

  // If using remote auth, delete from backend
  if (token.value) {
    deleteRemoteUser(id, isDeletingSelf)
  } else {
    // Local user deletion
    const ok = deleteUser(id)
    if (!ok) {
      alert('Failed to delete user. You may not have permission.')
    } else if (isDeletingSelf) {
      // Log out if user deleted themselves
      logout()
      router.push({ name: 'login' })
    }
  }
}

async function deleteRemoteUser(userId: string, isDeletingSelf: boolean) {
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

    alert('User deleted successfully')

    // If user deleted themselves, log out and redirect
    if (isDeletingSelf) {
      logout()
      router.push({ name: 'login' })
    } else {
      // Otherwise, refresh the user list
      const { fetchRemoteUsers } = useUsersRemote()
      await fetchRemoteUsers()
    }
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
  <div class="users-page">
    <div class="users-content">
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
            <th class="pa-5">Username</th>
            <th class="pa-5">Email</th>
            <th class="pa-5">Type</th>
            <th class="pa-5">Individual Report</th>
            <th></th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <template v-for="u in usersList" :key="u.id">
            <tr v-if="displayCurrentUser && (isAdmin || displayCurrentUser.id === u.id)">
              <td class="pa-5">{{ u.username }}</td>
              <td class="pa-5">{{ u.email || 'N/A' }}</td>
              <td class="pa-5">{{ u.username === 'admin' ? 'Admin' : 'User' }}</td>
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
            <td colspan="6" style="text-align: center; padding: 20px; color: #666">
              No users yet.
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Edit User Modal -->
      <div v-if="editDialog" class="modal-overlay" @click="cancelEdit">
        <div class="modal-content" @click.stop>
          <h3>Edit User</h3>
          <div v-if="editing" class="edit-form">
            <div class="form-row">
              <label>Name:</label>
              <input v-model="editing.fullName" />
            </div>
            <div class="form-row">
              <label>Email:</label>
              <input v-model="editing.email" />
            </div>
            <div class="form-row">
              <label>Password:</label>
              <input type="password" placeholder="Leave blank to keep current" />
            </div>
            <div class="modal-actions">
              <button @click="cancelEdit" class="cancel-btn">Cancel</button>
              <button @click="saveEdit" class="save-btn">Save Changes</button>
            </div>
          </div>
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

      <!-- All Users Report Dialog (keeping for backward compatibility) -->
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
    </div>
  </div>
</template>

<style scoped>
.users-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.users-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.welcome {
  font-size: 24px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 20px;
  border-left: 4px solid #3498db;
  padding-left: 15px;
}

.admin-actions {
  margin-bottom: 20px;
}

.report-link-btn {
  display: inline-block;
  padding: 10px 20px;
  background: #9b59b6;
  border: none;
  border-radius: 4px;
  color: white;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: background 0.2s;
}

.report-link-btn:hover {
  background: #8e44ad;
}

.users-table {
  width: 100%;
  border-collapse: collapse;
}

.users-table th {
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
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.form-row label {
  min-width: 80px;
  font-size: 14px;
  color: #333;
}

.form-row input {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
}

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 20px;
}

.save-btn,
.cancel-btn,
.delete-btn {
  padding: 8px 16px;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.save-btn {
  background: #27ae60;
  color: white;
  border: none;
}

.save-btn:hover {
  background: #229954;
}

.cancel-btn {
  background: #95a5a6;
  color: white;
  border: none;
}

.cancel-btn:hover {
  background: #7f8c8d;
}

.delete-btn {
  background: #e74c3c;
  color: white;
  border: none;
}

.delete-btn:hover {
  background: #c0392b;
}

.delete-modal {
  text-align: center;
}

.delete-question {
  font-size: 16px;
  color: #333;
  margin-bottom: 20px;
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
