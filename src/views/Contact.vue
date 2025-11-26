<script setup lang="ts">
import { onMounted, ref } from 'vue'
import emailjs from '@emailjs/browser'
import { useUsers } from '@/stores/useUsers'

const name = ref('')
const userEmail = ref('')
const phoneNumber = ref('')
const userMessage = ref('')
const serviceID = 'service_r1uueu9'
const publicKey = 'HEdHrx_AKxpMHxtFe'
const templateID = 'template_kavfdum'
const { currentUser } = useUsers()

// Auto-populate form with user's info when component mounts
onMounted(() => {
  if (currentUser.value) {
    name.value = currentUser.value.fullName || currentUser.value.username || ''
    userEmail.value = currentUser.value.email || ''
  }
})

function submitForm() {
  alert(`Message sent!\nEmail: ${userEmail.value}\nMessage: ${userMessage.value}`)
  const templateParams = {
    name: userEmail.value,
    message: userMessage.value,
  }
  emailjs.send(serviceID, templateID, templateParams, publicKey).then(
    (response) => {
      console.log('SUCCESS!', response.status, response.text)
    },
    (error) => {
      console.log('FAILED...', error)
    },
  )
  userEmail.value = ''
  userMessage.value = ''
  name.value = ''
  phoneNumber.value = ''
}
</script>

<template>
  <div class="contact-page">
    <div class="contact-content">
      <h2 class="contact-title">Contact Us</h2>
      <form class="contact-form" @submit.prevent="submitForm">
        <div class="form-group">
          <label>Name:</label>
          <input v-model="name" type="text" required />
        </div>
        <div class="form-group">
          <label>Email:</label>
          <input v-model="userEmail" type="email" required />
        </div>
        <div class="form-group">
          <label>Phone:</label>
          <input v-model="phoneNumber" type="tel" required />
        </div>
        <div class="form-group">
          <label>Message:</label>
          <textarea v-model="userMessage" rows="5" required></textarea>
        </div>
        <button type="submit" class="submit-btn">Submit</button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.contact-page {
  padding: 20px;
  max-width: 1200px;
}

.contact-content {
  background: white;
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  max-width: 1500px;
  margin: 0 auto;
}

.contact-title {
  font-size: 24px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 20px;
  border-left: 4px solid #3498db;
  padding-left: 15px;
}

.contact-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.form-group input,
.form-group textarea {
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
  font-family: inherit;
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #3498db;
  box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
}

.form-group textarea {
  resize: vertical;
  min-height: 120px;
}

.submit-btn {
  padding: 10px 20px;
  background: #3498db;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  color: white;
  font-weight: 500;
  align-self: center;
  margin-top: 10px;
  transition: background 0.2s;
}

.submit-btn:hover {
  background: #2980b9;
}
</style>
