<script setup lang="ts">
import Zach from '@/assets/Zach.jpg'
import Laiona from '@/assets/Laiona.jpg'
import Eshan from '@/assets/Eshan.jpg'
import Dominic from '@/assets/Dominic.jpg'
import Ivan from '@/assets/Ivan.jpg'
import Ekaterina from '@/assets/Ekaterina.jpg'
import Arthur from '@/assets/Arthur.jpg'
import Ari from '@/assets/Ari.jpg'
</script>

<template>
  <v-card class="pa-5" margin="auto" justify="center" align="center">
    <v-card-title>Credits</v-card-title>
  </v-card>
  <v-row>
    <v-col cols="12" md="6" class="pa-5" margin="auto">
      <v-card class="pa-5 mx-2 my-3">
        <v-card-title>Ivan Benedychuk (Project Manager)</v-card-title>
        <v-img :src="Ivan" aspect-ratio="1.5"></v-img>
        <v-card-text> • Lorem Ipsum </v-card-text>
      </v-card>

      <v-card class="pa-5 mx-2 my-3">
        <v-card-title>Zachary Ostenberg (Programmer)</v-card-title>
        <v-img :src="Zach" aspect-ratio="1.5"></v-img>
        <v-card-text> Helped program the website. </v-card-text>
      </v-card>

      <v-card class="pa-5 mx-2 my-3">
        <v-card-title>Ari Poggenpohl (Programmer)</v-card-title>
        <v-img :src="Ari" aspect-ratio="1.5"></v-img>
        <v-card-text> Helped program the website. </v-card-text>
      </v-card>

      <v-card class="pa-5 mx-2 my-3">
        <v-card-title>Eshanyadeep Dhanjal (Programmer)</v-card-title>
        <v-img :src="Eshan" aspect-ratio="1.5"></v-img>
        <v-card-text> Helped program the website. </v-card-text>
      </v-card>
    </v-col>
    <v-col cols="12" md="6" class="pa-5" margin="auto">
      <v-card class="pa-5 mx-2 my-3">
        <v-card-title>Laiona Duncan (Analyst)</v-card-title>
        <v-img :src="Laiona" aspect-ratio="1.5"></v-img>
        <v-card-text> • Lorem Ipsum </v-card-text>
      </v-card>

      <v-card class="pa-5 mx-2 my-3">
        <v-card-title>Arthur Jara Garcia (Designer)</v-card-title>
        <v-img :src="Arthur" aspect-ratio="1.5"></v-img>
        <v-card-text> • Lorem Ipsum </v-card-text>
      </v-card>

      <v-card class="pa-5 mx-2 my-3">
        <v-card-title>Ekaterina Krestinskaia (Designer)</v-card-title>
        <v-img :src="Ekaterina" aspect-ratio="1.5"></v-img>
        <v-card-text> • Lorem Ipsum </v-card-text>
      </v-card>

      <v-card class="pa-5 mx-2 my-3">
        <v-card-title>Dominic Lima (Quality Control)</v-card-title>
        <v-img :src="Dominic" aspect-ratio="1.5"></v-img>
        <v-card-text> • Lorem Ipsum </v-card-text>
      </v-card>
    </v-col>
  </v-row>
</template>
