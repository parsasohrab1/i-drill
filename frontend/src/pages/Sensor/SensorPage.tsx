import { useState, useEffect, useRef, useMemo } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceLine,
} from 'recharts'
import {
  SENSOR_CATALOG,
  CATEGORY_LABELS,
  HP_CLASSES,
  getActiveSensors,
  getStatus,
  buildInitialValues,
  hpClassSummary,
  type RigMode,
  type HpClass,
  type SensorDef,
  type SensorLocation,
  type StatusLevel,
} from './sensorCatalog'

type LocationFilter = 'all' | SensorLocation
type HistoryPoint = { t: number } & Record<string, number | undefined>

const HISTORY_LEN = 40

const STATUS_STYLES: Record<
  StatusLevel,
  { label: string; text: string; border: string; bg: string; bar: string; glow: string }
> = {
  normal: {
    label: 'NORMAL',
    text: 'text-emerald-400',
    border: 'border-emerald-500/40',
    bg: 'bg-emerald-500/10',
    bar: 'bg-emerald-400',
    glow: 'shadow-emerald-500/20',
  },
  warning: {
    label: 'WARNING',
    text: 'text-amber-400',
    border: 'border-amber-500/50',
    bg: 'bg-amber-500/10',
    bar: 'bg-amber-400',
    glow: 'shadow-amber-500/20',
  },
  critical: {
    label: 'CRITICAL',
    text: 'text-red-400',
    border: 'border-red-500/50',
    bg: 'bg-red-500/10',
    bar: 'bg-red-400',
    glow: 'shadow-red-500/25',
  },
}

