import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  CheckCircle2,
  Bot,
  User,
  Gauge,
  Waves,
  Disc3,
  Anchor,
  Layers,
  ShieldAlert,
  Droplets,
  Zap,
  Cog,
} from 'lucide-react'
import { useWebSocket } from '@/hooks/useWebSocket'
import { useAuth } from '@/context/AuthContext'
import { equipmentApi } from '@/services/api'
import { useChangeManager } from '@/components/ChangeManagement/ChangeManager'

type EquipmentStatus = 'normal' | 'warning' | 'critical' | 'unknown'

interface EquipmentDef {
  id: string
  label: string
  icon: typeof Gauge
  /** Live sensor field(s) this equipment's status is derived from. */
  readingKey: string
  readingLabel: string
  unit: string
  range: { min: number; max: number }
  /** True when the reading is a shared rig-level sensor reused as the best
   * available proxy, not a dedicated per-equipment sensor. */
  isProxyReading?: boolean
}

const EQUIPMENT: EquipmentDef[] = [
  { id: 'mud_pump', label: 'Mud Pump', icon: Droplets, readingKey: 'mud_pressure', readingLabel: 'Discharge Pressure', unit: 'psi', range: { min: 2500, max: 3200 } },
  { id: 'top_drive', label: 'Top Drive', icon: Disc3, readingKey: 'motor_temperature', readingLabel: 'Motor Temperature', unit: '°C', range: { min: 60, max: 100 } },
  { id: 'rotary_table', label: 'Rotary Table', icon: Disc3, readingKey: 'rpm', readingLabel: 'RPM', unit: 'rpm', range: { min: 60, max: 200 } },
  { id: 'drawworks', label: 'Drawworks', icon: Anchor, readingKey: 'hook_load', readingLabel: 'Hook Load', unit: 'lbs', range: { min: 100000, max: 140000 } },
  { id: 'shale_shaker', label: 'Shale Shaker', icon: Waves, readingKey: 'vibration_level', readingLabel: 'Vibration', unit: 'g', range: { min: 0, max: 3.5 }, isProxyReading: true },
  { id: 'crown_block', label: 'Crown Block', icon: Layers, readingKey: 'block_position', readingLabel: 'Block Position', unit: 'ft', range: { min: 0, max: 200 }, isProxyReading: true },
  { id: 'bop', label: 'BOP', icon: ShieldAlert, readingKey: 'status', readingLabel: 'Status', unit: '', range: { min: 0, max: 0 } },
  { id: 'mud_system', label: 'Mud System', icon: Droplets, readingKey: 'mud_flow_rate', readingLabel: 'Flow Rate', unit: 'gpm', range: { min: 600, max: 700 } },
  { id: 'power_system', label: 'Power System', icon: Zap, readingKey: 'power_consumption', readingLabel: 'Power Draw', unit: 'kW', range: { min: 100, max: 300 } },
  { id: 'drill_bit', label: 'Drill Bit', icon: Cog, readingKey: 'bit_temperature', readingLabel: 'Bit Temperature', unit: '°C', range: { min: 80, max: 130 } },
]

function getStatus(value: number | undefined, range: { min: number; max: number }): EquipmentStatus {
  if (value === undefined || value === null || Number.isNaN(value)) return 'unknown'
  if (range.min === 0 && range.max === 0) return 'normal'
  const mid = (range.min + range.max) / 2
  const half = (range.max - range.min) / 2 || 1
  const deviation = Math.abs(value - mid) / half
  if (deviation > 1.3) return 'critical'
  if (deviation > 1 || value < range.min || value > range.max) return 'warning'
  return 'normal'
}

const STATUS_STYLES: Record<EquipmentStatus, string> = {
  normal: 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-900/10',
  warning: 'border-amber-500/50 bg-amber-50 dark:bg-amber-900/10',
  critical: 'border-red-500/50 bg-red-50 dark:bg-red-900/10',
  unknown: 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40',
}

const STATUS_LABEL: Record<EquipmentStatus, string> = {
  normal: 'Normal',
  warning: 'Out of range',
  critical: 'Critical',
  unknown: 'No data',
}

const RUL_TIER_LABEL: Record<string, string> = {
  critical: 'Replace immediately (<24h)',
  high: 'Replace within 3 days',
  medium: 'Replace within 2 weeks',
  low: 'Replace within 30 days',
  normal: 'Healthy',
}

