import { useMemo, useState } from 'react'
import DashboardLayout from '../layouts/DashboardLayout.jsx'
import AnalyticsContainer from '../components/AnalyticsContainer.jsx'
import { RoomCard, ContactCard, OutdoorCard, RegisterCard, duration } from './RoomCard.jsx'
import { clock, houseWall, parseStamp } from '../utils/houseTime.js'
import RoomsChart from './RoomsChart.jsx'
import { useRooms } from './useRooms.js'

// One colour per floor. Not green/amber/red: those mean OK/late/missing on the cards.
const ROOM_COLORS = ['#58a6ff', '#f0883e', '#a371f7', '#39c5cf']
const LEGACY_COLOR = '#8b949e'
const OUTDOOR_COLOR = '#d2a8ff'
const REGISTER_COLOR = ROOM_COLORS[3] // Sensor 4's floor colour
const FURNACE_COLOR = '#f78166'
const RANGES = [
  { key: '24h', label: '24 h', hours: 24 },
  { key: '7d', label: '7 days', hours: 168 },
  { key: '30d', label: '30 days', hours: 720 },
]

function Header({ mock, lastUpdated }) {
  return (
    <header className="dashboard-header">
      <div>
        <h1 className="dashboard-header__title">Rooms</h1>
        <span className="dashboard-header__subtitle">
          Raspberry Pi 5 · Zigbee · SNZB-02D temperature &amp; humidity · 5-min sync · last {clock(lastUpdated)}
        </span>
      </div>
      <nav className="dashboard-header__tags">
        {mock && <span className="tag tag--mock">Preview · made-up data</span>}
        <a className="tag tag--link" href="/overview.html">Overview</a>
        <span className="tag tag--current">Rooms</span>
      </nav>
    </header>
  )
}

function RangePicker({ value, onChange }) {
  return (
    <div className="range-picker" role="tablist">
      {RANGES.map(r => (
        <button key={r.key} role="tab" aria-selected={value === r.key}
                className={`range-picker__btn${value === r.key ? ' range-picker__btn--on' : ''}`}
                onClick={() => onChange(r.key)}>
          {r.label}
        </button>
      ))}
    </div>
  )
}

// Switch-over to the Pi 5 (2026-12-08 12:10): from the 12:00 hour on, recent_temp.json holds
// Sensor 1, not the DS18B20, so the old line ends there (else it would repeat Sensor 1).
const SWITCH_LABEL = 'Dec 08 12:00'
const SWITCH_TIME = parseStamp('2026-12-08 12:00:00')

// Old DS18B20 values lined up with the rooms' hourly labels (same "Nov 28 22:00" format).
function alignLegacy(labels, legacy, lastUpdated) {
  if (!legacy) return null
  const byLabel = new Map(legacy.labels.map((l, i) => [l, legacy.values[i]]))
  let cutAt = labels.indexOf(SWITCH_LABEL)
  if (cutAt < 0) cutAt = parseStamp(lastUpdated) > SWITCH_TIME ? 0 : labels.length // all after / all before
  const aligned = labels.map((l, i) => (i < cutAt ? byLabel.get(l) ?? null : null))
  return aligned.some(v => v != null) ? aligned : null
}

function OverlapNote({ room, legacyData, mock }) {
  const pairs = room.temp.map((t, i) => [t, legacyData[i]]).filter(([t, l]) => t != null && l != null)
  if (pairs.length < 6) return null
  const diff = pairs.reduce((s, [t, l]) => s + (t - l), 0) / pairs.length
  const word = diff >= 0 ? 'warmer' : 'cooler'
  return (
    <p className="overlap-note">
      Over these {pairs.length} hours, {room.name} read on average{' '}
      <strong>{Math.abs(diff).toFixed(2)} °C {word}</strong> than the old DS18B20 by the window and vent.
      {mock && <em> (Made-up room data, so this number means nothing yet.)</em>}
    </p>
  )
}

