import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  optimizeDeps: { include: ['three', 'lucide'] },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'three'
        },
      },
    },
  },
})
