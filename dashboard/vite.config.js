import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // Two pages: the DS18B20 overview (index.html) and the room sensors (rooms.html).
      input: {
        main: 'index.html',
        rooms: 'rooms.html',
      },
    },
  },
})