// 5-min labels for the register ("Dec 13 22:05"), ending at register.end, same style as the hourly ones.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function stepLabels(end, stepMin, n) {
  const last = parseStamp(end)
  const pad = v => String(v).padStart(2, '0')
  return Array.from({ length: n }, (_, i) => {
    const d = houseWall(last.getTime() - (n - 1 - i) * stepMin * 60000)
    return `${MONTHS[d.getUTCMonth()]} ${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
  })
}

// Furnace time over the shown range, from the register's hourly run minutes.
function FurnaceNote({ minutes }) {
  const known = minutes.filter(v => v != null)
  if (!known.length) return null
  const total = known.reduce((a, b) => a + b, 0)
  return (
    <p className="overlap-note">
      Over these {known.length} hours the furnace heated for about <strong>{duration(total)}</strong>
      {known.length >= 48 && <> (about {duration(total / (known.length / 24))} a day)</>}.
      Estimated from the register: a run shows as the vent air warming by 2.5 °C or more.
    </p>
  )
}

// How much warmer the house (average of the floors) ran than outside over the shown range.
function OutdoorNote({ rooms, outdoor, mock }) {
  const gaps = outdoor.map((o, i) => {
    const inside = rooms.map(r => r.temp[i]).filter(v => v != null)
    return o == null || !inside.length ? null : inside.reduce((a, b) => a + b, 0) / inside.length - o
  }).filter(v => v != null)
  if (gaps.length < 6) return null
  const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length
  return (
    <p className="overlap-note">
      Over these {gaps.length} hours the house (average of the sensors) was{' '}
      <strong>{avg.toFixed(1)} °C warmer</strong> than outside.
      {mock && <em> (Made-up data.)</em>}
    </p>
  )
}

function RoomsApp() {
  const { rooms: data, legacy, status, error } = useRooms()
  const [range, setRange] = useState('24h')

  const view = useMemo(() => {
    if (!data) return null
    const hours = RANGES.find(r => r.key === range).hours
    const cut = arr => arr.slice(-hours)
    const labels = cut(data.labels)
    const legacyAll = alignLegacy(data.labels, legacy, data.last_updated)
    const legacyData = legacyAll ? cut(legacyAll) : null
    const rooms = data.rooms.map((r, i) => ({ ...r, color: ROOM_COLORS[i % ROOM_COLORS.length], temp: cut(r.temp), humidity: cut(r.humidity) }))
    const tempSeries = rooms.map(r => ({ label: r.name, color: r.color, data: r.temp }))
    if (legacyData) tempSeries.push({ label: 'Old DS18B20 (window/vent)', color: LEGACY_COLOR, data: legacyData, dashed: true })
    const humSeries = rooms.map(r => ({ label: r.name, color: r.color, data: r.humidity }))
    const outdoorData = data.outdoor ? cut(data.outdoor.temp) : null
    const outdoorSeries = outdoorData ? [{ label: data.outdoor.name, color: OUTDOOR_COLOR, data: outdoorData }] : null
    // Feels like: wind chill in the cold, humidex in the heat, else the temperature (Pi 5 pushRooms.py).
    if (outdoorSeries && data.outdoor.feels?.some(v => v != null)) {
      outdoorSeries.push({ label: 'Feels like (wind chill / humidex)', color: OUTDOOR_COLOR, data: cut(data.outdoor.feels), dashed: true })
    }
    let register = null
    const reg = data.register
    if (reg) {
      const n = hours * 60 / reg.step_min
      const temp = reg.temp.slice(-n)
      register = {
        labels: stepLabels(reg.end, reg.step_min, reg.temp.length).slice(-n),
        tempSeries: [{ label: `${reg.name}, 5-min peaks`, color: REGISTER_COLOR, data: temp, sharp: true }],
        minutes: cut(reg.run_minutes),
        runSeries: [{ label: 'Furnace run time (min per hour)', color: FURNACE_COLOR, data: cut(reg.run_minutes), bar: true }],
      }
    }
    return { labels, rooms, legacyData, tempSeries, humSeries, outdoorData, outdoorSeries, register }
  }, [data, legacy, range])

  if (!data && status === 'fetching') return <div className="app-loading">Loading rooms…</div>
  if (!data) return <div className="app-error">Failed to load room data — {error}</div>

  const mock = Boolean(data._mock)
  const firstFloor = view.rooms.find(r => r.floor === 1)

  return (
    <DashboardLayout>
      <Header mock={mock} lastUpdated={data.last_updated} />

      <div className="metrics-grid">
        {view.rooms.map(r => <RoomCard key={r.id} room={r} color={r.color} />)}
        {data.register && <RegisterCard register={data.register} color={REGISTER_COLOR} />}
        {data.outdoor && <OutdoorCard outdoor={data.outdoor} color={OUTDOOR_COLOR} />}
        {(data.contacts || []).map(c => <ContactCard key={c.id} contact={c} />)}
      </div>

      <div className="rooms-toolbar">
        <RangePicker value={range} onChange={setRange} />
      </div>

      <AnalyticsContainer title="Temperature">
        <RoomsChart labels={view.labels} series={view.tempSeries} unit="°C" />
        {firstFloor && view.legacyData && <OverlapNote room={firstFloor} legacyData={view.legacyData} mock={mock} />}
      </AnalyticsContainer>

      {view.register && (
        <AnalyticsContainer title="Supply register and furnace (Sensor 4)">
          <RoomsChart labels={view.register.labels} series={view.register.tempSeries} unit="°C" />
          <RoomsChart labels={view.labels} series={view.register.runSeries} unit="min" decimals={0} zero />
          <FurnaceNote minutes={view.register.minutes} />
        </AnalyticsContainer>
      )}

      {view.outdoorSeries && (
        <AnalyticsContainer title="Outside">
          <RoomsChart labels={view.labels} series={view.outdoorSeries} unit="°C" />
          <OutdoorNote rooms={view.rooms} outdoor={view.outdoorData} mock={mock} />
        </AnalyticsContainer>
      )}

      <AnalyticsContainer title="Humidity">
        <RoomsChart labels={view.labels} series={view.humSeries} unit="%" decimals={0} />
      </AnalyticsContainer>
    </DashboardLayout>
  )
}

export default RoomsApp
