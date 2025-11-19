<script setup lang="ts">
import { useAuth } from '../stores/useAuth'
import { useExpenses } from '../stores/useExpenses'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

const { currentUser, logout, token } = useAuth()
const { expenses: remoteExpenses, addExpense: addExpenseRemote, deleteExpense: deleteExpenseRemote, loading: expensesLoading, error: expensesError } = useExpenses()
const router = useRouter()

// Use remote expenses when available, fallback to empty array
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
  return []
})

const newName = ref('')
const transactionType = ref<'Income' | 'Expense'>('Expense')
const newCost = ref<number | null>(null)
const newCategory = ref('')
const newDate = ref('')
const currentFilter = ref('All')
const filterFrom = ref('')
const filterTo = ref('')

function formatYMD(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// when a preset filter is selected, populate the from/to fields automatically
watch(currentFilter, (val) => {
  const today = new Date()
  switch (val) {
    case 'Today':
      filterFrom.value = formatYMD(today)
      filterTo.value = formatYMD(today)
      break
    case 'This Week': {
      const from = new Date(today)
      from.setDate(today.getDate() - 6)
      filterFrom.value = formatYMD(from)
      filterTo.value = formatYMD(today)
      break
    }
    case 'This Month': {
      const from = new Date(today.getFullYear(), today.getMonth(), 1)
      const to = new Date(today.getFullYear(), today.getMonth() + 1, 0)
      filterFrom.value = formatYMD(from)
      filterTo.value = formatYMD(to)
      break
    }
    case 'This Year': {
      const from = new Date(today.getFullYear(), 0, 1)
      const to = new Date(today.getFullYear(), 11, 31)
      filterFrom.value = formatYMD(from)
      filterTo.value = formatYMD(to)
      break
    }
    case 'All':
    default:
      filterFrom.value = ''
      filterTo.value = ''
      break
  }
})
const categories = [
  { title: 'Food' },
  { title: 'Rent' },
  { title: 'Entertainment' },
  { title: 'Other' },
]
const filters = [
  { title: 'Today' },
  { title: 'This Week' },
  { title: 'This Month' },
  { title: 'This Year' },
  { title: 'All' },
]

function parseYMD(dateStr?: string) {
  if (!dateStr) return null
  const parts = dateStr.split('-')
  if (parts.length !== 3) return null
  const y = Number(parts[0])
  const m = Number(parts[1]) - 1
  const d = Number(parts[2])
  return new Date(y, m, d)
}

const moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const filteredExpenses = computed(() => {
  const all = expenses.value.slice() // copy
  const filter = currentFilter.value || 'All'
  const today = new Date()

  const matched = all.filter((e) => {
    if (!e || !e.date) return filter === 'All'
    const dt = parseYMD(e.date)
    if (!dt) return filter === 'All'

    switch (filter) {
      case 'Daily':
        return (
          dt.getFullYear() === today.getFullYear() &&
          dt.getMonth() === today.getMonth() &&
          dt.getDate() === today.getDate()
        )
      case 'Weekly': {
        const diff = (today.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24)
        return diff >= 0 && diff < 7
      }
      case 'Monthly':
        return dt.getFullYear() === today.getFullYear() && dt.getMonth() === today.getMonth()
      case 'Yearly':
        return dt.getFullYear() === today.getFullYear()
      case 'All':
      default:
        return true
    }
  })

  // sort newest first by date (parsed). Items with missing/invalid date go to the end.
  matched.sort((a, b) => {
    const da = parseYMD(a.date)?.getTime() ?? 0
    const db = parseYMD(b.date)?.getTime() ?? 0
    return db - da
  })

  // apply explicit from/to range if provided
  const fromDt = parseYMD(filterFrom.value)
  const toDt = parseYMD(filterTo.value)
  if (fromDt || toDt) {
    return matched.filter((e) => {
      const dt = parseYMD(e.date)
      if (!dt) return false
      if (fromDt && dt.getTime() < fromDt.getTime()) return false
      if (toDt && dt.getTime() > toDt.getTime()) return false
      return true
    })
  }

  return matched
})

const totalCost = computed(() =>
  filteredExpenses.value.reduce((sum, e) => {
    const c = Number(e.cost) || 0
    if (e.category === 'Income') return sum + c
    return sum - c
  }, 0),
)

const editingIndex = ref<number | null>(null)
const editingItem = ref<{
  category: string
  cost: number
  description: string
  date: string
} | null>(null)
const editDialog = ref(false)
const addError = ref<string | null>(null)

function openEdit(idx: number) {
  const list = filteredExpenses.value
  const item = list[idx]
  if (!item) return
  editingIndex.value = idx
  editingItem.value = {
    category: item.category,
    cost: Number(item.cost),
    description: (item.description || '') as string,
    date: (item.date || '') as string,
  }
  editDialog.value = true
}

function saveEdit() {
  // Edit functionality disabled - backend doesn't support updates yet
  // This would require a PUT/PATCH endpoint
  alert('Edit functionality requires backend support. Please delete and re-add the expense.')
  editDialog.value = false
  editingIndex.value = null
  editingItem.value = null
}

function cancelEdit() {
  editDialog.value = false
  editingIndex.value = null
  editingItem.value = null
}

async function addExpense() {
  addError.value = null
  if (!currentUser.value) {
    addError.value = 'No user is currently logged in.'
    return
  }
  const name = (newName.value || '').trim()
  const category = transactionType.value === 'Income' ? 'Income' : ((newCategory.value || '').trim())
  const amount = Number(newCost.value)
  const date = newDate.value || new Date().toISOString().slice(0, 10)
  
  if (!name) {
    addError.value = 'Please enter a name.'
    return
  }
  if (transactionType.value === 'Expense' && !category) {
    addError.value = 'Please choose a category.'
    return
  }
  if (isNaN(amount) || amount <= 0) {
    addError.value = 'Please enter a valid positive amount.'
    return
  }

  // Use backend API
  const created = await addExpenseRemote({
    userId: currentUser.value.id,
    category,
    amount,
    description: name,
    date
  })
  
  if (!created) {
    addError.value = expensesError.value || 'Failed to add expense.'
    return
  }

  // Clear form
  newName.value = ''
  newCost.value = null
  newCategory.value = ''
  newDate.value = ''
  transactionType.value = 'Expense'
}

async function deleteExpense(indexOrId: number | string) {
  if (!currentUser.value) return
  // If remote expenses loaded, attempt remote delete
  if (remoteExpenses.value.length > 0) {
    const id = typeof indexOrId === 'number' ? filteredExpenses.value[indexOrId]?.id : indexOrId
    if (!id) return
    const ok = await deleteExpenseRemote(id as string | number)
    if (!ok) {
      addError.value = expensesError.value || 'Failed to delete expense.'
    }
    return
  }
  // No local mode anymore - backend is required
}
</script>

<template>
  <div class="expense-page">
    <div class="expense-content">
      <h2>Add Record</h2>
      <form class="add-record-form" @submit.prevent="addExpense">
        <div class="form-row">
          <label>Name:</label>
          <input v-model="newName" type="text" placeholder="Enter name" required />
        </div>

        <div class="form-row">
          <label>Type:</label>
          <div class="radio-group">
            <label class="radio-label">
              <input
                type="radio"
                v-model="transactionType"
                value="Income"
                name="transactionType"
              />
              Income
            </label>
            <label class="radio-label">
              <input
                type="radio"
                v-model="transactionType"
                value="Expense"
                name="transactionType"
              />
              Expense
            </label>
          </div>
        </div>

        <div class="form-row">
          <label>Amount:</label>
          <div class="amount-input">
            <span class="dollar-sign">$</span>
            <input
              v-model.number="newCost"
              type="number"
              step="0.01"
              placeholder="0.00"
              required
            />
          </div>
        </div>

        <div class="form-row" v-if="transactionType === 'Expense'">
          <label>Category:</label>
          <select v-model="newCategory" required>
            <option value="">Select category</option>
            <option v-for="cat in categories" :key="cat.title" :value="cat.title">
              {{ cat.title }}
            </option>
          </select>
        </div>

        <div class="form-row">
          <label>Date:</label>
          <input v-model="newDate" type="date" />
        </div>

        <button type="submit" class="save-btn" :disabled="expensesLoading">Save</button>
      </form>
      <div v-if="addError" class="error-message">{{ addError }}</div>
      <div v-if="expensesError" class="error-message">{{ expensesError }}</div>
      <div v-if="expensesLoading" class="loading-message">Loading expenses...</div>

      <!-- Edit dialog -->
      <div v-if="editDialog" class="modal-overlay" @click="cancelEdit">
        <div class="modal-content" @click.stop>
          <h3>Edit Expense</h3>
          <div v-if="editingItem" class="edit-form">
            <div class="form-row">
              <label>Category:</label>
              <select v-model="editingItem.category">
                <option value="Income">Income</option>
                <option v-for="cat in categories" :key="cat.title" :value="cat.title">
                  {{ cat.title }}
                </option>
              </select>
            </div>
            <div class="form-row">
              <label>Amount:</label>
              <input v-model.number="editingItem.cost" type="number" step="0.01" />
            </div>
            <div class="form-row">
              <label>Description:</label>
              <input v-model="editingItem.description" type="text" />
            </div>
            <div class="form-row">
              <label>Date:</label>
              <input v-model="editingItem.date" type="date" />
            </div>
            <div class="modal-actions">
              <button @click="cancelEdit" class="cancel-btn">Cancel</button>
              <button @click="saveEdit" class="save-btn">Save</button>
            </div>
          </div>
        </div>
      </div>

      <h2 style="margin-top: 30px">Filters</h2>
      <div class="filters">
        <select v-model="currentFilter" class="filter-select">
          <option v-for="filter in filters" :key="filter.title" :value="filter.title">
            {{ filter.title }}
          </option>
        </select>
        <input v-model="filterFrom" type="date" class="date-input" placeholder="From" />
        <input v-model="filterTo" type="date" class="date-input" placeholder="To" />
      </div>

      <h2 style="margin-top: 30px">Expense List <span v-if="expensesLoading" style="font-size:0.8em;">(Loading...)</span></h2>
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
          <tr v-for="(item, idx) in filteredExpenses" :key="idx">
            <td>{{ item.date || 'N/A' }}</td>
            <td>{{ item.category }}</td>
            <td>
              <span :class="item.category === 'Income' ? 'income-amount' : 'expense-amount'">
                {{ moneyFmt.format(Number(item.cost) || 0) }}
              </span>
            </td>
            <td>{{ item.category === 'Income' ? 'Income' : 'Expense' }}</td>
            <td class="action-icons">
              <span class="icon" @click="openEdit(idx)" title="Edit">✏️</span>
              <span class="icon" @click="deleteExpense(idx)" title="Delete">🗑️</span>
            </td>
          </tr>
          <tr v-if="filteredExpenses.length === 0">
            <td colspan="5" style="text-align: center; padding: 20px; color: #666;">
              No expenses found.
            </td>
          </tr>
          <tr v-if="filteredExpenses.length > 0">
            <td><strong>Total</strong></td>
            <td></td>
            <td>
              <strong>
                <span
                  :class="
                    totalCost > 0 ? 'income-amount' : totalCost < 0 ? 'expense-amount' : 'total-zero'
                  "
                >
                  {{ (totalCost >= 0 ? '' : '-') + moneyFmt.format(Math.abs(totalCost)) }}
                </span>
              </strong>
            </td>
            <td></td>
            <td></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.expense-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.expense-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

h2 {
  font-size: 20px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 20px;
  border-left: 4px solid #3498db;
  padding-left: 15px;
}

.add-record-form {
  border: 2px solid #3498db;
  border-radius: 8px;
  padding: 20px;
  max-width: 500px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  background: #f8f9fa;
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

.form-row input[type="text"],
.form-row input[type="number"],
.form-row input[type="date"],
.form-row select {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
  transition: border-color 0.2s;
}

.form-row input:focus,
.form-row select:focus {
  outline: none;
  border-color: #3498db;
  box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
}

.radio-group {
  display: flex;
  gap: 20px;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  min-width: auto;
}

.radio-label input[type="radio"] {
  width: auto;
  flex: none;
}

.amount-input {
  display: flex;
  align-items: center;
  flex: 1;
}

.dollar-sign {
  padding: 8px 4px 8px 10px;
  border: 1px solid #ccc;
  border-right: none;
  border-radius: 4px 0 0 4px;
  background: #f9f9f9;
}

.amount-input input {
  border-left: none;
  border-radius: 0 4px 4px 0;
}

.save-btn {
  padding: 10px 20px;
  background: #27ae60;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: white;
  font-weight: 500;
  align-self: center;
  margin-top: 10px;
  transition: background 0.2s;
}

.save-btn:hover {
  background: #229954;
}

.error-message {
  color: #b71c1c;
  margin-top: 10px;
  font-size: 14px;
}

.filters {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.filter-select,
.date-input {
  padding: 8px 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
}

.expenses-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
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

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 30px;
  border-radius: 4px;
  max-width: 500px;
  width: 90%;
}

.modal-content h3 {
  margin-bottom: 20px;
  font-size: 18px;
  color: #333;
}

.edit-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 10px;
}

.cancel-btn {
  padding: 8px 16px;
  background: #95a5a6;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: white;
  transition: background 0.2s;
}

.cancel-btn:hover {
  background: #7f8c8d;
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
