import { useEffect, useMemo, useState } from 'react'
import { Radio, Compass, Activity, Thermometer, Database, Signal } from 'lucide-react'
import { Card } from '@/components/UI'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

type TelemetryPoint = {
  depth: number
  gamma_ray: number
  resistivity: number
  density: number
  porosity: number
  neutron_porosity: number
  sonic: number
  caliper: number
  temperature_lwd: number
}

const MWD_PARAMS = [
  { key: 'inc', label: 'Inclination', value: '28.4°', unit: 'deg', group: 'Directional' },
  { key: 'azi', label: 'Azimuth', value: '142.7°', unit: 'deg', group: 'Directional' },
  { key: 'tvd', label: 'TVD', value: '3,180', unit: 'm', group: 'Directional' },
  { key: 'md', label: 'MD', value: '3,245', unit: 'm', group: 'Directional' },
  { key: 'dls', label: 'Dogleg Severity', value: '1.8', unit: '°/30m', group: 'Directional' },
  { key: 'toolface', label: 'Toolface (Mag)', value: '215°', unit: 'deg', group: 'Directional' },
  { key: 'gtf', label: 'Gravity Toolface', value: '198°', unit: 'deg', group: 'Directional' },
  { key: 'mtf', label: 'Magnetic Toolface', value: '215°', unit: 'deg', group: 'Directional' },
  { key: 'survey_age', label: 'Last Survey Age', value: '12', unit: 'min', group: 'Directional' },
  { key: 'bit_to_sensor', label: 'Bit to Sensor', value: '14.2', unit: 'm', group: 'Directional' },
  { key: 'rpm_downhole', label: 'Downhole RPM', value: '148', unit: 'rpm', group: 'Dynamics' },
  { key: 'stick_slip', label: 'Stick-Slip Index', value: '0.28', unit: '-', group: 'Dynamics' },
  { key: 'shock_level', label: 'Shock Level', value: '2', unit: 'level', group: 'Dynamics' },
  { key: 'vibration_lat', label: 'Lateral Vibration', value: '3.1', unit: 'g', group: 'Dynamics' },
  { key: 'vibration_axial', label: 'Axial Vibration', value: '1.4', unit: 'g', group: 'Dynamics' },
  { key: 'vibration_tors', label: 'Torsional Vibration', value: '2.2', unit: 'g', group: 'Dynamics' },
  { key: 'downhole_temp', label: 'MWD Temperature', value: '118', unit: '°C', group: 'Dynamics' },
  { key: 'downhole_pressure', label: 'Annular Pressure (APWD)', value: '5,820', unit: 'psi', group: 'Dynamics' },
  { key: 'ecd_apwd', label: 'ECD from APWD', value: '12.82', unit: 'ppg', group: 'Dynamics' },
  { key: 'pulse_quality', label: 'Telemetry Quality', value: '92', unit: '%', group: 'Telemetry' },
  { key: 'data_rate', label: 'Data Rate', value: '3.5', unit: 'bps', group: 'Telemetry' },
  { key: 'signal_noise', label: 'SNR', value: '18.4', unit: 'dB', group: 'Telemetry' },
  { key: 'decoding', label: 'Decode Status', value: 'Good', unit: '', group: 'Telemetry' },
  { key: 'battery', label: 'Battery Remaining', value: '64', unit: '%', group: 'Telemetry' },
  { key: 'tool_status', label: 'Tool Status', value: 'Active', unit: '', group: 'Telemetry' },
]

