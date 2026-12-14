import { useEffect, useRef } from 'react'
import {
  Chart, CategoryScale, LinearScale, LineElement, PointElement, LineController, Tooltip,
  BarController, BarElement,
} from 'chart.js'

Chart.register(CategoryScale, LinearScale, LineElement, PointElement, LineController, Tooltip,
  BarController, BarElement)

// series: [{ label, color, data, dashed, bar, sharp }]; bar = bars instead of a line,
// sharp = straight segments (no smoothing: keeps short peaks like furnace runs honest)
function RoomsChart({ labels, series, unit, decimals = 1, zero = false }) {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)

  useEffect(() => {
    chartRef.current = new Chart(canvasRef.current.getContext('2d'), {
      type: 'line',
      data: { labels: [], datasets: [] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#161b22',
            borderColor: '#30363d',
            borderWidth: 1,
            titleColor: '#8b949e',
            bodyColor: '#e6edf3',
            callbacks: {
              label: item => item.parsed.y == null ? null
                : `${item.dataset.label}: ${item.parsed.y.toFixed(decimals)} ${unit}`,
            },
          },
        },
        scales: {
          x: { ticks: { maxTicksLimit: 8, color: '#8b949e', font: { size: 11 } }, grid: { color: '#30363d' } },
          y: {
            beginAtZero: zero,
            ticks: { color: '#8b949e', font: { size: 11 }, callback: v => `${v} ${unit}` },
            grid: { color: '#30363d' },
          },
        },
      },
    })
    return () => { chartRef.current?.destroy(); chartRef.current = null }
  }, [unit, decimals, zero])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    chart.data.labels = labels
    chart.data.datasets = series.map(s => (s.bar ? {
      type: 'bar',
      label: s.label,
      data: s.data,
      backgroundColor: s.color,
      barPercentage: 1,
      categoryPercentage: 0.9,
    } : {
      label: s.label,
      data: s.data,
      borderColor: s.color,
      borderWidth: s.dashed ? 1.2 : 1.6,
      borderDash: s.dashed ? [5, 4] : [],
      pointRadius: 0,
      tension: s.sharp ? 0 : 0.3,
      spanGaps: true,
    }))
    chart.update('none')
  }, [labels, series])

  return (
    <>
      <div className="chart-legend">
        {series.map(s => (
          <span key={s.label} className="chart-legend__item">
            <span className={`chart-legend__swatch${s.dashed ? ' chart-legend__swatch--dashed' : ''}`}
                  style={{ borderColor: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="telemetry-chart">
        <canvas ref={canvasRef} />
      </div>
    </>
  )
}

export default RoomsChart
