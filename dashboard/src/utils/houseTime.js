// The Pi writes its stamps in house time (Toronto) with no offset, so they are read and shown
// in that zone, not the viewer's: from Sydney a fresh reading used to look 16 h old.
const ZONE = 'America/Toronto'

const PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONE, hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
})

// House wall-clock time of an instant, as a Date to read with the getUTC* methods.
export function houseWall(ms) {
  const p = {}
  for (const { type, value } of PARTS.formatToParts(ms)) p[type] = Number(value)
  return new Date(Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second))
}

// "2026/12/20 13:45:01" (house time) -> the real instant; null if missing or unreadable.
export function parseStamp(s) {
  if (!s) return null
  const wall = Date.parse(s.replace(/\//g, '-').replace(' ', 'T') + 'Z')
  if (Number.isNaN(wall)) return null
  const offset = ms => houseWall(ms).getTime() - ms
  return new Date(wall - offset(wall - offset(wall))) // second pass: right near a clock change
}

// Clock time of a stamp, in house time: "12:09", or "Dec 7, 12:09" if not today at the house.
export function clock(s) {
  const d = parseStamp(s)
  if (!d) return '—'
  const t = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONE })
  const day = ms => houseWall(ms).toISOString().slice(0, 10)
  return day(d.getTime()) === day(Date.now())
    ? t
    : `${d.toLocaleDateString([], { month: 'short', day: 'numeric', timeZone: ZONE })}, ${t}`
}
