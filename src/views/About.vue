<script setup lang="ts"></script>

<template>
  <h1 justify="center" align="center">Meet the Team!</h1>
  <v-card justify="center">
    <v-row justify="center" class="mt-5">
      <v-col cols="12" md="6" class="pa-3">
        <v-card class="pa-5 mx-2 my-3 team-card">
          <v-card-title>Ivan Benedychuk</v-card-title>
          <v-card-text>
            • Current Computer Science Major at California State University: Sacramento <br /><br />
            • Design and Digital Media Certificate and Game Design Certificate from Sacramento City
            College<br /><br />
            • Student Worker at Sacramento City College IT for 1.5 years
          </v-card-text>
        </v-card>

        <v-card class="pa-5 mx-2 my-3 team-card">
          <v-card-title> Eshanyadeep Dhanjal</v-card-title>
          <v-card-text>
            • Computer Science Major at CSU Sacramento. <br /><br />
            • Python certification from HackerRank. <br /><br />
            • Worked for 2.5 years as a student helper for the DSPS department.
          </v-card-text>
        </v-card>
        <v-card class="pa-5 mx-2 my-3 team-card">
          <v-card-title>Laiona Duncan</v-card-title>
          <v-card-text>
            • Computer Engineering major at Sacramento State. <br /><br />
          </v-card-text>
        </v-card>

        <v-card class="pa-5 mx-2 my-3 team-card">
          <v-card-title>Arthur Jara Garcia</v-card-title>
          <v-card-text> • Lorem Ipsum </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" md="6" class="pa-3">
        <v-card class="pa-5 mx-2 my-3 team-card">
          <v-card-title>Ekaterina Krestinskaia</v-card-title>
          <v-card-text> • Lorem Ipsum </v-card-text>
        </v-card>

        <v-card class="pa-5 mx-2 my-3 team-card">
          <v-card-title>Dominic Lima</v-card-title>
          <v-card-text>
            • Current Computer Science Major at California State University: Sacramento.
            <br /><br />
            • Cyber Security Analytics Bootcamp Certificate from San Jose State University.
            <br /><br />
            • Google IT Support Professional Certificate. <br /><br />
            • AWS Academy Cloud Foundations Certificate.
          </v-card-text>
        </v-card>

        <v-card class="pa-5 mx-2 my-3 team-card">
          <v-card-title>Zachary Ostenberg</v-card-title>
          <v-card-text> • Lorem Ipsum </v-card-text>
        </v-card>

        <v-card class="pa-5 mx-2 my-3 team-card">
          <v-card-title>Ari Poggenpohl</v-card-title>
          <v-card-text> • Lorem Ipsum </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-card>
</template>

<style scoped>
.page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}
.team-card {
  min-height: 200px;
  display: flex;
  flex-direction: column;
}
.team-card .v-card-text {
  flex: 1;
}
</style>