function formatValue(value: number, decimals: number) {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

function nudge(value: number, amplitude: number, min: number, max: number) {
  const next = value + (Math.random() - 0.5) * 2 * amplitude
  return Math.min(max, Math.max(min, next))
}

function RangeBandChart({
  value,
  sensor,
  status,
}: {
  value: number
  sensor: SensorDef
  status: StatusLevel
}) {
  const span = sensor.scaleMax - sensor.scaleMin || 1
  const clampPct = (v: number) => Math.min(100, Math.max(0, ((v - sensor.scaleMin) / span) * 100))
  const bandLeft = clampPct(sensor.min)
  const bandWidth = clampPct(sensor.max) - bandLeft
  const marker = clampPct(value)
  const styles = STATUS_STYLES[status]

  return (
    <div className="mt-2">
      <div className="relative h-2.5 rounded-full bg-gray-700/80 overflow-hidden">
        <div
          className="absolute inset-y-0 bg-cyan-500/25 border-x border-cyan-400/50"
          style={{ left: `${bandLeft}%`, width: `${bandWidth}%` }}
        />
        <div className={`absolute inset-y-0 left-0 opacity-40 ${styles.bar}`} style={{ width: `${marker}%` }} />
        <div
          className={`absolute top-1/2 -translate-y-1/2 w-1.5 h-4 rounded-sm ${styles.bar} shadow-md ${styles.glow}`}
          style={{ left: `calc(${marker}% - 3px)` }}
        />
      </div>
      <div className="flex justify-between mt-1 text-[9px] font-mono text-gray-500">
        <span>{formatValue(sensor.scaleMin, sensor.decimals)}</span>
        <span className="text-cyan-500/80">
          {formatValue(sensor.min, sensor.decimals)} – {formatValue(sensor.max, sensor.decimals)}
        </span>
        <span>{formatValue(sensor.scaleMax, sensor.decimals)}</span>
      </div>
    </div>
  )
}

function SensorStatusCard({
  sensor,
  value,
  history,
  selected,
  onSelect,
}: {
  sensor: SensorDef
  value: number
  history: HistoryPoint[]
  selected: boolean
  onSelect: () => void
}) {
  const status = getStatus(sensor, value)
  const styles = STATUS_STYLES[status]
  const sparkData = history.map((h) => ({ t: h.t, v: h[sensor.id] }))

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`text-left w-full bg-gray-800/90 rounded-lg p-3.5 border shadow-lg transition-colors duration-500 ${
        styles.border
      } ${styles.glow} ${selected ? 'ring-2 ring-cyan-400/70' : 'hover:border-cyan-500/40'}`}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-cyan-300 tracking-wide truncate">{sensor.name}</h3>
          <p className="text-[10px] text-gray-400 mt-0.5 truncate">
            {sensor.equipment}
            <span className="text-gray-600 mx-1">·</span>
            <span className={sensor.location === 'surface' ? 'text-sky-400/90' : 'text-violet-400/90'}>
              {sensor.location === 'surface' ? 'Surface / روی چاهی' : 'Downhole / درون چاهی'}
            </span>
          </p>
          {sensor.nameFa && <p className="text-[10px] text-gray-500 mt-0.5">{sensor.nameFa}</p>}
        </div>
        <span
          className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${styles.bg} ${styles.text} border ${styles.border}`}
        >
          {styles.label}
        </span>
      </div>

      <div className="flex items-baseline gap-2">
        <span className={`text-2xl font-mono font-bold tabular-nums ${styles.text}`}>
          {formatValue(value, sensor.decimals)}
        </span>
        <span className="text-xs text-gray-400">{sensor.unit}</span>
      </div>

      <p className="text-[10px] text-gray-500 font-mono mt-1">
        Normal: {formatValue(sensor.min, sensor.decimals)} – {formatValue(sensor.max, sensor.decimals)}{' '}
        {sensor.unit}
      </p>

      <RangeBandChart value={value} sensor={sensor} status={status} />

      <div className="mt-2 h-12">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={sparkData} margin={{ top: 2, right: 2, left: 2, bottom: 0 }}>
            <ReferenceArea
              y1={sensor.min}
              y2={sensor.max}
              fill="#06B6D4"
              fillOpacity={0.08}
              ifOverflow="extendDomain"
            />
            <YAxis domain={[sensor.scaleMin, sensor.scaleMax]} hide />
            <XAxis dataKey="t" hide />
            <Line
              type="monotone"
              dataKey="v"
              stroke={status === 'critical' ? '#F87171' : status === 'warning' ? '#FBBF24' : '#34D399'}
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </button>
  )
}

function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  ariaLabel: string
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex rounded-lg border border-gray-600/80 bg-gray-800/80 p-0.5"
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              active ? 'bg-cyan-600 text-white shadow' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

export default function SensorPage() {
  const [rigMode, setRigMode] = useState<RigMode>('drilling')
  const [hpClass, setHpClass] = useState<HpClass>(1500)
  const [locationFilter, setLocationFilter] = useState<LocationFilter>('all')
  const [live, setLive] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const activeSensors = useMemo(() => getActiveSensors(rigMode, hpClass), [rigMode, hpClass])

  const [values, setValues] = useState<Record<string, number>>(() =>
    buildInitialValues(getActiveSensors('drilling', 1500))
  )
  const [history, setHistory] = useState<HistoryPoint[]>(() => {
    const initial = buildInitialValues(getActiveSensors('drilling', 1500))
    return Array.from({ length: HISTORY_LEN }, (_, i) => ({ t: i, ...initial }))
  })

  const valuesRef = useRef(values)
  const tickRef = useRef(HISTORY_LEN)
  const activeRef = useRef(activeSensors)

  // Reset / merge values when mode or HP class changes
  useEffect(() => {
    activeRef.current = activeSensors
    const next = { ...valuesRef.current }
    for (const s of activeSensors) {
      if (next[s.id] === undefined) next[s.id] = s.initial
    }
    valuesRef.current = next
    setValues(next)

    if (!selectedId || !activeSensors.some((s) => s.id === selectedId)) {
      setSelectedId(activeSensors[0]?.id ?? null)
    }
  }, [activeSensors, selectedId])

  useEffect(() => {
    if (!live) return

    const interval = setInterval(() => {
      const sensors = activeRef.current
      if (!sensors.length) return

      const prev = valuesRef.current
      const next = { ...prev }

      for (const s of sensors) {
        const cur = prev[s.id] ?? s.initial
        const mid = (s.min + s.max) / 2
        const pulled = cur * 0.97 + mid * 0.03
        next[s.id] = nudge(pulled, s.nudge, s.scaleMin, s.scaleMax)
      }

      if (Math.random() < 0.08) {
        const s = sensors[Math.floor(Math.random() * sensors.length)]
        const span = s.max - s.min
        const direction = Math.random() < 0.5 ? -1 : 1
        next[s.id] = Math.min(
          s.scaleMax,
          Math.max(s.scaleMin, (next[s.id] ?? s.initial) + direction * span * (0.15 + Math.random() * 0.35))
        )
      }

      valuesRef.current = next
      setValues(next)

      const t = tickRef.current++
      setHistory((h) => {
        const point: HistoryPoint = { t, ...next }
        const trimmed = h.length >= HISTORY_LEN ? h.slice(h.length - HISTORY_LEN + 1) : h
        return [...trimmed, point]
      })
    }, 1500)

    return () => clearInterval(interval)
  }, [live])

  const visibleSensors = useMemo(() => {
    if (locationFilter === 'all') return activeSensors
    return activeSensors.filter((s) => s.location === locationFilter)
  }, [activeSensors, locationFilter])

  const grouped = useMemo(() => {
    const order: string[] = []
    const map = new Map<string, SensorDef[]>()
    for (const s of visibleSensors) {
      if (!map.has(s.category)) {
        map.set(s.category, [])
        order.push(s.category)
      }
      map.get(s.category)!.push(s)
    }
    return order.map((cat) => ({ category: cat, sensors: map.get(cat)! }))
  }, [visibleSensors])

  const statusCounts = useMemo(() => {
    const counts = { normal: 0, warning: 0, critical: 0 }
    for (const s of activeSensors) {
      counts[getStatus(s, values[s.id] ?? s.initial)]++
    }
    return counts
  }, [activeSensors, values])

  const surfaceCount = activeSensors.filter((s) => s.location === 'surface').length
  const downholeCount = activeSensors.filter((s) => s.location === 'downhole').length

  const selectedSensor = activeSensors.find((s) => s.id === selectedId) ?? activeSensors[0]
  const detailSpark = selectedSensor
    ? history.map((h) => ({ t: h.t, value: (h[selectedSensor.id] as number) ?? 0 }))
    : []
  const detailStatus = selectedSensor
    ? getStatus(selectedSensor, values[selectedSensor.id] ?? selectedSensor.initial)
    : 'normal'

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      {/* Header */}
      <div className="mb-5 flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-cyan-400 mb-1">SENSOR MONITORING</h1>
          <p className="text-gray-400 text-sm">
            Full rig equipment sensors — Surface (روی چاهی) & Downhole (درون چاهی) · 1000–2000 HP
          </p>
          <p className="text-xs text-gray-500 mt-1 font-mono">{hpClassSummary(hpClass, rigMode)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              {statusCounts.normal} Normal
            </span>
            <span className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30">
              {statusCounts.warning} Warning
            </span>
            <span className="px-2.5 py-1 rounded bg-red-500/15 text-red-400 border border-red-500/30">
              {statusCounts.critical} Critical
            </span>
            <span className="px-2.5 py-1 rounded bg-gray-700/80 text-gray-300 border border-gray-600">
              {activeSensors.length} sensors
            </span>
          </div>

          <button
            onClick={() => setLive((v) => !v)}
            className={`px-5 py-2 rounded-lg font-semibold transition-all ${
              live ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            {live ? '⏸ PAUSE' : '▶ LIVE'}
          </button>
          <div className={`flex items-center gap-2 ${live ? 'text-green-400' : 'text-gray-500'}`}>
            <div className={`w-2.5 h-2.5 rounded-full ${live ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
            <span className="font-mono text-xs">{live ? 'LIVE' : 'PAUSED'}</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-gray-800 rounded-lg px-4 py-3 mb-4 border border-cyan-500/30 flex flex-col lg:flex-row lg:items-center gap-4 flex-wrap">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-wider text-gray-500">Rig Mode</span>
          <SegmentedControl<RigMode>
            ariaLabel="Rig mode"
            value={rigMode}
            onChange={setRigMode}
            options={[
              { value: 'drilling', label: 'Drilling' },
              { value: 'workover', label: 'Workover / تعمیرات' },
            ]}
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-wider text-gray-500">HP Class</span>
          <SegmentedControl<HpClass>
            ariaLabel="HP class"
            value={hpClass}
            onChange={setHpClass}
            options={HP_CLASSES.map((hp) => ({ value: hp, label: `${hp} HP` }))}
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-wider text-gray-500">Location</span>
          <SegmentedControl<LocationFilter>
            ariaLabel="Sensor location"
            value={locationFilter}
            onChange={setLocationFilter}
            options={[
              { value: 'all', label: `All (${activeSensors.length})` },
              { value: 'surface', label: `Surface (${surfaceCount})` },
              { value: 'downhole', label: `Downhole (${downholeCount})` },
            ]}
          />
        </div>

        <div className="lg:ml-auto flex flex-wrap items-center gap-4 text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <span className="inline-block w-8 h-2 rounded bg-cyan-500/30 border border-cyan-400/50" />
            <span>Normal band</span>
          </div>
          <div className="text-gray-500">
            Catalog: {SENSOR_CATALOG.length} defs · click a card for detail trend
          </div>
        </div>
      </div>

      {/* Grouped sensor grids */}
      <div className="space-y-8 mb-6">
        {grouped.map(({ category, sensors }) => {
          const label = CATEGORY_LABELS[category] ?? { en: category, fa: category }
          const loc = sensors[0]?.location
          return (
            <section key={category}>
              <div className="flex items-baseline gap-3 mb-3 border-b border-gray-700/80 pb-2">
                <h2 className="text-lg font-bold text-cyan-400">{label.en}</h2>
                <span className="text-xs text-gray-500">{label.fa}</span>
                <span
                  className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border ${
                    loc === 'downhole'
                      ? 'text-violet-300 border-violet-500/40 bg-violet-500/10'
                      : 'text-sky-300 border-sky-500/40 bg-sky-500/10'
                  }`}
                >
                  {loc === 'downhole' ? 'Downhole' : 'Surface'}
                </span>
                <span className="text-xs text-gray-600 font-mono">{sensors.length}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
                {sensors.map((sensor) => (
                  <SensorStatusCard
                    key={sensor.id}
                    sensor={sensor}
                    value={values[sensor.id] ?? sensor.initial}
                    history={history}
                    selected={selectedSensor?.id === sensor.id}
                    onSelect={() => setSelectedId(sensor.id)}
                  />
                ))}
              </div>
            </section>
          )
        })}

        {grouped.length === 0 && (
          <div className="text-center text-gray-500 py-16 border border-dashed border-gray-700 rounded-lg">
            No sensors for this mode / HP / location filter.
          </div>
        )}
      </div>

      {/* Detail trend */}
      {selectedSensor && (
        <div className="bg-gray-800 rounded-lg p-6 border border-cyan-500/30">
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-cyan-400 mb-1">
                {selectedSensor.name.toUpperCase()} — TREND WITH NORMAL BAND
              </h2>
              <p className="text-gray-400 text-sm">
                {selectedSensor.equipment} ·{' '}
                {selectedSensor.location === 'surface' ? 'Surface / روی چاهی' : 'Downhole / درون چاهی'} ·
                Normal {formatValue(selectedSensor.min, selectedSensor.decimals)} –{' '}
                {formatValue(selectedSensor.max, selectedSensor.decimals)} {selectedSensor.unit}
              </p>
            </div>
            <div className={`text-right ${STATUS_STYLES[detailStatus].text}`}>
              <div className="text-2xl font-mono font-bold">
                {formatValue(values[selectedSensor.id] ?? selectedSensor.initial, selectedSensor.decimals)}
              </div>
              <div className="text-xs text-gray-400">{selectedSensor.unit}</div>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={detailSpark} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="t" stroke="#9CA3AF" tick={{ fontSize: 11 }} />
              <YAxis
                domain={[selectedSensor.scaleMin, selectedSensor.scaleMax]}
                stroke="#9CA3AF"
                tick={{ fontSize: 11 }}
                width={64}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #06B6D4' }}
                labelStyle={{ color: '#06B6D4' }}
                formatter={(v: number) => [
                  `${formatValue(v, selectedSensor.decimals)} ${selectedSensor.unit}`,
                  selectedSensor.name,
                ]}
              />
              <ReferenceArea
                y1={selectedSensor.min}
                y2={selectedSensor.max}
                fill="#06B6D4"
                fillOpacity={0.12}
                ifOverflow="extendDomain"
              />
              <ReferenceLine
                y={selectedSensor.min}
                stroke="#06B6D4"
                strokeDasharray="4 4"
                label={{ value: 'Min', fill: '#67E8F9', fontSize: 11, position: 'insideTopLeft' }}
              />
              <ReferenceLine
                y={selectedSensor.max}
                stroke="#06B6D4"
                strokeDasharray="4 4"
                label={{ value: 'Max', fill: '#67E8F9', fontSize: 11, position: 'insideBottomLeft' }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#22D3EE"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
