import { ref, watch } from 'vue'
import { useAuth } from './useAuth'

// Backend base URL. Prefer Vite env `VITE_BACKEND_URL`, fallback to local dev.
const API_BASE: string =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_BACKEND_URL ||
  'http://localhost:5000/api'

// UI-facing expense shape
export type Expense = {
  id: string | number
  category: string
  amount: number
  description?: string | null
  date: string // YYYY-MM-DD
}

// Remote row shape from backend
type RemoteExpense = {
  id: number
  user_id: number
  expense_type: string
  amount: string | number
  description: string | null
  month: number
  day: number
  year: number
}

const loading = ref(false)
const error = ref<string | null>(null)
const expenses = ref<Expense[]>([])

// Fetch expenses for current user
async function fetchExpenses(userId: string | number) {
  loading.value = true
  error.value = null
  try {
    const headers: HeadersInit = { ...(authHeaders() as Record<string, string>) }
    const res = await fetch(`${API_BASE}/expenses?userId=${encodeURIComponent(String(userId))}`, {
      headers,
    })
    if (!res.ok) throw new Error(`Failed to load expenses (${res.status})`)
    const rows = (await res.json()) as RemoteExpense[]
    expenses.value = rows.map((r) => ({
      id: r.id,
      category: r.expense_type,
      amount: Number(r.amount),
      description: r.description,
      date: `${String(r.year).padStart(4, '0')}-${String(r.month).padStart(2, '0')}-${String(r.day).padStart(2, '0')}`,
    }))
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error loading expenses'
    error.value = message
  } finally {
    loading.value = false
  }
}

const { authHeaders, currentUser } = useAuth()

async function addExpense(payload: {
  userId: string | number
  category: string
  amount: number
  description?: string
  date?: string
}) {
  error.value = null
  try {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(authHeaders() as Record<string, string>),
    }
    // Convert to backend expected fields
    const ymd = (payload.date || new Date().toISOString().slice(0, 10)).split('-')
    const y = Number(ymd[0]),
      m = Number(ymd[1]),
      d = Number(ymd[2])
    const res = await fetch(`${API_BASE}/expenses`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        userId: payload.userId,
        expense_type: payload.category,
        amount: payload.amount,
        description: payload.description?.toString().trim() || undefined,
        month: m,
        day: d,
        year: y,
      }),
    })
    if (!res.ok) throw new Error(`Failed to add expense (${res.status})`)
    const r = (await res.json()) as RemoteExpense
    const created: Expense = {
      id: r.id,
      category: r.expense_type,
      amount: Number(r.amount),
      description: r.description,
      date: `${String(r.year).padStart(4, '0')}-${String(r.month).padStart(2, '0')}-${String(r.day).padStart(2, '0')}`,
    }
    expenses.value.unshift(created)
    expenses.value.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    return created
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error adding expense'
    error.value = message
    return null
  }
}

async function updateExpense(
  id: string | number,
  payload: {
    category: string
    amount: number
    description?: string
    date: string
  },
) {
  error.value = null
  try {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(authHeaders() as Record<string, string>),
    }
    const ymd = payload.date.split('-')
    const y = Number(ymd[0]),
      m = Number(ymd[1]),
      d = Number(ymd[2])
    const res = await fetch(`${API_BASE}/expenses/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        expense_type: payload.category,
        amount: payload.amount,
        description: payload.description || null,
        month: m,
        day: d,
        year: y,
      }),
    })
    if (!res.ok) throw new Error(`Failed to update expense (${res.status})`)
    const r = (await res.json()) as RemoteExpense
    const updated: Expense = {
      id: r.id,
      category: r.expense_type,
      amount: Number(r.amount),
      description: r.description,
      date: `${String(r.year).padStart(4, '0')}-${String(r.month).padStart(2, '0')}-${String(r.day).padStart(2, '0')}`,
    }
    // Update in local array
    const idx = expenses.value.findIndex((e) => String(e.id) === String(id))
    if (idx >= 0) expenses.value[idx] = updated
    return updated
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error updating expense'
    error.value = message
    return null
  }
}

async function deleteExpense(id: string | number) {
  error.value = null
  try {
    const headers: HeadersInit = { ...(authHeaders() as Record<string, string>) }
    const res = await fetch(`${API_BASE}/expenses/${id}`, { method: 'DELETE', headers })
    if (res.status === 404) return false
    if (!res.ok) throw new Error(`Failed to delete expense (${res.status})`)
    expenses.value = expenses.value.filter((e) => String(e.id) !== String(id))
    return true
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error deleting expense'
    error.value = message
    return false
  }
}

// (Optional) summary by category
async function fetchSummary(userId: string | number, opts: { year?: number; month?: number } = {}) {
  const params = new URLSearchParams({ userId: String(userId) })
  if (opts.year) params.append('year', String(opts.year))
  if (opts.month) params.append('month', String(opts.month))
  try {
    const headers: HeadersInit = { ...(authHeaders() as Record<string, string>) }
    const res = await fetch(`${API_BASE}/expenses/summary?${params.toString()}`, { headers })
    if (!res.ok) throw new Error('Failed to load summary')
    const rows = (await res.json()) as Array<{ expense_type: string; total: string }>
    return rows.map((r) => ({ category: r.expense_type, total: r.total }))
  } catch {
    return []
  }
}

// Auto-fetch when a user logs in, assuming user IDs are stable
// use currentUser from auth store
watch(
  () => currentUser.value?.id,
  (id) => {
    if (id) fetchExpenses(id)
  },
  { immediate: true },
)

export function useExpenses() {
  return {
    expenses,
    loading,
    error,
    fetchExpenses,
    addExpense,
    updateExpense,
    deleteExpense,
    fetchSummary,
  }
}
