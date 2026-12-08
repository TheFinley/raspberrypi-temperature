import { clock } from '../rooms/RoomCard.jsx'

function DashboardHeader({ lastUpdated, syncFailed }) {
  return (
    <header className="dashboard-header">
      <div>
        <h1 className="dashboard-header__title">Pi Telemetry</h1>
        <span className="dashboard-header__subtitle">
          Raspberry Pi 5 · Zigbee SNZB-02D · 2-min cadence · 5-min sync · last {clock(lastUpdated)}
          {syncFailed && ' · refresh failed'}
        </span>
      </div>
      <div className="dashboard-header__tags">
        <span className="tag tag--live">● Live</span>
        <span className="tag">Netlify Edge</span>
        <span className="tag tag--current">Overview</span>
        <a className="tag tag--link" href="/">Rooms</a>
      </div>
    </header>
  )
}

export default DashboardHeader
