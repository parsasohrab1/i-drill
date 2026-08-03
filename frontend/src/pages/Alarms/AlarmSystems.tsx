import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock3,
  Filter,
  Siren,
  Activity,
} from 'lucide-react'
import { Card, Button } from '@/components/UI'
import { maintenanceApi } from '@/services/api'

type AlarmSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info'
type AlarmStatus = 'active' | 'acknowledged' | 'cleared'

type Alarm = {
  id: string
  rig_id: string
  title: string
  message: string
  severity: AlarmSeverity
  status: AlarmStatus
  source: string
  timestamp: string
  parameter?: string
  value?: string
  threshold?: string
}

const MOCK_ALARMS: Alarm[] = [
  {
    id: 'ALM-1001',
    rig_id: 'RIG_01',
    title: 'High Standpipe Pressure',
    message: 'SPP exceeded operating envelope for more than 30 seconds',
    severity: 'critical',
    status: 'active',
    source: 'Mud System',
    parameter: 'SPP',
    value: '3,450 psi',
    threshold: '3,200 psi',
    timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
  },
  {
    id: 'ALM-1002',
    rig_id: 'RIG_01',
    title: 'Bit Temperature Rising',
    message: 'Bit temperature trend above baseline for current formation',
    severity: 'high',
    status: 'active',
    source: 'BHA / Sensors',
    parameter: 'Bit Temp',
    value: '118 °C',
    threshold: '110 °C',
    timestamp: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
  },
  {
    id: 'ALM-1003',
    rig_id: 'RIG_01',
    title: 'Torque Oscillation',
    message: 'Stick-slip indicator elevated — consider RPM/WOB adjustment',
    severity: 'medium',
    status: 'acknowledged',
    source: 'Drilling Dynamics',
    parameter: 'Torque',
    value: '14.8 kft·lb',
    threshold: '13.5 kft·lb',
    timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'ALM-1004',
    rig_id: 'RIG_02',
    title: 'Pit Volume Gain',
    message: 'Active system volume increased beyond trip-tank tolerance',
    severity: 'critical',
    status: 'active',
    source: 'Well Control',
    parameter: 'Pit Gain',
    value: '+4.2 bbl',
    threshold: '+2.0 bbl',
    timestamp: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
  },
  {
    id: 'ALM-1005',
    rig_id: 'RIG_01',
    title: 'Shaker Overload',
    message: 'Shaker #2 amp draw high — check screen condition',
    severity: 'low',
    status: 'active',
    source: 'Solids Control',
    parameter: 'Shaker Amps',
    value: '28 A',
    threshold: '24 A',
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: 'ALM-1006',
    rig_id: 'RIG_01',
    title: 'Sensor Channel Restored',
    message: 'MWD telemetry link recovered after brief dropout',
    severity: 'info',
    status: 'cleared',
    source: 'Telemetry',
    timestamp: new Date(Date.now() - 70 * 60 * 1000).toISOString(),
  },
]

const SEVERITY_STYLES: Record<AlarmSeverity, string> = {
  critical: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200',
  medium: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  low: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
  info: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
}

function mapMaintenanceAlert(alert: any): Alarm {
  return {
    id: String(alert.id ?? alert.alert_id ?? `MA-${Math.random().toString(36).slice(2, 7)}`),
    rig_id: alert.rig_id || 'RIG_01',
    title: alert.alert_type || alert.component || 'Maintenance Alert',
    message: alert.message || 'No details provided',
    severity: (alert.severity || 'medium').toLowerCase() as AlarmSeverity,
    status: alert.resolved ? 'cleared' : alert.acknowledged ? 'acknowledged' : 'active',
    source: alert.component || 'Maintenance',
    timestamp: alert.timestamp || alert.created_at || new Date().toISOString(),
  }
}

