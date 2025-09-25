import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import UsersView from '../views/UsersView.vue'
import ExpenseView from '../views/ExpenseView.vue'

const routes = [
  { path: '/', name: 'home', component: LoginView },
  { path: '/users', name: 'users', component: UsersView },
  { path: '/expenses', name: 'expenses', component: ExpenseView },
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
