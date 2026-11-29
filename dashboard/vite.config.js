import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import pi5Rooms from './dev/pi5-rooms.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    // pi5Rooms is dev-only (apply: 'serve'): live Pi 5 data for /rooms.html?data=pi5.
    plugins: [react(), pi5Rooms(env.PI5_SSH)],
    build: {
      rollupOptions: {
        // Two pages: the DS18B20 overview (index.html) and the room sensors (rooms.html).
        input: {
          main: 'index.html',
          rooms: 'rooms.html',
        },
      },
    },
  }
})
