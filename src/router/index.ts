import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import UsersView from '../views/UsersView.vue'
import ExpenseView from '../views/ExpenseView.vue'
import About from '../views/About.vue'
import Contact from '../views/Contact.vue'
import Credits from '../views/Credits.vue'  
import Home from '../views/Home.vue'

const routes = [
  { path: '/', name: 'home', component: Home },
  { path: '/login', name: 'login', component: LoginView },
  { path: '/users', name: 'users', component: UsersView },
  { path: '/expenses', name: 'expenses', component: ExpenseView },
  {path: '/about', name: 'about', component: About },
  {path: '/contact' , name: 'contact', component: Contact },
  {path: '/credits', name: 'credits', component: Credits }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
