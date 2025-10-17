<script setup lang="ts">
import { useUsers } from '../stores/useUsers'
import { computed, ref } from 'vue'

const { users, currentUser, updateUser } = useUsers()

const newCategory = ref('')
const newCost = ref<number | null>(null)
const newDescription = ref('')
const categories = [
  { title: 'Food' },
  { title: 'Transportation' },
  { title: 'Utilities' },
  { title: 'Entertainment' },
  { title: 'Healthcare' },
  { title: 'Other' },
]
const expenses = computed(() => currentUser.value?.expenses ?? [])

const totalCost = computed(() =>
  expenses.value.reduce((sum, e) => sum + (Number(e.cost) || 0), 0)
)

function addExpense() {
  if (!currentUser.value) return
  const category = (newCategory.value || '').trim()
  const cost = Number(newCost.value)
  const description = (newDescription.value || '').trim()
  if (!category || isNaN(cost)) return

  if (!Array.isArray(currentUser.value.expenses)) {
    currentUser.value.expenses = []
  }
  currentUser.value.expenses.push({ category, cost, description })

  // Persist via store if available
  if (typeof updateUser === 'function') {
    // assumes updateUser(id, partialOrFullUser) signature
    updateUser(currentUser.value)
  }

  newCategory.value = ''
  newCost.value = null
  newDescription.value = ''
}
</script>

<template>
  <v-card class="pa-4">
    <v-card-title>Expenses for {{ currentUser?.username }}</v-card-title>

    <div class="expense-form" style="display:flex;gap:.5rem;align-items:center;margin:.5rem 0;">
      <v-select
        v-model="newCategory"
        :items="categories"
        item-title="title"
        item-value="title"
        label="Category"
        dense
        style="min-width:160px"
      ></v-select>
      <input v-model.number="newCost" type="number" placeholder="Cost" />
      <v-text-field v-model="newDescription" placeholder="Description" />
      <v-btn @click="addExpense"color="green">Add Expense</v-btn>
    </div>

    <table class="expenses-table" style="width:100%;border-collapse:collapse;">
      <thead>
        <tr>
          <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Category</th>
          <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Cost</th>
          <th style="text-align:left;padding:.5rem;border-bottom:1px solid #ddd">Description</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(item, idx) in expenses" :key="idx">
          <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">{{ item.category }}</td>
          <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">{{ item.cost }}</td>
          <td style="padding:.5rem;border-bottom:1px solid #f0f0f0">{{ item.description }}</td>
        </tr>

        <tr>
          <td style="padding:.5rem"><strong>Total</strong></td>
          <td style="padding:.5rem"><strong>{{ totalCost }}</strong></td>
        </tr>
      </tbody>
    </table>
  </v-card>
</template>