import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },

  // 👇👇 ADD THIS SECTION FOR VITEST
  test: {
    environment: 'jsdom',   // simulate browser DOM
    globals: true,           // allows using describe/it/expect without imports
    setupFiles: [],          // optional in case we need global setup
    coverage: {
      provider: 'v8',        // optional: enables coverage reporting
    },
  },
})

