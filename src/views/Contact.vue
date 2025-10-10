<script setup lang="ts">
import { ref } from 'vue'
import emailjs from '@emailjs/browser';

const name = ref('')
const userEmail = ref('')
const phoneNumber = ref('')
const userMessage = ref('')
const serviceID= 'service_r1uueu9'
const publicKey='HEdHrx_AKxpMHxtFe'
const templateID='template_kavfdum'

function submitForm() {
  alert(`Message sent!\nEmail: ${userEmail.value}\nMessage: ${userMessage.value}`)
  const templateParams={
    name: userEmail.value,
    message: userMessage.value
  }
  emailjs.send(serviceID, templateID, templateParams, publicKey)
    .then((response) => {
      console.log('SUCCESS!', response.status, response.text);
    }, (error) => {
      console.log('FAILED...', error);
    });
  userEmail.value = ''
  userMessage.value = ''
  name.value = ''
  phoneNumber.value = ''

  
}

</script>

<template>
  <div class="contact-wrap">
    <v-card class="align-center justify-center" max-width="600" justify="center">
    <v-text-field
      v-model="name"
      label="Name"
      type="text"
      required>

    </v-text-field>
    <v-text-field
      v-model="userEmail"
      label="Your Email"
      type="email"
      required>
    </v-text-field>
    <v-text-field
      v-model="phoneNumber"
      label="Your Phone Number"
      type="tel"
      required>
    </v-text-field>
    <v-textarea
      v-model="userMessage"
      label="Your Message"
      rows="5"
      required>
    </v-textarea>
  <v-btn color="secondary" type="button" @click="submitForm">Submit</v-btn>
    </v-card>
  </div>

</template>

<style scoped>
.contact-wrap { max-width: 600px; padding: 12px 0 }
.contact-card { margin: auto }
</style>