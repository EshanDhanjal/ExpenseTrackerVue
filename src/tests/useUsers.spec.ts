import { describe, it, expect, beforeEach } from 'vitest'
import { useUsers } from '@/stores/useUsers'

describe('useUsers store', () => {
  beforeEach(() => {
    // Reset in-memory store state and localStorage before each test
    const { users, currentUser } = useUsers()
    users.value = []
    currentUser.value = null
    localStorage.clear()
  })

  it('starts with a users array and a currentUser ref', () => {
    const { users, currentUser } = useUsers()

    expect(Array.isArray(users.value)).toBe(true)
    expect(currentUser.value).toBeNull()
  })

  it('findByUsername returns the correct user from the users list', () => {
    const { users, findByUsername } = useUsers()

    users.value.push(
      { id: '1', username: 'jenn', password: 'pw1' },
      { id: '2', username: 'alex', password: 'pw2' },
    )

    const found = findByUsername('jenn')
    expect(found).toBeDefined()
    expect(found!.id).toBe('1')
    expect(found!.username).toBe('jenn')

    const missing = findByUsername('nobody')
    expect(missing).toBeUndefined()
  })

  it('updateUser updates an existing user when the current user is allowed and persists to localStorage', () => {
    const { users, currentUser, updateUser, findByUsername } = useUsers()

    // Seed a single user and log in as that user
    const jenn = {
      id: '1',
      username: 'jenn',
      password: 'old',
      expenses: [],
    }
    users.value = [jenn]
    currentUser.value = { ...jenn }

    const updatedUser = {
      ...jenn,
      password: 'newpw',
      expenses: [
        { id: 'e1', category: 'Food', cost: 10, description: 'Test', date: '2025-01-01' },
      ],
    }

    const result = updateUser(updatedUser)
    expect(result).toBe(true)

    // store array updated
    const storedJenn = findByUsername('jenn')
    expect(storedJenn).toBeDefined()
    expect(storedJenn!.password).toBe('newpw')
    expect(storedJenn!.expenses).toHaveLength(1)

    // currentUser updated as well
    expect(currentUser.value!.password).toBe('newpw')

    // localStorage updated under vue-demo-users
    const inStorage = JSON.parse(localStorage.getItem('vue-demo-users') ?? '[]')
    expect(inStorage).toHaveLength(1)
    expect(inStorage[0].username).toBe('jenn')
    expect(inStorage[0].password).toBe('newpw')
  })

  it('updateUser returns false and does not modify users when user is not found or not allowed', () => {
    const { users, currentUser, updateUser } = useUsers()

    // Seed one user but log in as someone else
    users.value = [{ id: '1', username: 'jenn', password: 'pw', expenses: [] }]
    currentUser.value = { id: '2', username: 'alex', password: 'pw2', expenses: [] }

    const updatedUser = {
      id: '1',
      username: 'jenn',
      password: 'newpw',
      expenses: [],
    }

    const result = updateUser(updatedUser)

    // Not admin and trying to update another user -> should fail
    expect(result).toBe(false)
    expect(users.value[0].password).toBe('pw') // unchanged

    const stored = JSON.parse(localStorage.getItem('vue-demo-users') ?? '[]')
    expect(stored).toHaveLength(0) // saveUsers never called
  })
})

