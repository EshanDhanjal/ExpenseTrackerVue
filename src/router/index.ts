import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import UsersView from '../views/UsersView.vue'
import ExpenseView from '../views/ExpenseView.vue'
import About from '../views/About.vue'
import Contact from '../views/Contact.vue'
import Credits from '../views/Credits.vue'
import Home from '../views/Home.vue'
import MonthlyReportView from '../views/MonthlyReportView.vue'
import CombinedReportView from '../views/CombinedReportView.vue'
import { useAuth } from '../stores/useAuth'

const routes = [
  { path: '/', name: 'home', component: Home },
  { path: '/login', name: 'login', component: LoginView },
  { path: '/users', name: 'users', component: UsersView, meta: { requiresAuth: true } },
  { path: '/expenses', name: 'expenses', component: ExpenseView, meta: { requiresAuth: true } },
  {
    path: '/monthly-report',
    name: 'monthly-report',
    component: MonthlyReportView,
    meta: { requiresAuth: true },
  },
  {
    path: '/combined-report',
    name: 'combined-report',
    component: CombinedReportView,
    meta: { requiresAuth: true },
  },
  { path: '/about', name: 'about', component: About },
  { path: '/contact', name: 'contact', component: Contact },
  { path: '/credits', name: 'credits', component: Credits },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Navigation guard to protect routes that require authentication
router.beforeEach((to, from, next) => {
  const { token, currentUser } = useAuth()
  const isAuthed = !!(token.value || currentUser.value)

  // Protect routes that require auth
  if (to.meta.requiresAuth && !isAuthed) {
    next({ name: 'login' })
    return
  }

  // If already authenticated, skip login page
  if (to.name === 'login' && isAuthed) {
    next({ name: 'expenses' })
    return
  }

  // Allow all authenticated users to reach /users; component will handle role-based visibility
  next()
})

export default router
