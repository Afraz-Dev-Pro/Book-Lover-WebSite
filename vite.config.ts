import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // The isolated Three.js engine chunk is ~753 kB minified / ~193 kB gzip.
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'vendor-three'
          if (id.includes('/node_modules/@react-three/') || id.includes('/node_modules/three-stdlib/')) return 'vendor-react-three'
          if (id.includes('/node_modules/postprocessing/')) return 'vendor-postprocessing'
        },
      },
    },
  },
})
