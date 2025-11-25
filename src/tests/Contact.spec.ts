// src/tests/Contact.spec.ts
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, nextTick } from 'vue'
import Contact from '@/views/Contact.vue'
import emailjs from '@emailjs/browser'

//  Mock useUsers store  //
const mockCurrentUser = ref<any | null>(null)

vi.mock('@/stores/useUsers', () => ({
  useUsers: () => ({
    currentUser: mockCurrentUser,
  }),
}))

//  Mock emailjs  //
vi.mock('@emailjs/browser', () => ({
  default: {
    // Return a real Promise so `.then(...)` in the component works
    send: vi.fn(() => Promise.resolve({ status: 200, text: 'OK' })),
  },
}))

//  Mock alert  //
Object.defineProperty(window, 'alert', {
  value: vi.fn(),
  writable: true,
})

const factory = () =>
  mount(Contact, {
    global: {
      
    },
  })

describe('Contact.vue', () => {
  beforeEach(() => {
    mockCurrentUser.value = null
    vi.clearAllMocks()
  })

  it('renders the contact form fields and submit button', () => {
    const wrapper = factory()

    // 3 inputs + textarea
    const inputs = wrapper.findAll('input')
    const textarea = wrapper.get('textarea')
    const button = wrapper.get('button[type="submit"]')

    expect(inputs).toHaveLength(3)
    expect(textarea.exists()).toBe(true)
    expect(button.text()).toContain('Submit')
  })

  it('auto-populates name and email from currentUser on mount', async () => {
    mockCurrentUser.value = {
      id: '1',
      username: 'Dom',
      fullName: 'Dominic Lima',
      email: 'dom@example.com',
    }

    const wrapper = factory()
    await nextTick()

    const inputs = wrapper.findAll('input')
    const nameInput = inputs[0]
    const emailInput = inputs[1]

    expect((nameInput.element as HTMLInputElement).value).toBe('Dominic Lima')
    expect((emailInput.element as HTMLInputElement).value).toBe('dom@example.com')
  })

  it('submits the form, calls emailjs.send, shows alert, and clears fields', async () => {
    const wrapper = factory()
    const inputs = wrapper.findAll('input')
    const nameInput = inputs[0]
    const emailInput = inputs[1]
    const phoneInput = inputs[2]
    const messageInput = wrapper.get('textarea')

    // Fill in the form via DOM (v-model)
    await nameInput.setValue('Test User')
    await emailInput.setValue('test@example.com')
    await phoneInput.setValue('555-1234')
    await messageInput.setValue('Hello there!')

    // Submit the form
    await wrapper.get('form').trigger('submit.prevent')
    await nextTick()

    const sendMock = (emailjs as any).send as ReturnType<typeof vi.fn>

    // emailjs.send called with correct args
    expect(sendMock).toHaveBeenCalledTimes(1)
    expect(sendMock).toHaveBeenCalledWith(
      'service_r1uueu9',
      'template_kavfdum',
      {
        name: 'test@example.com',
        message: 'Hello there!',
      },
      'HEdHrx_AKxpMHxtFe',
    )

    // alert called once
    expect(window.alert).toHaveBeenCalledTimes(1)
    expect((window.alert as any).mock.calls[0][0]).toContain('Message sent!')

    // fields cleared (v-models reset)
    await nextTick()
    expect((nameInput.element as HTMLInputElement).value).toBe('')
    expect((emailInput.element as HTMLInputElement).value).toBe('')
    expect((phoneInput.element as HTMLInputElement).value).toBe('')
    expect((messageInput.element as HTMLTextAreaElement).value).toBe('')
  })
})