export default function EquipmentMonitoring() {
  const rigId = 'RIG_01'
  const [liveReadings, setLiveReadings] = useState<Record<string, number>>({})
  const [mudPumpBActive, setMudPumpBActive] = useState(false)
  const [simulateFailure, setSimulateFailure] = useState(false)
  const [autoDrillEnabled, setAutoDrillEnabled] = useState(false)
  const { createChange, changes, setAutoExecutionEnabled } = useChangeManager(rigId)

  const wsBaseUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8001/api/v1'
  const { token } = useAuth()
  const { data: wsData } = useWebSocket(`${wsBaseUrl}/sensor-data/ws/${rigId}`, { token })

  useEffect(() => {
    if (!wsData || wsData.message_type !== 'sensor_data') return
    const payload = wsData.data || {}
    setLiveReadings(payload)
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

  // Mud Pump A discharge pressure driven by the live feed; treated as
  // "failed" once its reading goes critical, or via the manual test button.
  const pumpAValue = liveReadings.mud_pressure
  const pumpAStatus = getStatus(pumpAValue, EQUIPMENT[0].range)
  const pumpAFailed = simulateFailure || pumpAStatus === 'critical'

  useEffect(() => {
    if (!pumpAFailed || mudPumpBActive) return
    createChange({
      type: 'maintenance',
      component: 'Mud Pump A',
      parameter: 'Standby Mud Pump B',
      currentValue: 'OFF',
      newValue: 'ON',
      reason: 'Mud Pump A reading is out of normal operating range - switching to the standby pump to keep circulation running.',
      priority: 'critical',
      autoExecute: true,
    })
    if (autoDrillEnabled) {
      setMudPumpBActive(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pumpAFailed])

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Equipment Monitoring</h1>
        <p className="text-slate-500 dark:text-slate-300">
          Live sensor readings, normal-range status, and RUL for every monitored piece of rig-top equipment on {rigId}.
        </p>
      </div>

      {/* Auto-drill toggle */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-xl ${autoDrillEnabled ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-700'}`}>
              {autoDrillEnabled ? <Bot className="w-6 h-6 text-white" /> : <User className="w-6 h-6 text-slate-600 dark:text-slate-300" />}
            </div>
            <div>
              <h3 className="text-lg font-semibold">Auto-Drill Mode (Smart Failover)</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {autoDrillEnabled
                  ? 'On equipment failure, standby equipment switches on automatically.'
                  : 'On equipment failure, a switch to standby is recommended but needs manual approval.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSimulateFailure((v) => !v)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
                simulateFailure
                  ? 'bg-red-500 text-white border-red-500'
                  : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
              }`}
            >
              {simulateFailure ? 'Clear Simulated Pump A Failure' : 'Simulate Pump A Failure'}
            </button>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={autoDrillEnabled}
                onChange={(e) => {
                  setAutoDrillEnabled(e.target.checked)
                  setAutoExecutionEnabled(e.target.checked)
                }}
                className="sr-only peer"
              />
              <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all dark:border-slate-600 peer-checked:bg-cyan-500" />
            </label>
          </div>
        </div>
      </div>

      {/* Mud Pump redundancy pair */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className={`rounded-2xl border-2 p-6 ${pumpAFailed ? 'border-red-500 bg-red-50 dark:bg-red-900/10' : 'border-emerald-500/40 bg-white dark:bg-slate-900'}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="font-semibold flex items-center gap-2">
              <Droplets className="w-5 h-5 text-cyan-500" /> Mud Pump A (Primary)
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${pumpAFailed ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white'}`}>
              {pumpAFailed ? 'FAILED' : 'RUNNING'}
            </span>
          </div>
          <div className="text-2xl font-bold">{pumpAValue !== undefined ? `${pumpAValue.toFixed(0)} psi` : '--'}</div>
          <div className="text-xs text-slate-400 mt-1">normal range: 2500–3200 psi</div>
        </div>

        <div className={`rounded-2xl border-2 p-6 ${mudPumpBActive ? 'border-emerald-500/40 bg-white dark:bg-slate-900' : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40'}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="font-semibold flex items-center gap-2">
              <Droplets className="w-5 h-5 text-slate-400" /> Mud Pump B (Standby)
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${mudPumpBActive ? 'bg-emerald-500 text-white' : 'bg-slate-400 text-white'}`}>
              {mudPumpBActive ? 'RUNNING' : 'STANDBY'}
            </span>
          </div>
          <div className="text-2xl font-bold">{mudPumpBActive ? `${(pumpAValue || 2800).toFixed(0)} psi` : '--'}</div>
          <div className="text-xs text-slate-400 mt-1">
            {pumpAFailed && !mudPumpBActive
              ? autoDrillEnabled
                ? 'Switching on automatically...'
                : 'Recommended switch pending manual approval below.'
              : 'Idle backup for Mud Pump A.'}
          </div>
          {pumpAFailed && !mudPumpBActive && !autoDrillEnabled && (
            <button
              onClick={() => setMudPumpBActive(true)}
              className="mt-3 w-full bg-cyan-500 hover:bg-cyan-400 text-white rounded-lg py-2 text-sm font-semibold"
            >
              Approve switch to Pump B
            </button>
          )}
        </div>
      </div>

      {/* Equipment grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {EQUIPMENT.map((eq) => {
          const value = eq.readingKey === 'status' ? undefined : (liveReadings as any)[eq.readingKey]
          const status = eq.id === 'bop' ? 'normal' : getStatus(value, eq.range)
          const rul = componentData[eq.id]?.rul
          const anomaly = componentData[eq.id]?.latest_anomaly
          const Icon = eq.icon

          return (
            <div key={eq.id} className={`rounded-2xl border-2 p-5 ${STATUS_STYLES[status]}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 font-semibold">
                  <Icon className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                  {eq.label}
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-semibold ${
                    status === 'critical'
                      ? 'bg-red-500 text-white'
                      : status === 'warning'
                      ? 'bg-amber-500 text-white'
                      : status === 'normal'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-400 text-white'
                  }`}
                >
                  {STATUS_LABEL[status]}
                </span>
              </div>

              {eq.id !== 'bop' ? (
                <>
                  <div className="text-xl font-bold">
                    {value !== undefined ? `${value.toFixed(1)} ${eq.unit}` : '--'}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {eq.readingLabel} · normal: {eq.range.min}–{eq.range.max} {eq.unit}
                    {eq.isProxyReading && ' (shared rig sensor, no dedicated instrument)'}
                  </div>
                </>
              ) : (
                <div className="text-xs text-slate-400 mt-1">
                  Not sensor-instrumented in this simulation - status reflects operational readiness only.
                </div>
              )}

              {status === 'critical' && eq.id !== 'bop' && (
                <div className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400 mt-2">
                  <AlertTriangle className="w-3.5 h-3.5" /> Reading outside normal range
                </div>
              )}

              {anomaly && (
                <div className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 mt-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Anomaly detected (score {anomaly.anomaly_score?.toFixed?.(2)})
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">RUL</div>
                {rul ? (
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{rul.predicted_rul?.toFixed(0)}h</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          rul.severity === 'critical' || rul.severity === 'high'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                            : rul.severity === 'medium' || rul.severity === 'low'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                        }`}
                      >
                        {RUL_TIER_LABEL[rul.severity] || rul.severity}
                      </span>
                    </div>
                    {rul.is_heuristic && (
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Statistical trend estimate (no trained ML model deployed)
                      </div>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">
                    Unavailable (needs RUL model + sufficient history)
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Change history */}
      {changes.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-cyan-500" /> Change History
          </h3>
          <div className="space-y-2">
            {changes.slice(-10).reverse().map((change) => (
              <div key={change.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg text-sm">
                <div className="flex items-center gap-2">
                  {change.requestedBy === 'ai' ? <Bot className="w-4 h-4 text-cyan-500" /> : <User className="w-4 h-4 text-blue-500" />}
                  <span className="text-slate-700 dark:text-slate-300">
                    {change.component} → {change.parameter}
                  </span>
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      change.status === 'executed'
                        ? 'bg-green-500 text-white'
                        : change.status === 'pending'
                        ? 'bg-amber-500 text-white'
                        : change.status === 'failed'
                        ? 'bg-red-500 text-white'
                        : 'bg-slate-500 text-white'
                    }`}
                  >
                    {change.status}
                  </span>
                </div>
                <div className="text-slate-500 dark:text-slate-400 text-xs">
                  {new Date(change.timestamp).toLocaleTimeString('en-US')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
