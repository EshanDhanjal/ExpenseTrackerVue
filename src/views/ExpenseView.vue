<script setup lang="ts">
import { useAuth } from '../stores/useAuth'
import { useExpenses } from '../stores/useExpenses'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

type UIExpense = {
  id?: string | number
  category: string
  cost: number | string
  description?: string | null
  date?: string | null
}

const router = useRouter()
const { currentUser, logout, token } = useAuth()
const {
  expenses: remoteExpenses,
  addExpense: addExpenseRemote,
  updateExpense: updateExpenseRemote,
  deleteExpense: deleteExpenseRemote,
  loading: expensesLoading,
  error: expensesError,
} = useExpenses()

const newCategory = ref('')
const newCost = ref<number | null>(null)
const newDescription = ref('')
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
  { title: 'Income' },
  { title: 'Food' },
  { title: 'Transportation' },
  { title: 'Utilities' },
  { title: 'Entertainment' },
  { title: 'Healthcare' },
  { title: 'Other Expense' },
]

const filters = [
  { title: 'Today' },
  { title: 'This Week' },
  { title: 'This Month' },
  { title: 'This Year' },
  { title: 'All' },
]

const expenses = computed<UIExpense[]>(() => {
  if (remoteExpenses.value.length > 0)
    return remoteExpenses.value.map((e) => ({
      id: e.id,
      category: e.category,
      cost: e.amount,
      description: e.description ?? undefined,
      date: e.date,
    }))
  return []
})

function parseYMD(dateStr?: string | null) {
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
  id?: string | number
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
    id: item.id,
    category: item.category,
    cost: Number(item.cost),
    description: (item.description || '') as string,
    date: (item.date || '') as string,
  }
  editDialog.value = true
}

async function saveEdit() {
  if (!editingItem.value || !editingItem.value.id) return

  const amount = Number(editingItem.value.cost)
  if (!Number.isFinite(amount) || amount <= 0) {
    addError.value = 'Amount must be a valid positive number.'
    return
  }

  if (!editingItem.value.category) {
    addError.value = 'Please select a category.'
    return
  }

  if (!editingItem.value.date) {
    addError.value = 'Please select a date.'
    return
  }

  const updated = await updateExpenseRemote(editingItem.value.id, {
    category: editingItem.value.category,
    amount,
    description: editingItem.value.description || undefined,
    date: editingItem.value.date,
  })

  if (!updated) {
    addError.value = expensesError.value || 'Failed to update expense.'
    return
  }

  editDialog.value = false
  editingIndex.value = null
  editingItem.value = null
  addError.value = null
}

function cancelEdit() {
  editDialog.value = false
  editingIndex.value = null
  editingItem.value = null
  addError.value = null
}

async function addExpense() {
  addError.value = null
  if (!currentUser.value) {
    addError.value = 'No user is currently logged in.'
    return
  }
  const category = (newCategory.value || '').trim()
  const amount = Number(newCost.value)
  const description = (newDescription.value || '').trim()
  const date = newDate.value
  if (!category) {
    addError.value = 'Please choose a category.'
    return
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    addError.value = 'Please enter a valid positive amount.'
    return
  }
  if (!date) {
    addError.value = 'Please select a date.'
    return
  }

  // Remote first
  const created = await addExpenseRemote({
    userId: currentUser.value.id,
    category,
    amount,
    description: description || undefined,
    date,
  })
  if (!created) {
    addError.value = expensesError.value || 'Failed to add expense.'
    return
  }

  // Clear form
  newCost.value = null
  newCategory.value = ''
  newDescription.value = ''
  newDate.value = ''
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
  // No local mode anymore
}
</script>

