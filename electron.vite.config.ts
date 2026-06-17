import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  main: {
    build: {
      outDir: 'dist-electron/main',
      rollupOptions: {
        external: ['@prisma/client']
      }
    }
  },
  preload: {
    build: {
      outDir: 'dist-electron/main'
    }
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer'),
        '@shared': resolve('src/shared'),
        '@main': resolve('src/main')
      }
    },
    plugins: [react()]
  }
})
