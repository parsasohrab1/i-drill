import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, AlertTriangle, Radio, Sparkles } from 'lucide-react'
import { useWebSocket } from '@/hooks/useWebSocket'
import { useAuth } from '@/context/AuthContext'
import { equipmentApi } from '@/services/api'
import {
  FIELD_RANGES,
  FIELD_TO_COMPONENT,
  getFieldStatus,
  STATUS_DOT_CLASS,
  STATUS_TEXT_CLASS,
  type FieldStatus,
} from '@/utils/sensorIntelligence'

// Every raw field the live SCADA/PLC feed reports. Each numeric field is
// additionally run through the same rule-based range check and, where a
// monitored component exists, cross-referenced with that component's real
// Isolation Forest anomaly result / RUL prediction (the same data the
// Equipment Monitoring page shows) - so this page is the raw feed *plus*
// the AI/ML layer applied to it, not a second unprocessed copy of it.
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

const STATUS_LABEL: Record<FieldStatus, string> = {
  normal: 'Normal',
  warning: 'Out of range',
  critical: 'Critical',
  unknown: 'No range check',
}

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

  const { data: equipmentStatusResp } = useQuery({
    queryKey: ['equipment-status', rigId],
    queryFn: () => equipmentApi.getStatus(rigId).then((res) => res.data),
    refetchInterval: 15000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  const componentData: Record<string, any> = useMemo(() => {
    const map: Record<string, any> = {}
    for (const c of equipmentStatusResp?.components || []) {
      map[c.component] = c
    }
    return map
  }, [equipmentStatusResp])

  const isSimulated = raw.source === 'mock'

  const fieldVerdicts = useMemo(() => {
    const verdicts: Record<string, FieldStatus> = {}
    for (const group of FIELD_GROUPS) {
      for (const { key } of group.fields) {
        const value = raw[key]
        verdicts[key] = getFieldStatus(typeof value === 'number' ? value : undefined, FIELD_RANGES[key])
      }
    }
    if (raw.maintenance_flag === 1) verdicts.maintenance_flag = 'critical'
    if (raw.failure_type && raw.failure_type !== 'none') verdicts.failure_type = 'critical'
    return verdicts
  }, [raw])

  const summary = useMemo(() => {
    const counts = { normal: 0, warning: 0, critical: 0, unknown: 0 }
    Object.values(fieldVerdicts).forEach((s) => counts[s]++)
    const anomalyCount = Object.values(componentData).filter((c: any) => c.latest_anomaly).length
    return { ...counts, anomalyCount }
  }, [fieldVerdicts, componentData])

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Raw SCADA/PLC Data</h1>
          <p className="text-slate-500 dark:text-slate-300">
            The complete field-instrumentation feed for {rigId}, with the AI/ML layer applied inline: every
            numeric field carries a rule-based normal-range verdict, and fields tied to a monitored component are
            cross-referenced with its live anomaly-detection and RUL result.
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

      {Object.keys(raw).length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-cyan-500" />
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Intelligence summary</h3>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="flex items-center gap-1.5"><span className={`w-2.5 h-2.5 rounded-full ${STATUS_DOT_CLASS.normal}`} /> {summary.normal} normal</span>
            <span className="flex items-center gap-1.5"><span className={`w-2.5 h-2.5 rounded-full ${STATUS_DOT_CLASS.warning}`} /> {summary.warning} out of range</span>
            <span className="flex items-center gap-1.5"><span className={`w-2.5 h-2.5 rounded-full ${STATUS_DOT_CLASS.critical}`} /> {summary.critical} critical</span>
            <span className="flex items-center gap-1.5"><span className={`w-2.5 h-2.5 rounded-full ${STATUS_DOT_CLASS.unknown}`} /> {summary.unknown} no range check</span>
            <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5" /> {summary.anomalyCount} component(s) with an active anomaly
            </span>
          </div>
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
                    const verdict = fieldVerdicts[key] || 'unknown'
                    const component = FIELD_TO_COMPONENT[key]
                    const compInfo = component ? componentData[component] : undefined
                    return (
                      <tr key={key} className="border-b border-slate-100 dark:border-slate-800 last:border-0 align-top">
                        <td className="py-2 text-slate-600 dark:text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${STATUS_DOT_CLASS[verdict]}`} title={STATUS_LABEL[verdict]} />
                            {label}
                          </div>
                          {compInfo?.latest_anomaly && (
                            <div className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                              Anomaly (score {compInfo.latest_anomaly.anomaly_score?.toFixed?.(2)})
                            </div>
                          )}
                          {compInfo?.rul && (
                            <div className="text-xs text-slate-400 mt-0.5">
                              RUL: {compInfo.rul.predicted_rul?.toFixed(0)}h ({compInfo.rul.severity})
                              {compInfo.rul.is_heuristic && ' · trend estimate'}
                            </div>
                          )}
                        </td>
                        <td className="py-2 text-end">
                          <div className={`font-mono font-semibold ${STATUS_TEXT_CLASS[verdict]}`}>
                            {display} {unit && value !== undefined ? unit : ''}
                          </div>
                          <div className="text-xs text-slate-400">{STATUS_LABEL[verdict]}</div>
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
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">About the intelligence on this page</h3>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Every numeric field is checked against its known engineering normal-operating range (the same
          thresholds used on the Equipment Monitoring cards) to produce the Normal / Out of range / Critical
          verdict shown next to it. Fields that belong to a monitored component are additionally annotated with
          that component's real Isolation Forest anomaly result and RUL prediction when available - nothing here
          is a fabricated score; a field with no known range or no model output is marked "no range check" /
          left blank instead.
          {lastUpdate && <> Last frame received: {new Date(lastUpdate).toLocaleTimeString()}.</>}
        </p>
      </div>
    </div>
  )
}
