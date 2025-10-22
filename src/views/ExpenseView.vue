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
    case 'Daily':
      filterFrom.value = formatYMD(today)
      filterTo.value = formatYMD(today)
      break
    case 'Weekly': {
      const from = new Date(today)
      from.setDate(today.getDate() - 6)
      filterFrom.value = formatYMD(from)
      filterTo.value = formatYMD(today)
      break
    }
    case 'Monthly': {
      const from = new Date(today.getFullYear(), today.getMonth(), 1)
      const to = new Date(today.getFullYear(), today.getMonth() + 1, 0)
      filterFrom.value = formatYMD(from)
      filterTo.value = formatYMD(to)
      break
    }
    case 'Yearly': {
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
const filters=[
  { title: 'Daily' },
  { title: 'Weekly' },
  { title: 'Monthly' },
  { title: 'Yearly' },
  { title: 'All' }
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
  const filter = (currentFilter.value || 'All')
  const today = new Date()

  const matched = all.filter((e) => {
    if (!e || !e.date) return filter === 'All'
    const dt = parseYMD(e.date)
    if (!dt) return filter === 'All'

    switch (filter) {
      case 'Daily':
        return dt.getFullYear() === today.getFullYear() && dt.getMonth() === today.getMonth() && dt.getDate() === today.getDate()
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
  }, 0)
)

function addExpense() {
  if (!currentUser.value) return
  const category = (newCategory.value || '').trim()
  const cost = Number(newCost.value)
  const description = (newDescription.value || '').trim()
  const date = newDate.value || new Date().toISOString().slice(0, 10)
  if (!category || isNaN(cost)) return

  if (!Array.isArray(currentUser.value.expenses)) {
    currentUser.value.expenses = []
  }
  currentUser.value.expenses.push({ category, cost, description, date })

  // Persist via store if available
  if (typeof updateUser === 'function') {
    // assumes updateUser(id, partialOrFullUser) signature
    updateUser(currentUser.value)
  }

  newCategory.value = ''
  newCost.value = null
  newDescription.value = ''
  newDate.value = ''
}

function deleteExpense(index: number) {
  if (!currentUser.value || !Array.isArray(currentUser.value.expenses)) return
  currentUser.value.expenses.splice(index, 1)

  // Persist via store if available
  if (typeof updateUser === 'function') {
    updateUser(currentUser.value)
  }
}
</script>

<template>
  <v-card class="pa-4">
    <v-card-title>Expenses for {{ currentUser?.username }}</v-card-title>

    <div class="expense-form" style="display:flex;gap:.5rem;align-items:center;margin:.5rem 0;flex-wrap:wrap;">
      <v-select
        v-model="newCategory"
        :items="categories"
        item-title="title"
        item-value="title"
        label="Category"
        dense
        style="min-width:160px"
      ></v-select>
      <input v-model.number="newCost" type="number" placeholder="Amount" />
      <v-text-field v-model="newDescription" placeholder="Description" />
      <v-text-field v-model="newDate" type="date" label="Date" dense style="min-width:160px" />
      <v-btn @click="addExpense" color="green">Add Expense</v-btn>
    </div>

    <v-row style="align-items:center; gap:8px; margin-bottom:8px;">
      <v-select
        v-model="currentFilter"
        :items="filters"
        item-title="title"
        item-value="title"
        label="Filter"
        dense
        style="min-width:160px; max-width:200px"
      ></v-select>
      <v-text-field v-model="filterFrom" type="date" label="From" dense style="min-width:160px" />
      <v-text-field v-model="filterTo" type="date" label="To" dense style="min-width:160px" />
    </v-row>

    <table class="expenses-table" style="width:100%;border-collapse:collapse;">
      <thead>
        <tr>
          <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Category</th>
          <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Amount</th>
          <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Description</th>
          <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Date</th>
          <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Options</th>
        </tr>
      </thead>
      <tbody>
  <tr v-for="(item, idx) in filteredExpenses" :key="idx">
            <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">{{ item.category }}</td>
          <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">
            <span :class="item.category === 'Income' ? 'income-amount' : 'expense-amount'">
              {{ item.category === 'Income' ? '▲ +' : '▼ -' }}{{ moneyFmt.format(Number(item.cost) || 0) }}
            </span>
          </td>
          <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">{{ item.description }}</td>
          <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">{{ item.date }}</td>
          <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">
            <v-btn color="red" @click="deleteExpense(idx)" aria-label="Delete expense" title="Delete expense">
              <v-icon>mdi-trash-can</v-icon>
            </v-btn>
          </td>
        </tr>

        <tr>
          <td style="padding:.5rem"><strong>Total</strong></td>
            <td style="padding:.5rem"><strong><span :class="totalCost > 0 ? 'income-amount' : (totalCost < 0 ? 'expense-amount' : 'total-zero')">{{ (totalCost >= 0 ? '' : '-') + moneyFmt.format(Math.abs(totalCost)) }}</span></strong></td>
          <td></td>
          <td></td>
        </tr>
      </tbody>
    </table>
  </v-card>
</template>

<style scoped>
.income-amount { color: #29a431; /* green */ font-weight:600 }
.expense-amount { color: #b71c1c; /* red */ font-weight:600 }
.total-zero { color: #000; font-weight:700 }
</style>