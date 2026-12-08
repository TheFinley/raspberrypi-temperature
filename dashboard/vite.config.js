import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import pi5Rooms from './dev/pi5-rooms.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    // pi5Rooms is dev-only (apply: 'serve'): live Pi 5 data for /rooms.html?data=pi5.
    plugins: [react(), pi5Rooms(env.PI5_SSH)],
    // Dev server only: allow Tailscale (*.ts.net) names, so a phone on the tailnet can open
    // the preview through `tailscale serve`.
    // host: Vite's "localhost" can be IPv6-only; tailscale serve proxies to 127.0.0.1.
    server: { host: '127.0.0.1', allowedHosts: ['.ts.net'] },
    build: {
      rollupOptions: {
        // Two pages: the room sensors (index.html, main page since 2026-12-08) and the
        // Sensor 1 overview (overview.html). /rooms.html redirects to / (public/_redirects).
        input: {
          main: 'index.html',
          overview: 'overview.html',
        },
      },
    },
  }
})
