import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Login from '@/components/Login.vue'

const factory = () =>
  mount(Login, {
    global: {
      // no special stubs needed; this component is standalone
    },
  })

describe('Login.vue', () => {
  it('renders email and password fields and both buttons', () => {
    const wrapper = factory()

    // email (username) input
    expect(wrapper.get('#email').exists()).toBe(true)

    // password input
    expect(wrapper.get('#password').exists()).toBe(true)

    // Log In button
    const loginBtn = wrapper.get('button.login-btn')
    expect(loginBtn.text()).toContain('Log In')

    // Create Account button
    const registerBtn = wrapper.get('button.register-btn')
    expect(registerBtn.text()).toContain('Create Account')
  })

  it('shows validation errors when fields are empty on submit', async () => {
    const wrapper = factory()

    await wrapper.get('form').trigger('submit.prevent')

    const text = wrapper.text()
    expect(text).toContain('Username is required.')
    expect(text).toContain('Password is required.')
  })

  it('emits "login" with trimmed username and password when form is valid', async () => {
    const wrapper = factory()

    await wrapper.get('#email').setValue('   user@example.com   ')
    await wrapper.get('#password').setValue('MySecret123')
    await wrapper.get('form').trigger('submit.prevent')

    const events = wrapper.emitted('login')
    expect(events).toBeTruthy()
    expect(events!.length).toBe(1)

    const payload = events![0][0]
    expect(payload).toEqual({
      username: 'user@example.com',
      password: 'MySecret123',
    })
  })

  it('emits "open-register" with current username and password when Create Account is clicked', async () => {
    const wrapper = factory()

    await wrapper.get('#email').setValue('newuser@example.com')
    await wrapper.get('#password').setValue('Pass123!')
    await wrapper.get('button.register-btn').trigger('click')

    const events = wrapper.emitted('open-register')
    expect(events).toBeTruthy()
    expect(events!.length).toBe(1)

    const payload = events![0][0]
    expect(payload).toEqual({
      username: 'newuser@example.com',
      password: 'Pass123!',
    })
  })
})
