<script setup lang="ts">
import { useUsers } from '../stores/useUsers'
import { computed, ref, watch } from 'vue'

const { users, currentUser, updateUser } = useUsers()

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
const expenses = computed(() => currentUser.value?.expenses ?? [])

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
  // idx refers to position in filteredExpenses; map back to the user's expense array by id/identity
  const list = filteredExpenses.value
  const item = list[idx]
  if (!item || !currentUser.value || !Array.isArray(currentUser.value.expenses)) return
  // find the index in the user's actual expenses array by id
  const realIdx = currentUser.value.expenses.findIndex((e: any) => e.id === (item as any).id)
  if (realIdx < 0) return
  editingIndex.value = realIdx
  editingItem.value = {
    category: item.category,
    cost: Number(item.cost),
    description: (item.description || '') as string,
    date: (item.date || '') as string,
  }
  editDialog.value = true
}

function saveEdit() {
  if (editingIndex.value === null || !editingItem.value || !currentUser.value) return
  if (editingItem.value.cost <= 0) {
    alert('Cost must be a valid positive number.')
    return
  }
  const idx = editingIndex.value
  if (!Array.isArray(currentUser.value.expenses)) currentUser.value.expenses = []
  // preserve id
  const existing = currentUser.value.expenses[idx] as any
  currentUser.value.expenses[idx] = {
    id: existing?.id || Date.now().toString(),
    ...editingItem.value,
  }
  // Re-sort after edit in case the date changed
  currentUser.value.expenses.sort((a: any, b: any) => {
    const ta = parseYMD(a?.date)?.getTime() ?? 0
    const tb = parseYMD(b?.date)?.getTime() ?? 0
    return tb - ta
  })
  if (typeof updateUser === 'function') updateUser(currentUser.value)
  editDialog.value = false
  editingIndex.value = null
  editingItem.value = null
}

function cancelEdit() {
  editDialog.value = false
  editingIndex.value = null
  editingItem.value = null
}

function addExpense() {
  console.log('[ExpenseView] addExpense called', {
    newCategory: newCategory.value,
    newCost: newCost.value,
    newDescription: newDescription.value,
    newDate: newDate.value,
    currentUser: currentUser.value && {
      id: currentUser.value.id,
      username: currentUser.value.username,
    },
  })
  addError.value = null
  if (!currentUser.value) {
    addError.value = 'No user is currently logged in.'
    console.warn('[ExpenseView] cannot add expense: no currentUser')
    return
  }
  const category = (newCategory.value || '').trim()
  const cost = Number(newCost.value)
  const description = (newDescription.value || '').trim()
  const date = newDate.value || new Date().toISOString().slice(0, 10)
  if (!category) {
    addError.value = 'Please choose a category.'
    return
  }
  if (isNaN(cost) || cost <= 0) {
    addError.value = 'Please enter a valid positive amount.'
    return
  }

  // Initialize expenses array if needed
  if (!Array.isArray(currentUser.value.expenses)) {
    currentUser.value.expenses = []
  }

  // Create expense with unique id
  const id = Date.now().toString() + Math.random().toString(36).slice(2, 9)
  currentUser.value.expenses.push({ id, category, cost, description, date })
  // Keep expenses sorted by date (newest first) after adding
  currentUser.value.expenses.sort((a: any, b: any) => {
    const ta = parseYMD(a?.date)?.getTime() ?? 0
    const tb = parseYMD(b?.date)?.getTime() ?? 0
    return tb - ta
  })

  // Persist via store
  const updated = updateUser(currentUser.value)
  if (!updated) {
    // Fallback: save directly to localStorage
    try {
      const allUsers = users.value
      const idx = allUsers.findIndex((u) => u.id === currentUser.value!.id)
      if (idx >= 0) {
        allUsers[idx] = currentUser.value
        localStorage.setItem('vue-demo-users', JSON.stringify(allUsers))
        console.log('[ExpenseView] fallback save succeeded')
      } else {
        addError.value = 'Failed to save expense (user not found in store).'
      }
    } catch (err) {
      addError.value = 'Failed to save expense to localStorage.'
      console.error(err)
    }
  }

  // Clear form
  newCategory.value = ''
  newCost.value = null
  newDescription.value = ''
  newDate.value = ''
}

function deleteExpense(indexOrId: number | string) {
  if (!currentUser.value || !Array.isArray(currentUser.value.expenses)) return
  if (typeof indexOrId === 'number') {
    // index into filteredExpenses -> map to real array by id
    const item = filteredExpenses.value[indexOrId]
    if (!item) return
    const idx = currentUser.value.expenses.findIndex((e: any) => e.id === item.id)
    if (idx >= 0) currentUser.value.expenses.splice(idx, 1)
  } else {
    const idx = currentUser.value.expenses.findIndex((e: any) => e.id === indexOrId)
    if (idx >= 0) currentUser.value.expenses.splice(idx, 1)
  }

  // Persist via store if available
  if (typeof updateUser === 'function') {
    updateUser(currentUser.value)
  }
}
</script>

<template>
  <v-card class="pa-4">
    <v-card-title>Expenses for {{ currentUser?.username }}</v-card-title>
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
      <v-text-field v-model="newDescription" placeholder="Description" />
      <v-text-field v-model="newDate" type="date" label="Date" dense style="min-width: 160px" />
      <v-btn type="submit" color="green">Add Expense</v-btn>
    </v-form>
    <div v-if="addError" style="color: #b71c1c; margin-bottom: 0.5rem">{{ addError }}</div>

    <!-- Edit dialog -->
    <v-dialog v-model="editDialog" max-width="500">
      <v-card>
        <v-card-title>Edit Expense</v-card-title>
        <v-card-text>
          <div v-if="editingItem">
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
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="cancelEdit">Cancel</v-btn>
          <v-btn color="primary" @click="saveEdit">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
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
              color="primary"
              @click="openEdit(idx)"
              aria-label="Edit expense"
              title="Edit expense"
            >
              <v-icon>mdi-pen</v-icon>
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
  </v-card>
</template>

<style scoped>
.income-amount {
  color: #29a431; /* green */
  font-weight: 600;
}
.expense-amount {
  color: #b71c1c; /* red */
  font-weight: 600;
}
.total-zero {
  color: #000;
  font-weight: 700;
}
</style>
