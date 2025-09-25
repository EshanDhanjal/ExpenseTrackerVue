

<script setup lang="ts">
let costs = 1000
let income = 2500
</script>

<template>
  <v-card>
    <v-card-title>Expenses</v-card-title>
    <v-card-text>
      Costs for this month are {{costs}} and income is {{income}}.
    </v-card-text>
  </v-card>
</template>