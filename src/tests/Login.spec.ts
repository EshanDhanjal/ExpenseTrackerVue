import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import Login from '@/components/Login.vue'

// Mock the useUsers store used by the component
const mockFindByUsername = vi.fn()

vi.mock('@/stores/useUsers', () => ({
  useUsers: () => ({
    findByUsername: mockFindByUsername,
  }),
}))

describe('Login.vue', () => {
  beforeEach(() => {
    mockFindByUsername.mockReset()
  })

  const factory = () => mount(Login)

  it('renders fields and submit button', () => {
    const wrapper = factory()
    expect(wrapper.get('#username').exists()).toBe(true)
    expect(wrapper.get('#password').exists()).toBe(true)
    expect(wrapper.get('button[type="submit"]').text()).toContain('Log in')
  })

  it('shows validation errors when fields are empty', async () => {
    const wrapper = factory()
    await wrapper.get('form').trigger('submit.prevent')
    expect(wrapper.text()).toContain('Username is required.')
    expect(wrapper.text()).toContain('Password is required.')
  })

  it('enforces password policy for new users', async () => {
    mockFindByUsername.mockReturnValue(undefined)

    const wrapper = factory()

    await wrapper.get('#username').setValue('newuser')
    await wrapper.get('#password').setValue('abc')

    await wrapper.get('form').trigger('submit.prevent')

    const t = wrapper.text()
    expect(t).toContain('Password must include')
    expect(t).toContain('8+ characters')
    expect(t).toContain('a capital letter')
    expect(t).toContain('a special character')
  })

  it('emits login for new user with valid password', async () => {
    mockFindByUsername.mockReturnValue(undefined)

    const wrapper = factory()

    await wrapper.get('#username').setValue('newuser')
    await wrapper.get('#password').setValue('Strong!Pass')
    await wrapper.get('form').trigger('submit.prevent')

    const events = wrapper.emitted('login')
    expect(events).toBeTruthy()
    expect(events![0][0]).toEqual({
      username: 'newuser',
      password: 'Strong!Pass',
    })
  })

  it('rejects incorrect password for existing user', async () => {
    mockFindByUsername.mockReturnValue({
      username: 'jenn',
      password: 'Correct1!',
    })

    const wrapper = factory()

    await wrapper.get('#username').setValue('jenn')
    await wrapper.get('#password').setValue('Wrong!')
    await wrapper.get('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain('Incorrect password for existing username.')
  })

  it('accepts correct password for existing user', async () => {
    mockFindByUsername.mockReturnValue({
      username: 'jenn',
      password: 'Correct1!',
    })

    const wrapper = factory()

    await wrapper.get('#username').setValue('jenn')
    await wrapper.get('#password').setValue('Correct1!')
    await wrapper.get('form').trigger('submit.prevent')

    expect(wrapper.emitted('login')).toBeTruthy()
  })

  it('toggles password visibility', async () => {
    const wrapper = factory()
    const input = wrapper.get('#password')
    const toggle = wrapper.get('.toggle')

    expect((input.element as HTMLInputElement).type).toBe('password')

    await toggle.trigger('click')
    expect((input.element as HTMLInputElement).type).toBe('text')

    await toggle.trigger('click')
    expect((input.element as HTMLInputElement).type).toBe('password')
  })

  it('shows submit error if parent throws', async () => {
    mockFindByUsername.mockReturnValue(undefined)

    const wrapper = mount(Login, {
      attrs: {
        onLogin: () => {
          throw new Error('Boom')
        },
      },
    })

    await wrapper.get('#username').setValue('newuser')
    await wrapper.get('#password').setValue('Strong!Pass')
    await wrapper.get('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain('Failed to submit login.')
  })
})
