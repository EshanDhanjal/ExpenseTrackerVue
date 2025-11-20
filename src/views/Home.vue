<!-- eslint-disable vue/multi-word-component-names -->
<script setup lang="ts">
import { useAuth } from '@/stores/useAuth'
import { useExpenses } from '@/stores/useExpenses'
import { useUsers } from '@/stores/useUsers'
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const { currentUser: authUser } = useAuth()
const { currentUser: localUser } = useUsers()
const { expenses: remoteExpenses, deleteExpense: deleteExpenseRemote } = useExpenses()
const router = useRouter()

// Use backend auth when available, fallback to local demo users
const displayUser = computed(() => authUser.value || localUser.value)

// Use remote expenses when available, fallback to local expenses
const expenses = computed(() => {
  if (remoteExpenses.value.length > 0) {
    return remoteExpenses.value.map(e => ({
      id: e.id,
      category: e.category,
      cost: e.amount,
      description: e.description ?? undefined,
      date: e.date
    }))
  }
  return localUser.value?.expenses ?? []
})

const moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

function formatDate(dateStr?: string) {
  if (!dateStr) return 'N/A'
  return dateStr
}

function getType(category: string) {
  return category === 'Income' ? 'Income' : 'Expense'
}

function addRecord() {
  router.push('/expenses')
}

function monthlyReport() {
  router.push('/monthly-report')
}

type Expense = {
  id?: string | number
  category: string
  cost: number
  description?: string
  date?: string
}

function editExpense() {
  router.push('/expenses')
  // The expense view will need to handle opening the edit dialog
  // For now, just navigate to expenses page
}

async function deleteExpense(expense: Expense) {
  if (!displayUser.value) return
  // If remote expenses loaded, attempt remote delete
  if (remoteExpenses.value.length > 0 && expense.id) {
    await deleteExpenseRemote(expense.id)
    return
  }
  // Fallback to local delete
  if (localUser.value && Array.isArray(localUser.value.expenses)) {
    const idx = localUser.value.expenses.findIndex((e: Expense) => e.id === expense.id)
    if (idx >= 0) {
      localUser.value.expenses.splice(idx, 1)
      const { updateUser } = useUsers()
      updateUser(localUser.value)
    }
  }
}
</script>

<template>
  <div class="home-page">
    <div v-if="displayUser" class="home-content">
      <h2 class="welcome">Welcome, {{ displayUser.username }}</h2>

      <div class="action-buttons">
        <button @click="addRecord" class="action-btn">Add Record</button>
        <button @click="monthlyReport" class="action-btn">Monthly Report</button>
      </div>

      <div class="expenses-table-container">
        <table class="expenses-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Type</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(expense, idx) in expenses.slice(0, 10)" :key="idx">
              <td>{{ formatDate(expense.date) }}</td>
              <td>{{ expense.category }}</td>
              <td>{{ moneyFmt.format(Number(expense.cost) || 0) }}</td>
              <td>{{ getType(expense.category) }}</td>
              <td class="action-icons">
                <span class="icon" @click="editExpense()" title="Edit">✏️</span>
                <span class="icon" @click="deleteExpense(expense)" title="Delete">🗑️</span>
              </td>
            </tr>
            <tr v-if="expenses.length === 0">
              <td colspan="5" style="text-align: center; padding: 20px; color: #666;">
                No expenses recorded yet. Click "Add Record" to get started.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div v-else class="home-content">
      <h2>Welcome to Project Foxtrot</h2>
      <div class="intro-section">
        <p class="intro-text">
          This application helps you manage and track your expenses efficiently.
          Keep track of your income and expenses, view monthly reports, and gain insights
          into your spending habits.
        </p>
        <div class="features">
          <h3>Features:</h3>
          <ul>
            <li>Add and manage expense records</li>
            <li>View monthly financial reports</li>
            <li>Track expenses by category</li>
            <li>Monitor your financial balance</li>
          </ul>
        </div>
        <div class="cta-section">
          <p>Get started by logging in or creating a new account.</p>
          <router-link to="/login">
            <button class="action-btn">Login / Register</button>
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.home-content {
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

.action-buttons {
  display: flex;
  gap: 15px;
  margin-bottom: 30px;
}

.action-btn {
  padding: 10px 20px;
  background: #3498db;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: white;
  font-weight: 500;
  transition: background 0.2s;
}

.action-btn:hover {
  background: #2980b9;
}

.expenses-table-container {
  margin-top: 20px;
}

.expenses-table {
  width: 100%;
  border-collapse: collapse;
}

.expenses-table th {
  text-align: left;
  padding: 12px;
  border-bottom: 2px solid #3498db;
  font-weight: 600;
  color: #2c3e50;
  background: #ecf0f1;
}

.expenses-table td {
  padding: 12px;
  border-bottom: 1px solid #eee;
  color: #666;
}

.expenses-table tbody tr:hover {
  background: #f9f9f9;
}

.action-icons {
  display: flex;
  gap: 10px;
}

.icon {
  cursor: pointer;
  font-size: 16px;
}

.icon:hover {
  opacity: 0.7;
}

.intro-section {
  max-width: 700px;
  margin: 0 auto;
}

.intro-text {
  font-size: 16px;
  line-height: 1.6;
  color: #666;
  margin-bottom: 30px;
}

.features {
  margin: 30px 0;
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  border-radius: 8px;
  border-left: 4px solid #3498db;
}

.features h3 {
  font-size: 18px;
  color: #333;
  margin-bottom: 15px;
}

.features ul {
  list-style-position: inside;
  color: #666;
  line-height: 1.8;
}

.features li {
  margin-bottom: 8px;
}

.cta-section {
  text-align: center;
  margin-top: 30px;
  padding-top: 30px;
  border-top: 1px solid #eee;
}

.cta-section p {
  margin-bottom: 20px;
  color: #666;
}
</style>
