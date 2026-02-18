import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  optimizeDeps: {
    include: ['@ionic/react', '@ionic/react-router', 'ionicons', '@capacitor/core', '@capacitor/filesystem']
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    commonjsOptions: {
      transformMixedEsModules: true
    },
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', '@ionic/react', '@ionic/react-router'],
          capacitor: ['@capacitor/core', '@capacitor/filesystem', '@capacitor/app', '@capacitor/status-bar']
        }
      }
    }
  },
  server: {
    port: 5173,
    strictPort: false,
    open: true
  }
})
