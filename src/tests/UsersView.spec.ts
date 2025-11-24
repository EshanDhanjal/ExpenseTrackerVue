import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import UsersView from '@/views/UsersView.vue'

// --- Mock the useUsers store --- //
const users = ref<any[]>([])
const currentUser = ref<any | null>(null)
const mockUpdateUser = vi.fn()
const mockDeleteUser = vi.fn()

vi.mock('@/stores/useUsers', () => ({
  useUsers: () => ({
    users,
    currentUser,
    updateUser: mockUpdateUser,
    deleteUser: mockDeleteUser,
  }),
}))

// --- Stub Vuetify components --- //
const vuetifyStubs = {
  'v-dialog': { template: '<div><slot /></div>' },
  'v-card': { template: '<div><slot /></div>' },
  'v-card-title': { template: '<div><slot /></div>' },
  'v-card-text': { template: '<div><slot /></div>' },
  'v-card-actions': { template: '<div><slot /></div>' },
  'v-spacer': { template: '<span />' },
  'v-btn': { template: '<button><slot /></button>' },
  'v-select': { template: '<select><slot /></select>' },
}

// Mock alert so username/fullName validation works in tests
Object.defineProperty(window, 'alert', {
  value: vi.fn(),
  writable: true,
})

const factory = () =>
  mount(UsersView, {
    global: {
      stubs: vuetifyStubs,
    },
  })

describe('UsersView.vue', () => {
  beforeEach(() => {
    users.value = []
    currentUser.value = null
    mockUpdateUser.mockReset()
    mockDeleteUser.mockReset()
    ;(window.alert as any).mockReset?.()
  })

  it('shows logged in username and admin sees all users and the full-report button', () => {
    users.value = [
      { id: 'admin', username: 'admin', fullName: 'Admin' },
      { id: '1', username: 'jenn', fullName: 'Jenn' },
      { id: '2', username: 'alex', fullName: 'Alex' },
    ]
    currentUser.value = { id: 'admin', username: 'admin' }

    const wrapper = factory()
    const text = wrapper.text()

    // shows logged-in user
    expect(text).toContain('Logged in as:')
    expect(text).toContain('admin')

    // admin sees all users in table
    expect(text).toContain('jenn')
    expect(text).toContain('alex')

    // admin sees "Generate Full Report" button
    const buttons = wrapper.findAll('button')
    const hasFullReportBtn = buttons.some((b) =>
      b.text().toLowerCase().includes('generate full report'),
    )
    expect(hasFullReportBtn).toBe(true)
  })

  it('non-admin user only sees their own row and no full-report button', () => {
  users.value = [
    { id: 'admin', username: 'admin' },
    { id: '1', username: 'jenn' },
    { id: '2', username: 'alex' },
  ]
  currentUser.value = { id: '1', username: 'jenn' }

  const wrapper = factory()

  // Only inspect the main users table, not hidden dialogs
  const usersTableText = wrapper.get('.users-table').text()

  // should show jenn
  expect(usersTableText).toContain('jenn')

  // should NOT show other users in the main table
  expect(usersTableText).not.toContain('alex')
  expect(usersTableText).not.toContain('admin')

  // and still: no "Generate Full Report" button anywhere
  const buttons = wrapper.findAll('button')
  const hasFullReportBtn = buttons.some((b) =>
    b.text().toLowerCase().includes('generate full report'),
  )
  expect(hasFullReportBtn).toBe(false)
})


  it('clicking Edit shows the edit form and saveEdit calls updateUser', async () => {
    users.value = [{ id: '1', username: 'jenn', fullName: 'Jenn', email: 'j@example.com' }]
    currentUser.value = { id: '1', username: 'jenn' }

    const wrapper = factory()
    const vm = wrapper.vm as any

    // find the Edit button in the table and click it
    const editButton = wrapper.get('tbody button:nth-of-type(1)')
    await editButton.trigger('click')

    // editing state should be set and edit form visible
    expect(vm.editing).toBeTruthy()
    expect(wrapper.text()).toContain('Edit')

    // change the full name via the editing object directly
    vm.editing.fullName = 'New Name'
    await vm.saveEdit()

    expect(mockUpdateUser).toHaveBeenCalledTimes(1)
    const payload = mockUpdateUser.mock.calls[0][0]
    expect(payload.fullName).toBe('New Name')

    // editing cleared after save
    expect(vm.editing).toBeNull()
  })

  it('saveEdit prevents empty username and shows alert', async () => {
    users.value = [{ id: '1', username: 'jenn', fullName: 'Jenn' }]
    currentUser.value = { id: '1', username: 'jenn' }

    const wrapper = factory()
    const vm = wrapper.vm as any

    // manually set editing to invalid username
    vm.editing = { id: '1', username: '   ', fullName: 'Jenn' }

    await vm.saveEdit()

    // should not call updateUser and should alert
    expect(mockUpdateUser).not.toHaveBeenCalled()
    expect((window.alert as any)).toHaveBeenCalled()
  })

  it('saveEdit prevents overly long full name and shows alert', async () => {
    users.value = [{ id: '1', username: 'jenn', fullName: 'Jenn' }]
    currentUser.value = { id: '1', username: 'jenn' }

    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.editing = {
      id: '1',
      username: 'jenn',
      fullName: 'This full name is definitely more than 25 chars',
      email: 'j@example.com',
    }

    await vm.saveEdit()

    expect(mockUpdateUser).not.toHaveBeenCalled()
    expect((window.alert as any)).toHaveBeenCalled()
  })

  it('onDelete calls deleteUser with the given id', async () => {
    users.value = [{ id: '1', username: 'jenn' }]
    currentUser.value = { id: '1', username: 'jenn' }

    mockDeleteUser.mockReturnValue(true)

    const wrapper = factory()

    const deleteButton = wrapper.get('tbody button:nth-of-type(2)')
    await deleteButton.trigger('click')

    expect(mockDeleteUser).toHaveBeenCalledTimes(1)
    expect(mockDeleteUser).toHaveBeenCalledWith('1')
  })

  it('getReport sets reportUser and opens the report dialog when logged in', async () => {
    users.value = [
      {
        id: '1',
        username: 'jenn',
        fullName: 'Jenn',
        email: 'j@example.com',
        expenses: [
          { category: 'Income', cost: 100, description: 'Pay', date: '2025-01-01' },
          { category: 'Food', cost: 20, description: 'Lunch', date: '2025-01-02' },
        ],
      },
    ]
    currentUser.value = { id: 'admin', username: 'admin' }

    const wrapper = factory()
    const vm = wrapper.vm as any

    // call method directly
    await vm.getReport('1')

    expect(vm.reportUser).toBeTruthy()
    expect(vm.reportUser.username).toBe('jenn')
    expect(vm.reportDialog).toBe(true)

    // check computed total: 100 - 20 = 80
    expect(vm.reportTotalCost).toBe(80)
  })
})
