// Dev-only Vite plugin: serves a fresh rooms.json built on the Pi 5, for the local preview.
//
// GET /__pi5/rooms.json runs pushRooms.py on the Pi over SSH (writes a temp file there,
// never pushes) and returns the JSON. Enabled only when PI5_SSH is set, e.g. in the
// git-ignored dashboard/.env.local:   PI5_SSH=user@<pi5-address>
// Uses the SSH key of whoever runs `npm run dev`. Not part of production builds.
import { execFile } from 'node:child_process'

const REMOTE = 'cd ~/readtemp && python3 pushRooms.py --out /tmp/rooms-preview.json >/dev/null && cat /tmp/rooms-preview.json'

export default function pi5Rooms(target) {
  return {
    name: 'pi5-rooms',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__pi5/rooms.json', (req, res) => {
        if (!target) {
          res.statusCode = 503
          res.end('PI5_SSH is not set (dashboard/.env.local)')
          return
        }
        execFile('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=8', target, REMOTE],
          { timeout: 30000, maxBuffer: 4 * 1024 * 1024 },
          (err, stdout, stderr) => {
            if (err) {
              res.statusCode = 502
              res.end(`Pi 5 fetch failed: ${(stderr || err.message).trim().slice(0, 300)}`)
              return
            }
            res.setHeader('Content-Type', 'application/json')
            res.setHeader('Cache-Control', 'no-store')
            res.end(stdout)
          })
      })
    },
  }
}
