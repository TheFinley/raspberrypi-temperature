import DashboardLayout from './layouts/DashboardLayout.jsx'
import DashboardHeader from './components/DashboardHeader.jsx'
import MetricsGrid from './components/MetricsGrid.jsx'
import MetricCard from './components/MetricCard.jsx'
import AnalyticsContainer from './components/AnalyticsContainer.jsx'
import TelemetryChart from './components/TelemetryChart.jsx'
import { useTelemetry } from './hooks/useTelemetry.js'
import { parseStamp } from './utils/houseTime.js'

function getTempStatus(temp) {
  if (temp > 30) return 'critical'
  if (temp > 27) return 'warning'
  return 'nominal'
}

function timeSince(dateStr) {
  const d = parseStamp(dateStr)
  if (!d) return '—'
  const mins = Math.round((Date.now() - d) / 60000)
  if (mins < 1) return 'just now'
  if (mins === 1) return '1 min ago'
  return `${mins} mins ago`
}

function App() {
  const {
    currentTemp,
    lastUpdated,
    chartLabels,
    chartValues,
    syncStatus,
    errorMessage,
  } = useTelemetry()

  const isFirstLoad = currentTemp === null

  if (isFirstLoad && syncStatus === 'fetching') {
    return <div className="app-loading">Loading telemetry…</div>
  }
  if (isFirstLoad && syncStatus === 'error') {
    return <div className="app-error">Failed to load telemetry — {errorMessage}</div>
  }

  return (
    <DashboardLayout>
      <DashboardHeader lastUpdated={lastUpdated} syncFailed={syncStatus === 'error'} />
      <MetricsGrid>
        <MetricCard
          title="Ambient Temperature"
          value={currentTemp?.toFixed(2)}
          unit="°C"
          subtitle={`Last recorded ${timeSince(lastUpdated)}`}
          status={getTempStatus(currentTemp)}
        />
      </MetricsGrid>
      <AnalyticsContainer>
        <TelemetryChart labels={chartLabels} dataPoints={chartValues} />
      </AnalyticsContainer>
    </DashboardLayout>
  )
}

export default App