<template>
  <v-card class="pa-4">
    <v-card-title
      style="display: flex; align-items: center; justify-content: space-between; gap: 8px"
    >
      <span
        >Expenses for {{ currentUser?.username }}
        <span v-if="expensesLoading" style="font-size: 0.8em">(Loading...)</span></span
      >
    </v-card-title>
    <h2>Add New Expense</h2>
    <v-form
      class="expense-form"
      @submit.prevent="addExpense"
      style="display: flex; gap: 0.5rem; align-items: center; margin: 0.5rem 0; flex-wrap: wrap"
    >
      <v-select
        v-model="newCategory"
        :items="categories"
        item-title="title"
        item-value="title"
        label="Category"
        dense
        style="min-width: 160px"
      ></v-select>
      <input v-model.number="newCost" type="number" placeholder="Amount" />
      <v-text-field v-model="newDescription" placeholder="Description (optional)" />
      <v-text-field v-model="newDate" type="date" label="Date" dense style="min-width: 160px" />
      <v-btn type="submit" color="green">Add Expense</v-btn>
    </v-form>
    <div v-if="addError" style="color: #b71c1c; margin-bottom: 0.5rem">{{ addError }}</div>
    <div v-if="expensesError" style="color: #b71c1c; margin-bottom: 0.5rem">
      {{ expensesError }}
    </div>

    <h2>Filters</h2>
    <v-row style="align-items: center; gap: 8px; margin-bottom: 8px; margin-top: 10px">
      <v-select
        v-model="currentFilter"
        :items="filters"
        item-title="title"
        item-value="title"
        label="Filter"
        dense
        style="min-width: 160px; max-width: 200px"
      ></v-select>
      <v-text-field v-model="filterFrom" type="date" label="From" dense style="min-width: 160px" />
      <v-text-field v-model="filterTo" type="date" label="To" dense style="min-width: 160px" />
    </v-row>
    <h2>Expense List</h2>
    <table class="expenses-table" style="width: 100%; border-collapse: collapse">
      <thead>
        <tr>
          <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">Category</th>
          <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">Amount</th>
          <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">
            Description
          </th>
          <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">Date</th>
          <th style="text-align: left; padding: 0.5rem; border-bottom: 1px solid #ddd">Options</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(item, idx) in filteredExpenses" :key="idx">
          <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">{{ item.category }}</td>
          <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">
            <span :class="item.category === 'Income' ? 'income-amount' : 'expense-amount'">
              {{ item.category === 'Income' ? '▲ +' : '▼ -'
              }}{{ moneyFmt.format(Number(item.cost) || 0) }}
            </span>
          </td>
          <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">{{ item.description }}</td>
          <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">{{ item.date }}</td>
          <td style="padding: 0.5rem; border-bottom: 1px solid #f0f0f0">
            <v-btn
              icon
              color="red"
              @click="deleteExpense(idx)"
              aria-label="Delete expense"
              title="Delete expense"
            >
              <v-icon>mdi-trash-can</v-icon>
            </v-btn>
            <v-btn
              icon
              color="blue"
              @click="openEdit(idx)"
              aria-label="Edit expense"
              title="Edit expense"
            >
              <v-icon>mdi-pencil</v-icon>
            </v-btn>
          </td>
        </tr>

        <tr>
          <td style="padding: 0.5rem"><strong>Total</strong></td>
          <td style="padding: 0.5rem">
            <strong
              ><span
                :class="
                  totalCost > 0 ? 'income-amount' : totalCost < 0 ? 'expense-amount' : 'total-zero'
                "
                >{{ (totalCost >= 0 ? '' : '-') + moneyFmt.format(Math.abs(totalCost)) }}</span
              ></strong
            >
          </td>
          <td></td>
          <td></td>
        </tr>
      </tbody>
    </table>

    <!-- Edit Expense Dialog -->
    <v-dialog v-model="editDialog" max-width="500">
      <v-card>
        <v-card-title>Edit Expense</v-card-title>
        <v-card-text>
          <div v-if="editingItem" style="display: flex; flex-direction: column; gap: 16px">
            <v-select
              v-model="editingItem.category"
              :items="categories"
              item-title="title"
              item-value="title"
              label="Category"
              dense
            ></v-select>
            <v-text-field
              v-model.number="editingItem.cost"
              type="number"
              label="Amount"
              dense
            ></v-text-field>
            <v-text-field
              v-model="editingItem.description"
              label="Description"
              dense
            ></v-text-field>
            <v-text-field v-model="editingItem.date" type="date" label="Date" dense></v-text-field>
          </div>
          <div v-if="addError" style="color: #b71c1c; margin-top: 12px">{{ addError }}</div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="cancelEdit">Cancel</v-btn>
          <v-btn color="primary" @click="saveEdit">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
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

.form-row input[type='text'],
.form-row input[type='number'],
.form-row input[type='date'],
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

.radio-label input[type='radio'] {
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
