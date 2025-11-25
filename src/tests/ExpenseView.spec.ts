// src/tests/ExpenseView.spec.ts
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import ExpenseView from '@/views/ExpenseView.vue'

//  Mocks for useAuth and useExpenses  //

const mockCurrentUser = ref<any | null>(null)
const mockToken = ref<string | null>(null)

const mockExpenses = ref<any[]>([])
const mockAddExpenseRemote = vi.fn()
const mockDeleteExpenseRemote = vi.fn()
const mockExpensesLoading = ref(false)
const mockExpensesError = ref<string | null>(null)

vi.mock('../stores/useAuth', () => ({
  useAuth: () => ({
    currentUser: mockCurrentUser,
    logout: vi.fn(),
    token: mockToken,
  }),
}))

vi.mock('../stores/useExpenses', () => ({
  useExpenses: () => ({
    expenses: mockExpenses,
    addExpense: mockAddExpenseRemote,
    deleteExpense: mockDeleteExpenseRemote,
    loading: mockExpensesLoading,
    error: mockExpensesError,
  }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}))

// Vuetify stubs with props to prevent warnings
const vuetifyStubs = {
  'v-card': { 
    props: ['class', 'style'], 
    template: '<div><slot /></div>' 
  },
  'v-card-title': { 
    props: ['class', 'style'], 
    template: '<div><slot /></div>' 
  },
  'v-form': { 
    props: ['class', 'style'], 
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /></form>' 
  },
  'v-select': { 
    props: ['modelValue', 'items', 'itemTitle', 'itemValue', 'label', 'dense', 'style'],
    template: '<select><slot /></select>' 
  },
  'v-text-field': { 
    props: ['modelValue', 'type', 'label', 'dense', 'style', 'placeholder'],
    template: '<input><slot /></input>' 
  },
  'v-row': { 
    props: ['class', 'style'], 
    template: '<div><slot /></div>' 
  },
  'v-btn': { 
    props: ['icon', 'color', 'type', 'ariaLabel', 'title', 'class', 'style'], 
    template: '<button><slot /></button>' 
  },
  'v-icon': { 
    props: ['class', 'style'], 
    template: '<span><slot /></span>' 
  },
}


// mock alert used in saveEdit() (even though edit is effectively disabled)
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
    mockCurrentUser.value = null
    mockToken.value = null
    mockExpenses.value = []
    mockExpensesLoading.value = false
    mockExpensesError.value = null
    mockAddExpenseRemote.mockReset()
    mockDeleteExpenseRemote.mockReset()
    ;(window.alert as any).mockReset?.()
  })

  it('shows the current user name in the title', () => {
    mockCurrentUser.value = { id: '1', username: 'dom' }

    const wrapper = factory()
    expect(wrapper.text()).toContain('Expenses for dom')
  })

  it('shows an error when trying to add expense with no logged-in user', async () => {
    mockCurrentUser.value = null
    const wrapper = factory()
    const vm = wrapper.vm as any

    await vm.addExpense()

    expect(vm.addError).toBe('No user is currently logged in.')
    expect(mockAddExpenseRemote).not.toHaveBeenCalled()
  })

  it('validates missing category when adding an expense', async () => {
    mockCurrentUser.value = { id: '1', username: 'jenn' }
    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.newCost = 20
    vm.newDate = '2025-01-02'

    await vm.addExpense()

    expect(vm.addError).toBe('Please choose a category.')
    expect(mockAddExpenseRemote).not.toHaveBeenCalled()
  })

  it('validates invalid cost when adding an expense', async () => {
    mockCurrentUser.value = { id: '1', username: 'jenn' }
    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.newCategory = 'Food'
    vm.newCost = -5
    vm.newDate = '2025-01-02'

    await vm.addExpense()

    expect(vm.addError).toBe('Please enter a valid positive amount.')
    expect(mockAddExpenseRemote).not.toHaveBeenCalled()
  })

  it('validates missing date when adding an expense', async () => {
    mockCurrentUser.value = { id: '1', username: 'jenn' }
    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.newCategory = 'Food'
    vm.newCost = 25
    vm.newDate = '' // missing

    await vm.addExpense()

    expect(vm.addError).toBe('Please select a date.')
    expect(mockAddExpenseRemote).not.toHaveBeenCalled()
  })

  it('adds a valid expense via remote store and clears the form', async () => {
    mockCurrentUser.value = { id: '1', username: 'dom' }
    mockAddExpenseRemote.mockResolvedValue({
      id: 'exp-1',
      category: 'Food',
      amount: 25,
      description: 'Lunch',
      date: '2025-01-02',
    })

    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.newCategory = 'Food'
    vm.newCost = 25
    vm.newDescription = 'Lunch'
    vm.newDate = '2025-01-02'

    await vm.addExpense()

    expect(mockAddExpenseRemote).toHaveBeenCalledTimes(1)
    expect(mockAddExpenseRemote).toHaveBeenCalledWith({
      userId: '1',
      category: 'Food',
      amount: 25,
      description: 'Lunch',
      date: '2025-01-02',
    })

    // form cleared
    expect(vm.newCategory).toBe('')
    expect(vm.newCost).toBeNull()
    expect(vm.newDescription).toBe('')
    expect(vm.newDate).toBe('')
    expect(vm.addError).toBeNull()
  })

  it('computes totalCost correctly from remote expenses', () => {
    mockCurrentUser.value = { id: '1', username: 'dom' }
    mockExpenses.value = [
      { id: '1', category: 'Income', amount: 100, description: 'Pay', date: '2025-01-01' },
      { id: '2', category: 'Food', amount: 30, description: 'Lunch', date: '2025-01-02' },
      { id: '3', category: 'Utilities', amount: 20, description: 'Bill', date: '2025-01-03' },
    ]

    const wrapper = factory()
    const vm = wrapper.vm as any

    // 100 - 30 - 20 = 50
    expect(vm.totalCost).toBe(50)
  })

  it('deletes an expense by filtered index and calls remote delete', async () => {
    // Arrange remote expenses
    mockExpenses.value = [
      {
        id: 'old',
        userId: '1',
        category: 'Food',
        amount: 10,
        description: 'Old',
        date: '2025-01-01',
      },
      {
        id: 'new',
        userId: '1',
        category: 'Food',
        amount: 20,
        description: 'New',
        date: '2025-01-02',
      },
    ]
    mockCurrentUser.value = { id: '1', username: 'dom' }
    mockDeleteExpenseRemote.mockResolvedValue(true)

    const wrapper = factory()
    const vm = wrapper.vm as any

    // Whatever is currently at filteredExpenses[0] is what should be deleted
    const firstId = vm.filteredExpenses[0].id

    await vm.deleteExpense(0)

    expect(mockDeleteExpenseRemote).toHaveBeenCalledTimes(1)
    expect(mockDeleteExpenseRemote).toHaveBeenCalledWith(firstId)
  })

  it('sets addError when remote delete fails and expensesError is set', async () => {
    mockExpenses.value = [
      {
        id: 'exp-1',
        userId: '1',
        category: 'Food',
        amount: 10,
        description: 'Old',
        date: '2025-01-01',
      },
    ]
    mockCurrentUser.value = { id: '1', username: 'dom' }
    mockExpensesError.value = 'Remote delete failed.'
    mockDeleteExpenseRemote.mockResolvedValue(false)

    const wrapper = factory()
    const vm = wrapper.vm as any

    await vm.deleteExpense(0)

    expect(mockDeleteExpenseRemote).toHaveBeenCalledTimes(1)
    expect(vm.addError).toBe('Remote delete failed.')
  })
})
