import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import ExpenseView from '@/views/ExpenseView.vue'

// --- Mock the useUsers store --- //
const currentUser = ref<any | null>(null)
const users = ref<any[]>([])
const mockUpdateUser = vi.fn()

vi.mock('@/stores/useUsers', () => ({
  useUsers: () => ({
    users,
    currentUser,
    updateUser: mockUpdateUser,
  }),
}))

// --- Stub Vuetify components so we don't need the full Vuetify plugin --- //
const vuetifyStubs = {
  'v-card': { template: '<div><slot /></div>' },
  'v-card-title': { template: '<div><slot /></div>' },
  'v-card-text': { template: '<div><slot /></div>' },
  'v-card-actions': { template: '<div><slot /></div>' },
  'v-form': { template: '<form><slot /></form>' },
  'v-select': { template: '<select><slot /></select>' },
  'v-text-field': { template: '<input />' },
  'v-btn': { template: '<button><slot /></button>' },
  'v-dialog': { template: '<div><slot /></div>' },
  'v-spacer': { template: '<span />' },
  'v-row': { template: '<div><slot /></div>' },
  'v-icon': { template: '<span><slot /></span>' },
}

// Mock alert so saveEdit can use it without JSDOM exploding
Object.defineProperty(window, 'alert', {
  value: vi.fn(),
  writable: true,
})

const factory = () =>
  mount(ExpenseView, {
    global: {
      stubs: vuetifyStubs,
    },
  })

describe('ExpenseView.vue', () => {
  beforeEach(() => {
    // reset store-like state before each test
    currentUser.value = {
      id: '1',
      username: 'jenn',
      expenses: [],
    }
    users.value = [currentUser.value]
    mockUpdateUser.mockReset()
    ;(window.alert as any).mockReset?.()
  })

  it('shows the current user name in the title', () => {
    const wrapper = factory()
    expect(wrapper.text()).toContain('Expenses for jenn')
  })

  it('shows an error when trying to add expense with no logged-in user', async () => {
    currentUser.value = null // simulate logged-out state

    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.newCategory = 'Food'
    vm.newCost = 12.5
    vm.newDescription = 'Lunch'
    vm.newDate = '2025-01-02'

    await vm.addExpense()

    expect(vm.addError).toBe('No user is currently logged in.')
    expect(mockUpdateUser).not.toHaveBeenCalled()
  })

  it('validates missing category when adding an expense', async () => {
    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.newCategory = '' // no category
    vm.newCost = 20
    vm.newDescription = 'Groceries'
    vm.newDate = '2025-01-02'

    await vm.addExpense()

    expect(vm.addError).toBe('Please choose a category.')
    expect(currentUser.value!.expenses).toHaveLength(0)
    expect(mockUpdateUser).not.toHaveBeenCalled()
  })

  it('validates invalid cost when adding an expense', async () => {
    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.newCategory = 'Food'
    vm.newCost = -5 // invalid
    vm.newDescription = 'Bad data'
    vm.newDate = '2025-01-02'

    await vm.addExpense()

    expect(vm.addError).toBe('Please enter a valid positive amount.')
    expect(currentUser.value!.expenses).toHaveLength(0)
    expect(mockUpdateUser).not.toHaveBeenCalled()
  })

  it('adds a valid expense, updates the user, clears the form, and updates total', async () => {
    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.newCategory = 'Food'
    vm.newCost = 25
    vm.newDescription = 'Groceries'
    vm.newDate = '2025-01-02'

    await vm.addExpense()

    // One expense added
    expect(currentUser.value!.expenses).toHaveLength(1)
    const exp = currentUser.value!.expenses[0]
    expect(exp.category).toBe('Food')
    expect(exp.cost).toBe(25)
    expect(exp.description).toBe('Groceries')
    expect(exp.date).toBe('2025-01-02')
    expect(exp.id).toBeTruthy()

    // updateUser was called once with the current user
    expect(mockUpdateUser).toHaveBeenCalledTimes(1)
    expect(mockUpdateUser).toHaveBeenCalledWith(currentUser.value)

    // Form cleared
    expect(vm.newCategory).toBe('')
    expect(vm.newCost).toBeNull()
    expect(vm.newDescription).toBe('')
    expect(vm.newDate).toBe('')

    // totalCost: Food is an expense -> subtract from 0
    expect(vm.totalCost).toBe(-25)
  })

  it('computes totalCost correctly for income and expenses', () => {
    currentUser.value!.expenses = [
      { id: 'e1', category: 'Income', cost: 100, description: 'Paycheck', date: '2025-01-01' },
      { id: 'e2', category: 'Food', cost: 30, description: 'Dinner', date: '2025-01-02' },
      { id: 'e3', category: 'Utilities', cost: 20, description: 'Electric', date: '2025-01-03' },
    ]

    const wrapper = factory()
    const vm = wrapper.vm as any

    // 100 - 30 - 20 = 50
    expect(vm.totalCost).toBe(50)
  })

  it('deletes an expense by filtered index and calls updateUser', async () => {
    // Note: filteredExpenses sorts newest first; idx 0 will be the newer date
    currentUser.value!.expenses = [
      { id: 'old', category: 'Food', cost: 10, description: 'Old', date: '2025-01-01' },
      { id: 'new', category: 'Income', cost: 50, description: 'New', date: '2025-01-02' },
    ]

    const wrapper = factory()
    const vm = wrapper.vm as any

    // filteredExpenses[0] should correspond to the 'new' item
    await vm.deleteExpense(0)

    const remainingIds = currentUser.value!.expenses.map((e: any) => e.id)
    expect(remainingIds).toEqual(['old'])
    expect(mockUpdateUser).toHaveBeenCalledTimes(1)
    expect(mockUpdateUser).toHaveBeenCalledWith(currentUser.value)
  })

  it('opens edit dialog for the correct expense and saves changes', async () => {
    currentUser.value!.expenses = [
      { id: 'a', category: 'Food', cost: 10, description: 'A', date: '2025-01-01' },
      { id: 'b', category: 'Income', cost: 100, description: 'B', date: '2025-01-02' },
    ]

    const wrapper = factory()
    const vm = wrapper.vm as any

    // Because of sorting, index 0 will be the newer date -> id 'b'
    await vm.openEdit(0)

    expect(vm.editDialog).toBe(true)
    expect(vm.editingItem).toEqual({
      category: 'Income',
      cost: 100,
      description: 'B',
      date: '2025-01-02',
    })

    // Modify the cost and save
    vm.editingItem.cost = 150
    await vm.saveEdit()

    // updateUser called
    expect(mockUpdateUser).toHaveBeenCalledTimes(1)

    const updated = currentUser.value!.expenses.find((e: any) => e.id === 'b')
    expect(updated.cost).toBe(150)

    // dialog closed and state reset
    expect(vm.editDialog).toBe(false)
    expect(vm.editingIndex).toBeNull()
    expect(vm.editingItem).toBeNull()
  })

  it('prevents saving an edit with non-positive cost and shows alert', async () => {
    currentUser.value!.expenses = [
      { id: 'a', category: 'Food', cost: 10, description: 'A', date: '2025-01-01' },
    ]

    const wrapper = factory()
    const vm = wrapper.vm as any

    await vm.openEdit(0)
    expect(vm.editDialog).toBe(true)

    vm.editingItem.cost = 0 // invalid
    await vm.saveEdit()

    // No updateUser call
    expect(mockUpdateUser).not.toHaveBeenCalled()

    // alert should have been called
    expect((window.alert as any)).toHaveBeenCalled()
  })
})
