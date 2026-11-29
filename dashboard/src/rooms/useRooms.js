import { useState, useEffect } from 'react'

const RAW = 'https://raw.githubusercontent.com/TheFinley/raspberrypi-temperature/main/data'
const ROOMS_URL = `${RAW}/rooms.json`        // pushed by the Pi 5 (not yet)
const LEGACY_URL = `${RAW}/recent_temp.json` // DS18B20 on the 3B+ (window/vent spot)
const POLL_MS = 5 * 60 * 1000

async function fetchJson(url) {
  const res = await fetch(`${url}?t=${Date.now()}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

async function loadRooms() {
  // Local preview: made-up data. The DEV branch is removed from production builds,
  // so the mock file never ships.
  // ?data=pi5 loads a rooms.json copied from the Pi 5 (src/mock/rooms-pi5.json, git-ignored).
  // import.meta.glob, not import(): a missing file is simply absent instead of breaking the build.
  if (import.meta.env.DEV) {
    const files = import.meta.glob('../mock/*.json')
    const pi5 = new URLSearchParams(location.search).get('data') === 'pi5'
    const key = pi5 && files['../mock/rooms-pi5.json'] ? '../mock/rooms-pi5.json' : '../mock/rooms.json'
    return (await files[key]()).default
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
      setState({
        rooms: rooms.status === 'fulfilled' ? rooms.value : null,
        // The old sensor is optional: the page works without it.
        legacy: legacy.status === 'fulfilled' ? legacy.value : null,
        status: rooms.status === 'fulfilled' ? 'idle' : 'error',
        error: rooms.status === 'rejected' ? rooms.reason.message : null,
      })
    }
    load()
    const id = setInterval(load, POLL_MS)
    return () => { alive = false; clearInterval(id) }
  }, [])

  return state
}