const LWD_PARAMS = [
  { key: 'gamma_ray', label: 'Gamma Ray', value: '86', unit: 'API', group: 'Nuclear' },
  { key: 'resistivity_shallow', label: 'Resistivity Shallow', value: '12.4', unit: 'ohm·m', group: 'Resistivity' },
  { key: 'resistivity_medium', label: 'Resistivity Medium', value: '18.7', unit: 'ohm·m', group: 'Resistivity' },
  { key: 'resistivity_deep', label: 'Resistivity Deep', value: '24.1', unit: 'ohm·m', group: 'Resistivity' },
  { key: 'density', label: 'Bulk Density (RHOB)', value: '2.48', unit: 'g/cc', group: 'Nuclear' },
  { key: 'pef', label: 'Photoelectric Factor', value: '4.8', unit: 'b/e', group: 'Nuclear' },
  { key: 'porosity', label: 'Density Porosity', value: '14.2', unit: '%', group: 'Porosity' },
  { key: 'neutron_porosity', label: 'Neutron Porosity (NPHI)', value: '16.8', unit: '%', group: 'Porosity' },
  { key: 'sonic_dtc', label: 'Sonic Δtc', value: '78', unit: 'μs/ft', group: 'Acoustic' },
  { key: 'sonic_dts', label: 'Sonic Δts', value: '142', unit: 'μs/ft', group: 'Acoustic' },
  { key: 'caliper', label: 'Caliper', value: '8.62', unit: 'in', group: 'Geometry' },
  { key: 'bit_size', label: 'Bit Size', value: '8.50', unit: 'in', group: 'Geometry' },
  { key: 'temperature_lwd', label: 'LWD Temperature', value: '121', unit: '°C', group: 'Environment' },
  { key: 'image_coverage', label: 'Image Coverage', value: '96', unit: '%', group: 'Imaging' },
  { key: 'formation_dip', label: 'Formation Dip', value: '6.5', unit: 'deg', group: 'Imaging' },
  { key: 'azimuthal_density', label: 'Azimuthal Density', value: 'Enabled', unit: '', group: 'Imaging' },
]

function buildTelemetrySeries(): TelemetryPoint[] {
  const start = 3180
  return Array.from({ length: 24 }, (_, i) => {
    const depth = start + i * 3
    return {
      depth,
      gamma_ray: Number((70 + Math.sin(i / 2.2) * 25 + (i % 5)).toFixed(1)),
      resistivity: Number((15 + Math.cos(i / 2.5) * 8 + i * 0.15).toFixed(2)),
      density: Number((2.35 + Math.sin(i / 3) * 0.12).toFixed(3)),
      porosity: Number((18 - Math.sin(i / 2.8) * 4).toFixed(1)),
      neutron_porosity: Number((19 - Math.cos(i / 2.6) * 3.5).toFixed(1)),
      sonic: Number((70 + Math.sin(i / 2) * 10).toFixed(1)),
      caliper: Number((8.5 + Math.abs(Math.sin(i / 4)) * 0.35).toFixed(2)),
      temperature_lwd: Number((110 + i * 0.45).toFixed(1)),
    }
  })
}

