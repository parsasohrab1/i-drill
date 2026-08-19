import { useEffect, useState } from 'react'
import { AlertCircle, Radio } from 'lucide-react'
import { useWebSocket } from '@/hooks/useWebSocket'
import { useAuth } from '@/context/AuthContext'

// Every raw field the live SCADA/PLC feed reports, before any of the
// dashboard's AI/ML layer (RUL, anomaly detection, RL optimization,
// formatted per-equipment cards) is applied to it. This is intentionally
// a flat, unfiltered table, not curated widgets - other pages (Real-Time
// Monitoring, LWD/MWD, Equipment Monitoring) already present the
// processed/curated view of the same underlying stream.
const FIELD_GROUPS: Array<{ title: string; fields: Array<{ key: string; label: string; unit?: string }> }> = [
  {
    title: 'Drilling Parameters',
    fields: [
      { key: 'depth', label: 'Depth', unit: 'ft' },
      { key: 'wob', label: 'Weight on Bit', unit: 'klbs' },
      { key: 'rpm', label: 'RPM', unit: 'rpm' },
      { key: 'torque', label: 'Torque', unit: 'ft-lbs' },
      { key: 'rop', label: 'Rate of Penetration', unit: 'ft/hr' },
    ],
  },
  {
    title: 'Mud System',
    fields: [
      { key: 'mud_flow_rate', label: 'Mud Flow Rate', unit: 'gpm' },
      { key: 'mud_pressure', label: 'Mud Pressure', unit: 'psi' },
      { key: 'mud_temperature', label: 'Mud Temperature', unit: '°C' },
      { key: 'mud_density', label: 'Mud Density', unit: 'kg/m3' },
      { key: 'mud_viscosity', label: 'Mud Viscosity', unit: 'cP' },
      { key: 'mud_ph', label: 'Mud pH', unit: '' },
    ],
  },
  {
    title: 'Formation (LWD/MWD)',
    fields: [
      { key: 'gamma_ray', label: 'Gamma Ray', unit: 'API' },
      { key: 'resistivity', label: 'Resistivity', unit: 'ohm-m' },
      { key: 'density', label: 'Formation Density', unit: 'g/cm3' },
      { key: 'porosity', label: 'Porosity', unit: '%' },
    ],
  },
  {
    title: 'Equipment / Power',
    fields: [
      { key: 'pump_status', label: 'Pump Status', unit: '' },
      { key: 'power_consumption', label: 'Power Consumption', unit: 'kW' },
      { key: 'vibration_level', label: 'Vibration', unit: 'g' },
      { key: 'bit_temperature', label: 'Bit Temperature', unit: '°C' },
      { key: 'motor_temperature', label: 'Motor Temperature', unit: '°C' },
      { key: 'hook_load', label: 'Hook Load', unit: 'lbs' },
      { key: 'block_position', label: 'Block Position', unit: 'ft' },
    ],
  },
  {
    title: 'Status / Diagnostics',
    fields: [
      { key: 'maintenance_flag', label: 'Maintenance Flag', unit: '' },
      { key: 'failure_type', label: 'Failure Type', unit: '' },
      { key: 'status', label: 'Overall Status', unit: '' },
      { key: 'source', label: 'Data Source', unit: '' },
    ],
  },
]

export default function ScadaRawData() {
  const rigId = 'RIG_01'
  const [raw, setRaw] = useState<Record<string, any>>({})
  const [lastUpdate, setLastUpdate] = useState<string | null>(null)

  const wsBaseUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8001/api/v1'
  const { token } = useAuth()
  const { data: wsData, isConnected } = useWebSocket(`${wsBaseUrl}/sensor-data/ws/${rigId}`, { token })

  useEffect(() => {
    if (!wsData || wsData.message_type !== 'sensor_data') return
    setRaw(wsData.data || {})
    setLastUpdate(new Date().toISOString())
  }, [wsData])

  const isSimulated = raw.source === 'mock'

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Raw SCADA/PLC Data</h1>
          <p className="text-slate-500 dark:text-slate-300">
            The complete, unfiltered field-instrumentation feed for {rigId} - exactly as it comes off the
            simulated SCADA/PLC layer, before any prediction, optimization, or equipment-status intelligence is
            applied to it.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-2">
          <Radio className={`w-4 h-4 ${isConnected ? 'text-green-500' : 'text-red-500'}`} />
          <span className="text-sm text-slate-600 dark:text-slate-300">
            {isConnected ? 'Live feed connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      {isSimulated && (
        <div className="flex items-center gap-3 rounded-xl border-2 border-dashed border-amber-500 bg-amber-50 dark:bg-amber-900/20 px-4 py-3">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
          <p className="text-sm text-amber-800 dark:text-amber-200">
            <span className="font-bold uppercase tracking-wide">Simulated data</span> — no live field feed right
            now; values below are randomly generated.
          </p>
        </div>
      )}

      {Object.keys(raw).length === 0 ? (
        <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 px-6 py-8 text-center text-slate-500 dark:text-slate-400">
          Waiting for the first data frame...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {FIELD_GROUPS.map((group) => (
            <div key={group.title} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-3">
                {group.title}
              </h3>
              <table className="w-full text-sm">
                <tbody>
                  {group.fields.map(({ key, label, unit }) => {
                    const value = raw[key]
                    const display =
                      value === undefined || value === null
                        ? '—'
                        : typeof value === 'number'
                        ? value.toFixed(2)
                        : String(value)
                    return (
                      <tr key={key} className="border-b border-slate-100 dark:border-slate-800 last:border-0">
                        <td className="py-2 text-slate-600 dark:text-slate-300">{label}</td>
                        <td className="py-2 text-end font-mono font-semibold">
                          {display} {unit && value !== undefined ? unit : ''}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">About this page</h3>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          This is the same underlying sensor stream every other page in the dashboard reads from - it's shown
          here raw and complete instead of curated into gauges or per-equipment cards, for engineers who need
          to see exactly what the field instrumentation is reporting.
          {lastUpdate && <> Last frame received: {new Date(lastUpdate).toLocaleTimeString()}.</>}
        </p>
      </div>
    </div>
  )
}
