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
// Use remote expenses store; fall back to local embedded expenses if remote not yet loaded.
const {
  expenses: remoteExpenses,
  addExpense: addExpenseRemote,
  deleteExpense: deleteExpenseRemote,
  loading: expensesLoading,
  error: expensesError,
} = useExpenses()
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

const filteredExpenses = computed<UIExpense[]>(() => {
  const all = expenses.value.slice() as UIExpense[] // copy
  const filter = currentFilter.value || 'All'
  const today = new Date()

  const matched = all.filter((e: UIExpense) => {
    if (!e || !e.date) return filter === 'All'
    const dt = parseYMD(e.date)
    if (!dt) return filter === 'All'

    switch (filter) {
      case 'Today':
        return (
          dt.getFullYear() === today.getFullYear() &&
          dt.getMonth() === today.getMonth() &&
          dt.getDate() === today.getDate()
        )
      case 'This Week': {
        const diff = (today.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24)
        return diff >= 0 && diff < 7
      }
      case 'This Month':
        return dt.getFullYear() === today.getFullYear() && dt.getMonth() === today.getMonth()
      case 'This Year':
        return dt.getFullYear() === today.getFullYear()
      case 'All':
      default:
        return true
    }
  })

  // sort newest first by date (parsed). Items with missing/invalid date go to the end.
  matched.sort((a: UIExpense, b: UIExpense) => {
    const da = parseYMD(a.date)?.getTime() ?? 0
    const db = parseYMD(b.date)?.getTime() ?? 0
    return db - da
  })

  // apply explicit from/to range if provided
  const fromDt = parseYMD(filterFrom.value)
  const toDt = parseYMD(filterTo.value)
  if (fromDt || toDt) {
    return matched.filter((e: UIExpense) => {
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
  filteredExpenses.value.reduce((sum: number, e: UIExpense) => {
    const c = Number(e.cost) || 0
    if (e.category === 'Income') return sum + c
    return sum - c
  }, 0),
)
const addError = ref<string | null>(null)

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
    // Fallback: do nothing silently (remote is source of truth now)
  }

  newCategory.value = ''
  newCost.value = null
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
      // if remote delete failed, do nothing
    }
    return
  }
  // No local mode anymore
}

function onLogout() {
  if (token?.value) {
    logout()
    router.push({ name: 'login' })
  }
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
            <!-- Edit functionality disabled until backend supports updates -->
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
