import { useState, useEffect } from 'react'

const RAW = 'https://raw.githubusercontent.com/TheFinley/raspberrypi-temperature/main/data'
const ROOMS_URL = `${RAW}/rooms.json`        // pushed by the Pi 5 (not yet)
const LEGACY_URL = `${RAW}/recent_temp.json` // DS18B20 on the 3B+ (window/vent spot)
const POLL_MS = 5 * 60 * 1000

// Local preview with ?data=pi5: live data from the Pi 5 through the dev server
// (dev/pi5-rooms.js), refreshed every 2 minutes.
const PI5_PREVIEW = import.meta.env.DEV && new URLSearchParams(location.search).get('data') === 'pi5'
const PI5_POLL_MS = 2 * 60 * 1000

async function fetchJson(url) {
  const res = await fetch(`${url}?t=${Date.now()}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return res.json()
}

async function loadRooms() {
  // The DEV branches are removed from production builds, so nothing here ships.
  if (import.meta.env.DEV) {
    if (PI5_PREVIEW) return fetchJson('/__pi5/rooms.json')
    const mock = await import('../mock/rooms.json') // made-up data
    return mock.default
  }
  return fetchJson(ROOMS_URL)
}

export function useRooms() {
  const [state, setState] = useState({ rooms: null, legacy: null, status: 'fetching', error: null })

  useEffect(() => {
    let alive = true
    async function load() {
      const [rooms, legacy] = await Promise.allSettled([loadRooms(), fetchJson(LEGACY_URL)])
      if (!alive) return
      // Keep the last good data if a refresh fails; the page shows it with the error.
      setState(prev => ({
        rooms: rooms.status === 'fulfilled' ? rooms.value : prev.rooms,
        // The old sensor is optional: the page works without it.
        legacy: legacy.status === 'fulfilled' ? legacy.value : prev.legacy,
        status: rooms.status === 'fulfilled' ? 'idle' : 'error',
        error: rooms.status === 'rejected' ? rooms.reason.message : null,
      }))
    }
    load()
    const id = setInterval(load, PI5_PREVIEW ? PI5_POLL_MS : POLL_MS)
    return () => { alive = false; clearInterval(id) }
  }, [])

  return state
}
