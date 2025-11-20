<script setup lang="ts">
import { useUsers } from '@/stores/useUsers'
import { computed } from 'vue'

const { users } = useUsers()

const moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const allExpenses = computed(() => {
  const expenses: Array<{
    userId: string
    username: string
    category: string
    cost: number
    description?: string
    date?: string
  }> = []
  
  for (const u of users.value) {
    const exps = (u.expenses ?? []) as any[]
    for (const e of exps) {
      expenses.push({
        userId: u.id,
        username: u.username,
        category: e.category,
        cost: Number(e.cost) || 0,
        description: e.description,
        date: e.date,
      })
    }
  }
  
  expenses.sort((a, b) => {
    const da = a.date ? new Date(a.date).getTime() : 0
    const db = b.date ? new Date(b.date).getTime() : 0
    return db - da
  })
  
  return expenses
})

const totalUsers = computed(() => users.value.length)

const totalIncome = computed(() =>
  allExpenses.value
    .filter((e) => e.category === 'Income')
    .reduce((sum, e) => sum + e.cost, 0)
)

const totalExpenses = computed(() =>
  allExpenses.value
    .filter((e) => e.category !== 'Income')
    .reduce((sum, e) => sum + e.cost, 0)
)

const finalBalance = computed(() => totalIncome.value - totalExpenses.value)

const expensesByCategory = computed(() => {
  const categoryMap: Record<string, number> = {}
  allExpenses.value
    .filter((e) => e.category !== 'Income')
    .forEach((e) => {
      const cat = e.category || 'Other'
      categoryMap[cat] = (categoryMap[cat] || 0) + e.cost
    })
  
  const total = totalExpenses.value || 1
  return Object.entries(categoryMap).map(([cat, amount]) => ({
    category: cat,
    amount,
    percentage: ((amount / total) * 100).toFixed(1),
  }))
})
</script>

<template>
  <div class="combined-report-page">
    <div class="report-content">
      <h2 class="report-title">Combined Report</h2>
      <div class="divider"></div>

      <div class="summary-section">
        <div class="financial-summary">
          <div class="summary-row">
            <span>Total Users:</span>
            <span class="amount">{{ totalUsers }}</span>
          </div>
          <div class="summary-row">
            <span>Total Income:</span>
            <span class="amount">{{ moneyFmt.format(totalIncome) }}</span>
          </div>
          <div class="summary-row">
            <span>Total Expenses:</span>
            <span class="amount">{{ moneyFmt.format(totalExpenses) }}</span>
          </div>
          <div class="summary-row">
            <span>Final Balance:</span>
            <span class="amount" :class="finalBalance >= 0 ? 'positive' : 'negative'">
              {{ moneyFmt.format(finalBalance) }}
            </span>
          </div>
        </div>

        <div class="category-breakdown">
          <h3>Expenses By Category</h3>
          <div class="divider-small"></div>
          <div v-if="expensesByCategory.length === 0" class="no-data">
            No expenses recorded
          </div>
          <div v-else class="category-list">
            <div v-for="item in expensesByCategory" :key="item.category" class="category-item">
              <span class="percentage">{{ item.percentage }}%</span>
              <span class="category-name">{{ item.category }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="details-section">
        <h3>Details</h3>
        <table class="details-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Type</th>
              <th>User</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(exp, idx) in allExpenses" :key="idx">
              <td>{{ exp.date || 'N/A' }}</td>
              <td>{{ exp.category }}</td>
              <td>
                <span :class="exp.category === 'Income' ? 'income-amount' : 'expense-amount'">
                  {{ moneyFmt.format(exp.cost) }}
                </span>
              </td>
              <td>{{ exp.category === 'Income' ? 'Income' : 'Expense' }}</td>
              <td>{{ exp.username }}</td>
              <td></td>
            </tr>
            <tr v-if="allExpenses.length === 0">
              <td colspan="6" style="text-align: center; padding: 20px; color: #666;">
                No transactions recorded
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.combined-report-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.report-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.report-title {
  font-size: 22px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 10px;
  border-left: 4px solid #3498db;
  padding-left: 15px;
}

.divider {
  height: 1px;
  background: #ddd;
  margin: 20px 0;
}

.summary-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40px;
  margin-bottom: 30px;
}

.financial-summary {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  color: #333;
}

.summary-row .amount {
  font-weight: 600;
}

.summary-row .amount.positive {
  color: #29a431;
}

.summary-row .amount.negative {
  color: #b71c1c;
}

.category-breakdown h3 {
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 10px;
  border-bottom: 2px solid #3498db;
  padding-bottom: 8px;
}

.divider-small {
  height: 1px;
  background: #ddd;
  margin-bottom: 12px;
}

.category-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.category-item {
  display: flex;
  gap: 12px;
  font-size: 14px;
  color: #333;
}

.percentage {
  font-weight: 600;
  min-width: 50px;
}

.category-name {
  color: #666;
}

.no-data {
  color: #666;
  font-size: 14px;
  font-style: italic;
}

.details-section {
  margin-top: 30px;
}

.details-section h3 {
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 15px;
  border-left: 4px solid #3498db;
  padding-left: 15px;
}

.details-table {
  width: 100%;
  border-collapse: collapse;
}

.details-table th {
  text-align: left;
  padding: 12px;
  border-bottom: 2px solid #3498db;
  font-weight: 600;
  color: #2c3e50;
  background: #ecf0f1;
}

.details-table td {
  padding: 12px;
  border-bottom: 1px solid #eee;
  color: #666;
  font-size: 14px;
}

.details-table tbody tr:hover {
  background: #f9f9f9;
}

.income-amount {
  color: #29a431;
  font-weight: 600;
}

.expense-amount {
  color: #b71c1c;
  font-weight: 600;
}

@media (max-width: 768px) {
  .summary-section {
    grid-template-columns: 1fr;
    gap: 20px;
  }
}
</style>

