import { useEffect, useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { AlertCircle, Layers, Waves, Gauge as GaugeIcon, Droplet } from 'lucide-react'
import { useWebSocket } from '@/hooks/useWebSocket'
import { useAuth } from '@/context/AuthContext'
import { useI18n } from '@/i18n'

interface FormationDataPoint {
  timestamp: string
  depth: number
  gamma_ray?: number
  resistivity?: number
  density?: number
  porosity?: number
  source?: string
}

// Typical LWD/MWD reference ranges, used only to color-code the current
// reading against a plausible formation-evaluation range - not a
// pass/fail alarm threshold like the drilling-parameter dashboards.
const REFERENCE_RANGES = {
  gamma_ray: { min: 0, max: 150, unit: 'API' },
  resistivity: { min: 0.2, max: 200, unit: 'ohm-m' },
  density: { min: 1.9, max: 3.0, unit: 'g/cm3' },
  porosity: { min: 0, max: 40, unit: '%' },
}

const MAX_POINTS = 200

export default function LWDMWD() {
  const { t } = useI18n()
  const [rigId] = useState('RIG_01')
  const [dataPoints, setDataPoints] = useState<FormationDataPoint[]>([])
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'connecting'>('connecting')

  const wsBaseUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8001/api/v1'
  const { token } = useAuth()
  const { data: wsData, isConnected } = useWebSocket(`${wsBaseUrl}/sensor-data/ws/${rigId}`, { token })

  useEffect(() => {
    const timer = setTimeout(() => {
      setConnectionStatus(isConnected ? 'connected' : 'disconnected')
    }, 800)
    return () => clearTimeout(timer)
  }, [isConnected])

  useEffect(() => {
    if (!wsData || wsData.message_type !== 'sensor_data') return
    const payload = wsData.data || {}
    const newPoint: FormationDataPoint = {
      timestamp: payload.timestamp || new Date().toISOString(),
      depth: payload.depth || 0,
      gamma_ray: payload.gamma_ray,
      resistivity: payload.resistivity,
      density: payload.density,
      porosity: payload.porosity,
      source: payload.source,
    }
    setDataPoints((prev) => {
      const last = prev[prev.length - 1]
      if (last && last.timestamp === newPoint.timestamp) return prev
      return [...prev, newPoint].slice(-MAX_POINTS)
    })
  }, [wsData])

  const latest = dataPoints.length > 0 ? dataPoints[dataPoints.length - 1] : null
  const isBackendMock = latest?.source === 'mock'

  const chartData = useMemo(
    () =>
      dataPoints.map((d) => ({
        time: new Date(d.timestamp).toLocaleTimeString(),
        gamma_ray: d.gamma_ray,
        resistivity: d.resistivity,
        density: d.density,
        porosity: d.porosity,
      })),
    [dataPoints]
  )

  const cards: Array<{
    key: keyof typeof REFERENCE_RANGES
    label: string
    icon: typeof Layers
    value: number | undefined
  }> = [
    { key: 'gamma_ray', label: 'Gamma Ray', icon: Waves, value: latest?.gamma_ray },
    { key: 'resistivity', label: 'Resistivity', icon: GaugeIcon, value: latest?.resistivity },
    { key: 'density', label: 'Formation Density', icon: Layers, value: latest?.density },
    { key: 'porosity', label: 'Porosity', icon: Droplet, value: latest?.porosity },
  ]

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">LWD/MWD</h1>
          <p className="text-slate-500 dark:text-slate-300">
            Logging-while-drilling / measurement-while-drilling formation evaluation data for {rigId}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              connectionStatus === 'connected' ? 'bg-green-500' : connectionStatus === 'connecting' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'
            }`}
          />
          <span className="text-sm text-slate-600 dark:text-slate-300">
            {connectionStatus === 'connected'
              ? isBackendMock
                ? t('status.connectedSimulated')
                : t('status.connected')
              : connectionStatus === 'connecting'
              ? t('status.connecting')
              : t('status.disconnected')}
          </span>
        </div>
      </div>

      {isBackendMock && (
        <div className="flex items-center gap-3 rounded-xl border-2 border-dashed border-amber-500 bg-amber-50 dark:bg-amber-900/20 px-4 py-3">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
          <p className="text-sm text-amber-800 dark:text-amber-200">
            <span className="font-bold uppercase tracking-wide">Simulated data</span> — the server has no live
            LWD/MWD feed right now (data source unavailable), so the readings and trend below are randomly
            generated and do not reflect a real formation.
          </p>
        </div>
      )}

      {connectionStatus === 'disconnected' && dataPoints.length === 0 && (
        <div className="rounded-xl border border-red-500/50 bg-red-50 dark:bg-red-900/10 px-6 py-8 text-center text-red-700 dark:text-red-300">
          Not connected to the sensor stream. LWD/MWD data will appear here once the connection is established.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {cards.map(({ key, label, icon: Icon, value }) => {
          const range = REFERENCE_RANGES[key]
          return (
            <div key={key} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-cyan-50 dark:bg-cyan-900/30">
                  <Icon className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                </div>
                <span className="text-xs text-slate-400 dark:text-slate-500">{range.unit}</span>
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {value !== undefined ? value.toFixed(2) : '--'}
              </div>
              <div className="text-sm text-slate-500 dark:text-slate-400">{label}</div>
              <div className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                typical range: {range.min}–{range.max} {range.unit}
              </div>
            </div>
          )
        })}
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
        <h3 className="text-lg font-semibold mb-4">Formation Log Trend</h3>
        {chartData.length === 0 ? (
          <div className="text-center text-slate-400 dark:text-slate-500 py-12">
            Waiting for data...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
              <XAxis dataKey="time" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="gamma_ray" name="Gamma Ray (API)" stroke="#22c55e" dot={false} isAnimationActive={false} />
              <Line yAxisId="right" type="monotone" dataKey="resistivity" name="Resistivity (ohm-m)" stroke="#f59e0b" dot={false} isAnimationActive={false} />
              <Line yAxisId="left" type="monotone" dataKey="density" name="Density (g/cm3)" stroke="#0ea5e9" dot={false} isAnimationActive={false} />
              <Line yAxisId="right" type="monotone" dataKey="porosity" name="Porosity (%)" stroke="#a855f7" dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-500" />
          About this page
        </h3>
        <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-1 list-disc list-inside">
          <li>Streams the same live sensor feed as Real-Time Monitoring, filtered to the formation-evaluation (LWD/MWD) parameters.</li>
          <li>Every reading is recorded to the sensor history table as it arrives, so it's also available via Historical Data and Reporting.</li>
          <li>This platform doesn't connect to a physical LWD/MWD tool by default - values come from the simulated drilling data source unless a real rig feed is configured.</li>
        </ul>
      </div>
    </div>
  )
}
