// src/tests/UsersView.spec.ts
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import UsersView from '@/views/UsersView.vue'

// ---------- Shared mock state ----------

// Local users store (useUsers)
const mockLocalUsers = ref<any[]>([])
const mockLocalCurrentUser = ref<any | null>(null)
const mockUpdateUser = vi.fn()
const mockDeleteUser = vi.fn()

// Remote users store (useUsersRemote)
const mockUsersRemote = ref<any[]>([])
const mockLoadingUsers = ref(false)
const mockUsersError = ref<string | null>(null)
const mockFetchRemoteUsers = vi.fn()

// Auth store (useAuth)
const mockToken = ref<string | null>(null)
const mockAuthUser = ref<any | null>(null)
const mockLogout = vi.fn()

// Router
const mockPush = vi.fn()

// ---------- Mocks ----------

vi.mock('../stores/useUsers', () => ({
  useUsers: () => ({
    users: mockLocalUsers,
    currentUser: mockLocalCurrentUser,
    updateUser: mockUpdateUser,
    deleteUser: mockDeleteUser,
  }),
}))

vi.mock('../stores/useUsersRemote', () => ({
  useUsersRemote: () => ({
    usersRemote: mockUsersRemote,
    loadingUsers: mockLoadingUsers,
    usersError: mockUsersError,
    fetchRemoteUsers: mockFetchRemoteUsers,
  }),
}))