function ParamGrid({
  title,
  icon: Icon,
  items,
}: {
  title: string
  icon: typeof Radio
  items: typeof MWD_PARAMS
}) {
  const groups = useMemo(() => {
    const map = new Map<string, typeof items>()
    items.forEach((item) => {
      const list = map.get(item.group) || []
      list.push(item)
      map.set(item.group, list)
    })
    return Array.from(map.entries())
  }, [items])

  return (
    <Card padding="md">
      <Card.Header
        title={
          <div className="flex items-center gap-2">
            <Icon className="w-5 h-5 text-cyan-500" />
            {title}
          </div>
        }
      />
      <Card.Content>
        <div className="space-y-5">
          {groups.map(([group, rows]) => (
            <div key={group}>
              <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">{group}</div>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2">
                {rows.map((row) => (
                  <div
                    key={row.key}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2"
                  >
                    <div className="text-[11px] text-slate-500">{row.label}</div>
                    <div className="text-lg font-semibold mt-0.5">
                      {row.value}
                      {row.unit ? <span className="text-xs text-slate-500 ml-1">{row.unit}</span> : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card.Content>
    </Card>
  )
}

export default function MwdLwd() {
  const [rigId, setRigId] = useState('RIG_01')
  const [live, setLive] = useState(true)
  const [series, setSeries] = useState(buildTelemetrySeries)

  useEffect(() => {
    if (!live) return
    const id = window.setInterval(() => {
      setSeries((prev) => {
        const last = prev[prev.length - 1]
        const nextDepth = last.depth + 1
        const i = prev.length
        const point: TelemetryPoint = {
          depth: nextDepth,
          gamma_ray: Number((70 + Math.sin(i / 2.2) * 25 + (i % 5) * 0.4).toFixed(1)),
          resistivity: Number((15 + Math.cos(i / 2.5) * 8 + 0.1).toFixed(2)),
          density: Number((2.35 + Math.sin(i / 3) * 0.12).toFixed(3)),
          porosity: Number((18 - Math.sin(i / 2.8) * 4).toFixed(1)),
          neutron_porosity: Number((19 - Math.cos(i / 2.6) * 3.5).toFixed(1)),
          sonic: Number((70 + Math.sin(i / 2) * 10).toFixed(1)),
          caliper: Number((8.5 + Math.abs(Math.sin(i / 4)) * 0.35).toFixed(2)),
          temperature_lwd: Number((last.temperature_lwd + 0.05).toFixed(1)),
        }
        return [...prev.slice(-30), point]
      })
    }, 2000)
    return () => window.clearInterval(id)
  }, [live])

  const latest = series[series.length - 1]

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Radio className="w-8 h-8 text-cyan-500" />
            MWD / LWD
          </h1>
          <p className="text-slate-500 dark:text-slate-300 mt-1">
            پارامترهای جهت‌یابی، دینامیک، تله‌متری و لاگ حین حفاری
          </p>
        </div>
        <div className="flex items-end gap-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Rig</label>
            <select
              value={rigId}
              onChange={(e) => setRigId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="RIG_01">RIG_01</option>
              <option value="RIG_02">RIG_02</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => setLive((v) => !v)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              live ? 'bg-emerald-600 text-white' : 'bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            {live ? 'Live On' : 'Live Off'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card padding="md">
          <div className="flex items-center gap-2 text-xs uppercase text-slate-500">
            <Compass className="w-4 h-4" /> Inclination / Azimuth
          </div>
          <div className="text-2xl font-bold mt-1">28.4° / 142.7°</div>
        </Card>
        <Card padding="md">
          <div className="flex items-center gap-2 text-xs uppercase text-slate-500">
            <Activity className="w-4 h-4" /> Gamma Ray
          </div>
          <div className="text-2xl font-bold mt-1">{latest.gamma_ray} API</div>
        </Card>
        <Card padding="md">
          <div className="flex items-center gap-2 text-xs uppercase text-slate-500">
            <Database className="w-4 h-4" /> Resistivity Deep
          </div>
          <div className="text-2xl font-bold mt-1">{latest.resistivity} ohm·m</div>
        </Card>
        <Card padding="md">
          <div className="flex items-center gap-2 text-xs uppercase text-slate-500">
            <Signal className="w-4 h-4" /> Telemetry Quality
          </div>
          <div className="text-2xl font-bold mt-1 text-emerald-500">92%</div>
        </Card>
      </div>

      <ParamGrid title="MWD Parameters" icon={Compass} items={MWD_PARAMS} />
      <ParamGrid title="LWD Parameters" icon={Radio} items={LWD_PARAMS} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card padding="md">
          <Card.Header title="Gamma Ray & Resistivity vs Depth" />
          <Card.Content>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-300 dark:stroke-slate-700" />
                  <XAxis dataKey="depth" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="gamma_ray" stroke="#f59e0b" strokeWidth={2} dot={false} name="GR (API)" />
                  <Line yAxisId="right" type="monotone" dataKey="resistivity" stroke="#10b981" strokeWidth={2} dot={false} name="Res (ohm·m)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card.Content>
        </Card>

        <Card padding="md">
          <Card.Header
            title={
              <div className="flex items-center gap-2">
                <Thermometer className="w-5 h-5 text-cyan-500" />
                Density / Porosity / Caliper
              </div>
            }
          />
          <Card.Content>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-300 dark:stroke-slate-700" />
                  <XAxis dataKey="depth" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="density" stroke="#3b82f6" strokeWidth={2} dot={false} name="RHOB" />
                  <Line type="monotone" dataKey="porosity" stroke="#a855f7" strokeWidth={2} dot={false} name="DPHI %" />
                  <Line type="monotone" dataKey="neutron_porosity" stroke="#ec4899" strokeWidth={2} dot={false} name="NPHI %" />
                  <Line type="monotone" dataKey="caliper" stroke="#f97316" strokeWidth={2} dot={false} name="Caliper" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card.Content>
        </Card>
      </div>
    </div>
  )
}
