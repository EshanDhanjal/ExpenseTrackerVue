import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import setupVuetify from './plugins/vuetify'
// mdi icon font
import '@mdi/font/css/materialdesignicons.css'

const app = createApp(App)
const vuetify = setupVuetify()
app.use(router)
app.use(vuetify)
app.mount('#app')