vi.mock('../stores/useAuth', () => ({
  useAuth: () => ({
    token: mockToken,
    currentUser: mockAuthUser,
    logout: mockLogout,
    // used by fetchUserExpenses / deleteRemoteUser, but we won't deeply test those paths here
    authHeaders: () => ({}),
  }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

// ---------- Vuetify stubs ----------

const vuetifyStubs = {
  'v-dialog': { template: '<div><slot /></div>' },
  'v-card': { template: '<div><slot /></div>' },
  'v-card-title': { template: '<div><slot /></div>' },
  'v-card-text': { template: '<div><slot /></div>' },
  'v-card-actions': { template: '<div><slot /></div>' },
  'v-spacer': { template: '<span />' },
  'v-btn': { template: '<button><slot /></button>' },
  'v-select': {
    template: `
      <select>
        <slot />
      </select>
    `,
  },
}

//  window.alert / window.confirm 

Object.defineProperty(window, 'alert', {
  value: vi.fn(),
  writable: true,
})

Object.defineProperty(window, 'confirm', {
  value: vi.fn(),
  writable: true,
})

//  Factory 

const factory = () =>
  mount(UsersView, {
    global: {
      stubs: vuetifyStubs,
    },
  })

//  Tests 

describe('UsersView.vue', () => {
  beforeEach(() => {
    mockLocalUsers.value = []
    mockLocalCurrentUser.value = null
    mockUsersRemote.value = []
    mockLoadingUsers.value = false
    mockUsersError.value = null
    mockToken.value = null
    mockAuthUser.value = null

    mockUpdateUser.mockReset()
    mockDeleteUser.mockReset()
    mockFetchRemoteUsers.mockReset()
    mockLogout.mockReset()
    mockPush.mockReset()
    ;(window.alert as any).mockReset?.()
    ;(window.confirm as any).mockReset?.()
  })

  it('shows logged in username and admin sees all users and the full-report button', () => {
    // Admin logged in via auth store (displayCurrentUser)
    mockAuthUser.value = { id: '1', username: 'admin', email: 'admin@example.com' }

    // Local demo users
    mockLocalUsers.value = [
      { id: '1', username: 'admin', email: 'admin@example.com' },
      { id: '2', username: 'alex', email: 'alex@example.com' },
      { id: '3', username: 'dom', email: 'dom@example.com' },
    ]

    const wrapper = factory()

    // Logged-in text
    expect(wrapper.text()).toContain('Logged in as: admin')

    // Admin should see all rows in the table body
    const rows = wrapper.findAll('tbody tr')
    // 3 users (admin, alex, jenn)
    expect(rows.length).toBe(3)
    const tableText = rows.map((r) => r.text()).join(' ')
    expect(tableText).toContain('admin@example.com')
    expect(tableText).toContain('alex@example.com')
    expect(tableText).toContain('dom@example.com')

    // Full-report button visible for admin
    expect(wrapper.text()).toContain('Generate Full Report')
  })

  it('non-admin user only sees their own row and no full-report button', () => {
    // Non-admin logged in
    mockAuthUser.value = { id: '3', username: 'dom', email: 'dom@example.com' }

    // Local demo users
    mockLocalUsers.value = [
      { id: '1', username: 'admin', email: 'admin@example.com' },
      { id: '2', username: 'alex', email: 'alex@example.com' },
      { id: '3', username: 'dom', email: 'dom@example.com' },
    ]

    const wrapper = factory()

    // Logged-in text
    expect(wrapper.text()).toContain('Logged in as: dom')

    // Focus only on table rows, not dialog contents
    const rows = wrapper.findAll('tbody tr')
    expect(rows.length).toBe(1)

    const rowText = rows[0].text()
    expect(rowText).toContain('dom@example.com')
    expect(rowText).not.toContain('admin@example.com')
    expect(rowText).not.toContain('alex@example.com')

    // Non-admin should NOT see the "Generate Full Report" button
    expect(wrapper.text()).not.toContain('Generate Full Report')
  })

  it('clicking Edit shows the edit modal and saveEdit calls updateUser', async () => {
    mockAuthUser.value = { id: '3', username: 'dom', email: 'dom@example.com' }
    mockLocalUsers.value = [
      { id: '3', username: 'dom', fullName: 'Dom Old', email: 'dom@example.com', expenses: [] },
    ]

    const wrapper = factory()
    const vm = wrapper.vm as any

    // Click "Edit" on the row
    const editButton = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Edit')) as any
    expect(editButton).toBeTruthy()
    await editButton.trigger('click')

    // Modal should be open
    expect(vm.editDialog).toBe(true)
    expect(vm.editing).toBeTruthy()
    expect(vm.editing.fullName).toBe('Dom Old')

    // Change full name and save
    vm.editing.fullName = 'Dom New'
    const saveButton = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Save Changes')) as any
    expect(saveButton).toBeTruthy()
    await saveButton.trigger('click')

    expect(mockUpdateUser).toHaveBeenCalledTimes(1)
    const arg = mockUpdateUser.mock.calls[0][0]
    expect(arg.id).toBe('3')
    expect(arg.fullName).toBe('Dom New')
    expect(vm.editDialog).toBe(false)
  })

  it('saveEdit prevents empty username and shows alert', () => {
    mockAuthUser.value = { id: '3', username: 'dom', email: 'dom@example.com' }
    mockLocalUsers.value = [
      { id: '3', username: 'dom', fullName: 'Dom', email: 'dom@example.com', expenses: [] },
    ]

    const wrapper = factory()
    const vm = wrapper.vm as any

    // Start editing
    vm.startEdit(mockLocalUsers.value[0])
    expect(vm.editDialog).toBe(true)
    expect(vm.editing).toBeTruthy()

    // Force username to empty
    vm.editing.username = ''

    vm.saveEdit()

    expect(window.alert).toHaveBeenCalledWith('Username cannot be empty.')
    expect(mockUpdateUser).not.toHaveBeenCalled()
    expect(vm.editDialog).toBe(true) // still open
  })

  it('saveEdit prevents overly long full name and shows alert', () => {
    mockAuthUser.value = { id: '3', username: 'dom', email: 'dom@example.com' }
    mockLocalUsers.value = [
      { id: '3', username: 'dom', fullName: 'Dom', email: 'dom@example.com', expenses: [] },
    ]

    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.startEdit(mockLocalUsers.value[0])
    vm.editing.fullName = 'a'.repeat(30)

    vm.saveEdit()

    expect(window.alert).toHaveBeenCalledWith('Full name cannot exceed 25 characters.')
    expect(mockUpdateUser).not.toHaveBeenCalled()
  })

  it('getReport sets reportUser and opens the report dialog for a local user with expenses', async () => {
    mockAuthUser.value = { id: '1', username: 'admin', email: 'admin@example.com' }
    mockLocalUsers.value = [
      {
        id: '3',
        username: 'dom',
        fullName: 'Dom',
        email: 'dom@example.com',
        expenses: [
          { category: 'Food', cost: 10, description: 'Lunch', date: '2025-01-01' },
          { category: 'Income', cost: 50, description: 'Pay', date: '2025-01-02' },
        ],
      },
    ]

    const wrapper = factory()
    const vm = wrapper.vm as any

    vm.getReport('3')

    expect(vm.reportDialog).toBe(true)
    expect(vm.reportUser).toBeTruthy()
    expect(vm.reportUser.id).toBe('3')
    // 2 expenses should feed into computed reportExpenses
    expect(vm.reportExpenses.length).toBe(2)
  })

  it('onLogout logs out and redirects when token is present', async () => {
    mockToken.value = 'token-123'
    mockAuthUser.value = { id: '1', username: 'admin', email: 'admin@example.com' }

    const wrapper = factory()

    const logoutButton = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Log out')) as any
    expect(logoutButton).toBeTruthy()

    await logoutButton.trigger('click')

    expect(mockLogout).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith({ name: 'login' })
  })

  it('onDelete calls deleteUser for local self-delete and logs out / redirects', async () => {
    // Local auth, no token => local delete path
    mockToken.value = null
    mockAuthUser.value = { id: '3', username: 'dom', email: 'dom@example.com' }
    mockLocalUsers.value = [
      { id: '1', username: 'admin', email: 'admin@example.com' },
      { id: '3', username: 'dom', email: 'dom@example.com' },
    ]
    mockDeleteUser.mockReturnValue(true)
    ;(window.confirm as any).mockReturnValue(true)

    const wrapper = factory()

    // Find the "Delete" button in Jenn's row
    const deleteButton = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Delete')) as any
    expect(deleteButton).toBeTruthy()

    await deleteButton.trigger('click')

    expect(mockDeleteUser).toHaveBeenCalledTimes(1)
    expect(mockDeleteUser).toHaveBeenCalledWith('3')
    expect(mockLogout).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith({ name: 'login' })
  })
})
