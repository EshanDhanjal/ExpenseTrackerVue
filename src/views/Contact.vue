<script setup lang="ts">
let userEmail = ''
let message = ''

function submitForm() {
  alert(`Message sent!\nEmail: ${userEmail}\nMessage: ${message}`)
  userEmail = ''
  message = ''
}
</script>

<template>
    <v-card class="pa-4" max-width="600" mx="auto" mt="10">
    <v-text-field
      v-model="userEmail"
      label="Your Email"
      type="email"
      required>
    </v-text-field>
    <v-textarea
      v-model="message"
      label="Your Message"
      rows="5"
      required>
    </v-textarea>
    <v-btn color="primary" @click="submitForm">Submit</v-btn>
</v-card>

</template>