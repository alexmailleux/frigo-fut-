import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // Build complet de Vue (avec compilateur) : requis car le template
      // est écrit dans index.html et compilé dans le navigateur.
      vue: 'vue/dist/vue.esm-bundler.js'
    }
  },
  server: {
    watch: {
      ignored: [
        '**/vite.config.*',
        '**/node_modules/**'
      ]
    }
  }
})