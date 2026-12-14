export function parseStamp(s) {
  return s ? new Date(s.replace(/\//g, '-').replace(' ', 'T')) : null
}

// Clock time of a stamp (house time, as written by the Pi): "12:09", or "Dec 7, 12:09" if not
// today. Shown once, in the header, as the time of the last push.
export function clock(s) {
  const d = parseStamp(s)
  if (!d) return '—'
  const t = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  return d.toDateString() === new Date().toDateString()
    ? t
    : `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${t}`
}

export function ago(s) {
  const d = parseStamp(s)
  if (!d) return '—'
  const mins = Math.round((Date.now() - d) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const h = Math.floor(mins / 60)
  return h < 24 ? `${h} h ${mins % 60} min ago` : `${Math.floor(h / 24)} d ago`
}

function roomStatus(room) {
  const mins = (Date.now() - parseStamp(room.current.last_seen)) / 60000
  // SNZB-02D reports only on change (plus about hourly), so a quiet hour is normal.
  if (mins > 12 * 60) return { level: 'critical', note: 'No reading for over 12 h' }
  if (mins > 3 * 60) return { level: 'warning', note: 'Reading is late' }
  if (room.current.battery != null && room.current.battery < 20) return { level: 'warning', note: 'Battery low' }
  return { level: 'nominal', note: null }
}

function humidityNote(h) {
  if (h < 30) return 'dry'
  if (h > 60) return 'humid'
  return 'comfortable'
}

export function RoomCard({ room, color }) {
  const { level, note } = roomStatus(room)
  const c = room.current
  return (
    <div className={`metric-card metric-card--${level} room-card`}>
      <div className="room-card__head">
        <p className="metric-card__title">
          <span className="room-dot" style={{ background: color }} />
          {room.name}
        </p>
        {room.sensor && <span className="room-card__sensor">{room.sensor}</span>}
      </div>
      <div className="room-card__readings">
        <div className="metric-card__value">
          <span className="metric-card__number">{c.temp.toFixed(1)}</span>
          <span className="metric-card__unit">°C</span>
        </div>
        {c.humidity != null && (
          <div className="room-card__humidity">
            <span className="room-card__humidity-number">{c.humidity}</span>
            <span className="metric-card__unit">% RH</span>
            <span className="room-card__humidity-note">{humidityNote(c.humidity)}</span>
          </div>
        )}
      </div>
      <p className="metric-card__subtitle">
        {ago(c.last_seen)}{c.battery != null && ` · battery ${c.battery}%`}
        {note && <span className={`room-card__note room-card__note--${level}`}> · {note}</span>}
      </p>
    </div>
  )
}

// "1 h 05 min" / "42 min"
export function duration(min) {
  const m = Math.round(min)
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`
}

// Sensor 4 on a supply register: air temperature at the vent, and the furnace runs it shows.
export function RegisterCard({ register, color }) {
  const c = register.current
  const mins = (Date.now() - parseStamp(c.last_seen)) / 60000
  const level = mins > 12 * 60 ? 'critical' : mins > 3 * 60 ? 'warning' : 'nominal'
  return (
    <div className={`metric-card metric-card--${level} room-card`}>
      <div className="room-card__head">
        <p className="metric-card__title">
          <span className="room-dot" style={{ background: color }} />
          {register.name.replace(/ \(.*\)$/, '')}
        </p>
        <span className="room-card__sensor">Supply register</span>
      </div>
      <div className="room-card__readings">
        <div className="metric-card__value">
          <span className="metric-card__number">{c.temp.toFixed(1)}</span>
          <span className="metric-card__unit">°C</span>
        </div>
        <span className="room-card__humidity-note">at the vent</span>
      </div>
      <p className="metric-card__subtitle">
        Furnace today: {c.runs_today} {c.runs_today === 1 ? 'run' : 'runs'}, {duration(c.run_minutes_today)}
        {c.last_run && ` · last ${clock(c.last_run)}`}
      </p>
      <p className="metric-card__subtitle">
        {ago(c.last_seen)}{c.battery != null && ` · battery ${c.battery}%`}
      </p>
    </div>
  )
}

const CONDITIONS = {
  'clear-night': 'Clear', cloudy: 'Cloudy', exceptional: 'Exceptional', fog: 'Fog', hail: 'Hail',
  lightning: 'Lightning', 'lightning-rainy': 'Thunderstorm', partlycloudy: 'Partly cloudy',
  pouring: 'Heavy rain', rainy: 'Rain', snowy: 'Snow', 'snowy-rainy': 'Sleet', sunny: 'Sunny',
  windy: 'Windy', 'windy-variant': 'Windy',
}

export function OutdoorCard({ outdoor, color }) {
  const c = outdoor.current
  return (
    <div className="metric-card metric-card--nominal room-card">
      <div className="room-card__head">
        <p className="metric-card__title">
          <span className="room-dot" style={{ background: color }} />
          {outdoor.name}
        </p>
        <span className="room-card__sensor">Met.no</span>
      </div>
      <div className="room-card__readings">
        <div className="metric-card__value">
          <span className="metric-card__number">{c.temp.toFixed(1)}</span>
          <span className="metric-card__unit">°C</span>
        </div>
        <span className="room-card__humidity-note">{CONDITIONS[c.condition] ?? c.condition}</span>
      </div>
      {c.wind_kmh != null && (
        <p className="metric-card__subtitle">
          {c.feels_kind ? `${c.feels_kind === 'humidex' ? 'Humidex' : 'Wind chill'} ${c.feels_like} °C · ` : ''}
          wind {c.wind_kmh} km/h
        </p>
      )}
      <p className="metric-card__subtitle">{ago(c.last_seen)} · Home Assistant forecast</p>
    </div>
  )
}

export function ContactCard({ contact }) {
  return (
    <div className={`metric-card metric-card--${contact.open ? 'warning' : 'nominal'} room-card`}>
      <div className="room-card__head">
        <p className="metric-card__title">{contact.name}</p>
        <span className="room-card__sensor">{contact.sensor}</span>
      </div>
      <div className="metric-card__value">
        <span className="metric-card__number room-card__state">{contact.open ? 'Open' : 'Closed'}</span>
      </div>
      <p className="metric-card__subtitle">since {ago(contact.since)} · battery {contact.battery}%</p>
    </div>
  )
}