export default function AlarmSystems() {
  const [rigId, setRigId] = useState('ALL')
  const [severity, setSeverity] = useState<'all' | AlarmSeverity>('all')
  const [status, setStatus] = useState<'all' | AlarmStatus>('all')
  const [localAlarms, setLocalAlarms] = useState<Alarm[]>(MOCK_ALARMS)
  const [selectedId, setSelectedId] = useState<string | null>(MOCK_ALARMS[0]?.id ?? null)

  const alertsQuery = useQuery({
    queryKey: ['alarm-systems-alerts'],
    queryFn: async () => {
      const res = await maintenanceApi.getAlerts()
      return Array.isArray(res.data) ? res.data.map(mapMaintenanceAlert) : []
    },
    retry: 1,
  })

  const alarms = useMemo(() => {
    const apiAlarms = alertsQuery.data ?? []
    // Prefer live maintenance alerts when available; keep mock for empty DB
    return apiAlarms.length > 0 ? [...apiAlarms, ...localAlarms.filter((a) => a.id.startsWith('ALM-'))] : localAlarms
  }, [alertsQuery.data, localAlarms])

  const filtered = useMemo(() => {
    return alarms
      .filter((a) => (rigId === 'ALL' ? true : a.rig_id === rigId))
      .filter((a) => (severity === 'all' ? true : a.severity === severity))
      .filter((a) => (status === 'all' ? true : a.status === status))
      .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp))
  }, [alarms, rigId, severity, status])

  const selected = filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null

  const stats = useMemo(() => {
    const active = alarms.filter((a) => a.status === 'active')
    return {
      active: active.length,
      critical: active.filter((a) => a.severity === 'critical').length,
      high: active.filter((a) => a.severity === 'high').length,
      acknowledged: alarms.filter((a) => a.status === 'acknowledged').length,
    }
  }, [alarms])

  const updateAlarm = (id: string, next: Partial<Alarm>) => {
    setLocalAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, ...next } : a)))
  }

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BellRing className="w-8 h-8 text-cyan-500" />
            Alarm Systems
          </h1>
          <p className="text-slate-500 dark:text-slate-300 mt-1">
            Live drilling alarms, thresholds, and acknowledgement
          </p>
        </div>
        <div className="text-xs text-slate-500">
          {alertsQuery.isFetching ? 'Syncing maintenance alerts…' : 'Live + simulated alarm feed'}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Active Alarms', value: stats.active, icon: Siren, color: 'text-red-500' },
          { label: 'Critical', value: stats.critical, icon: AlertTriangle, color: 'text-red-600' },
          { label: 'High', value: stats.high, icon: Activity, color: 'text-orange-500' },
          { label: 'Acknowledged', value: stats.acknowledged, icon: CheckCircle2, color: 'text-emerald-500' },
        ].map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.label} padding="md">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500">{card.label}</div>
                  <div className="text-2xl font-bold mt-1">{card.value}</div>
                </div>
                <Icon className={`w-6 h-6 ${card.color}`} />
              </div>
            </Card>
          )
        })}
      </div>

      <Card padding="md">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Rig</label>
            <select
              value={rigId}
              onChange={(e) => setRigId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="ALL">All Rigs</option>
              <option value="RIG_01">RIG_01</option>
              <option value="RIG_02">RIG_02</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as typeof severity)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="all">All</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
              <option value="info">Info</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="cleared">Cleared</option>
            </select>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500 ml-auto">
            <Filter className="w-4 h-4" />
            {filtered.length} shown
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <Card padding="none" className="xl:col-span-3 overflow-hidden">
          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[620px] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No alarms match the current filters.</div>
            ) : (
              filtered.map((alarm) => {
                const active = selected?.id === alarm.id
                return (
                  <button
                    key={alarm.id}
                    type="button"
                    onClick={() => setSelectedId(alarm.id)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      active ? 'bg-cyan-50 dark:bg-cyan-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className={`text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded ${SEVERITY_STYLES[alarm.severity] || SEVERITY_STYLES.info}`}>
                            {alarm.severity}
                          </span>
                          <span className="text-xs text-slate-500">{alarm.rig_id}</span>
                          <span className="text-xs text-slate-400">{alarm.source}</span>
                        </div>
                        <div className="font-semibold truncate">{alarm.title}</div>
                        <div className="text-sm text-slate-500 line-clamp-1">{alarm.message}</div>
                      </div>
                      <div className="text-xs text-slate-400 whitespace-nowrap flex items-center gap-1">
                        <Clock3 className="w-3.5 h-3.5" />
                        {new Date(alarm.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </Card>

        <Card padding="md" className="xl:col-span-2">
          {!selected ? (
            <div className="h-full flex items-center justify-center text-slate-500">Select an alarm</div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className={`text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded ${SEVERITY_STYLES[selected.severity]}`}>
                    {selected.severity}
                  </span>
                  <span className="text-xs uppercase tracking-wide text-slate-500">{selected.status}</span>
                </div>
                <h2 className="text-xl font-bold">{selected.title}</h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1">{selected.message}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3">
                  <div className="text-slate-500 text-xs">Alarm ID</div>
                  <div className="font-semibold">{selected.id}</div>
                </div>
                <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3">
                  <div className="text-slate-500 text-xs">Rig</div>
                  <div className="font-semibold">{selected.rig_id}</div>
                </div>
                <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3">
                  <div className="text-slate-500 text-xs">Source</div>
                  <div className="font-semibold">{selected.source}</div>
                </div>
                <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3">
                  <div className="text-slate-500 text-xs">Time</div>
                  <div className="font-semibold">{new Date(selected.timestamp).toLocaleString()}</div>
                </div>
                {selected.parameter && (
                  <>
                    <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3">
                      <div className="text-slate-500 text-xs">Parameter</div>
                      <div className="font-semibold">{selected.parameter}</div>
                    </div>
                    <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3">
                      <div className="text-slate-500 text-xs">Value / Limit</div>
                      <div className="font-semibold">
                        {selected.value}
                        {selected.threshold ? ` / ${selected.threshold}` : ''}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="primary"
                  disabled={selected.status !== 'active'}
                  onClick={() => updateAlarm(selected.id, { status: 'acknowledged' })}
                >
                  Acknowledge
                </Button>
                <Button
                  variant="secondary"
                  disabled={selected.status === 'cleared'}
                  onClick={() => updateAlarm(selected.id, { status: 'cleared' })}
                >
                  Clear
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => updateAlarm(selected.id, { status: 'active' })}
                >
                  Re-activate
                </Button>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-sm text-slate-500">
                Recommended action: verify sensor reading on Real-Time / Gauge pages, adjust drilling
                parameters if needed, and log the event in the tour report.
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
