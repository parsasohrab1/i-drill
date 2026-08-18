import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cog,
  Droplets,
  Gauge,
  Package,
  RefreshCw,
  ShieldAlert,
  Wrench,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
} from 'recharts'
import { predictionsApi, maintenanceApi } from '@/services/api'
import { Card } from '@/components/UI'

export type LifeStatus = 'healthy' | 'watch' | 'replace_soon' | 'overdue'
export type AssetGroup = 'critical_rotating' | 'consumables' | 'surface'

export interface LifeAsset {
  id: string
  name: string
  nameFa: string
  group: AssetGroup
  installedAt: string
  hoursInService: number
  ratedLifeHours: number
  remainingHours: number
  remainingPct: number
  status: LifeStatus
  unit: 'hours' | 'days'
  wearTrend: number[]
  notes?: string
}

const GROUP_META: Record<
  AssetGroup,
  { title: string; titleFa: string; description: string; icon: typeof Cog }
> = {
  critical_rotating: {
    title: 'Critical Rotating Equipment',
    titleFa: 'تجهیزات دوار بحرانی',
    description: 'BHA, motors, bearings, and drive systems',
    icon: Cog,
  },
  consumables: {
    title: 'Consumables',
    titleFa: 'اقلام مصرفی',
    description: 'Bits, liners, screens, seals, grease, and filters',
    icon: Package,
  },
  surface: {
    title: 'Surface Equipment',
    titleFa: 'تجهیزات سطحی',
    description: 'Pumps, top drive, shakers, and mud system parts',
    icon: Wrench,
  },
}

const STATUS_META: Record<
  LifeStatus,
  { label: string; labelFa: string; badge: string; bar: string; text: string }
> = {
  healthy: {
    label: 'Healthy',
    labelFa: 'سالم',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40',
    bar: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
  watch: {
    label: 'Watch',
    labelFa: 'تحت نظر',
    badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40',
    bar: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
  },
  replace_soon: {
    label: 'Replace Soon',
    labelFa: 'تعویض به‌زودی',
    badge: 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/40',
    bar: 'bg-orange-500',
    text: 'text-orange-600 dark:text-orange-400',
  },
  overdue: {
    label: 'Overdue',
    labelFa: 'سررسید گذشته',
    badge: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40',
    bar: 'bg-red-500',
    text: 'text-red-600 dark:text-red-400',
  },
}

function statusFromRemainingPct(remainingPct: number): LifeStatus {
  if (remainingPct <= 0) return 'overdue'
  if (remainingPct < 15) return 'replace_soon'
  if (remainingPct < 35) return 'watch'
  return 'healthy'
}

function buildTrend(seed: number, points = 12): number[] {
  return Array.from({ length: points }, (_, i) => {
    const base = 20 + (seed % 17) + i * (1.2 + (seed % 5) * 0.15)
    const noise = Math.sin((i + seed) / 2.2) * 3
    return Math.max(0, Number((base + noise).toFixed(1)))
  })
}

function daysAgoIso(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString()
}

function computeAsset(
  partial: Omit<LifeAsset, 'remainingHours' | 'remainingPct' | 'status' | 'wearTrend'> & {
    wearTrend?: number[]
  }
): LifeAsset {
  const remainingHours = Math.max(0, partial.ratedLifeHours - partial.hoursInService)
  const remainingPct = Math.max(
    0,
    Math.min(100, (remainingHours / partial.ratedLifeHours) * 100)
  )
  return {
    ...partial,
    remainingHours,
    remainingPct: Number(remainingPct.toFixed(1)),
    status: statusFromRemainingPct(remainingPct),
    wearTrend: partial.wearTrend ?? buildTrend(partial.hoursInService),
  }
}

const SAMPLE_ASSETS: LifeAsset[] = [
  computeAsset({
    id: 'bit-pdc-12.25',
    name: 'PDC Drill Bit 12-1/4"',
    nameFa: 'مته PDC ۱۲٫۲۵ اینچ',
    group: 'consumables',
    installedAt: daysAgoIso(9),
    hoursInService: 186,
    ratedLifeHours: 220,
    unit: 'hours',
    notes: 'Hard formation interval — accelerated cutter wear',
  }),
  computeAsset({
    id: 'mud-pump-liner-a',
    name: 'Mud Pump Liner (Pump A)',
    nameFa: 'لاینر پمپ گل (پمپ A)',
    group: 'consumables',
    installedAt: daysAgoIso(18),
    hoursInService: 310,
    ratedLifeHours: 400,
    unit: 'hours',
  }),
  computeAsset({
    id: 'shaker-screen-api140',
    name: 'Shaker Screen API 140',
    nameFa: 'توری شیکر API ۱۴۰',
    group: 'consumables',
    installedAt: daysAgoIso(4),
    hoursInService: 78,
    ratedLifeHours: 120,
    unit: 'hours',
  }),
  computeAsset({
    id: 'bha-bearing-pack',
    name: 'BHA Bearing Pack',
    nameFa: 'بلبرینگ BHA',
    group: 'critical_rotating',
    installedAt: daysAgoIso(45),
    hoursInService: 720,
    ratedLifeHours: 1000,
    unit: 'hours',
  }),
  computeAsset({
    id: 'mud-motor-stator',
    name: 'Mud Motor / Stator',
    nameFa: 'موتور گلی / استاتور',
    group: 'critical_rotating',
    installedAt: daysAgoIso(22),
    hoursInService: 410,
    ratedLifeHours: 450,
    unit: 'hours',
    notes: 'High DLS / slide time this run',
  }),
  computeAsset({
    id: 'rotary-seal-kit',
    name: 'Rotary Seal Kit',
    nameFa: 'کیت آب‌بند دوار',
    group: 'consumables',
    installedAt: daysAgoIso(30),
    hoursInService: 520,
    ratedLifeHours: 500,
    unit: 'hours',
  }),
  computeAsset({
    id: 'top-drive-grease',
    name: 'Top Drive Grease Interval',
    nameFa: 'گریس تاپ‌درایو',
    group: 'consumables',
    installedAt: daysAgoIso(6),
    hoursInService: 120,
    ratedLifeHours: 168,
    unit: 'hours',
  }),
  computeAsset({
    id: 'top-drive-gearbox',
    name: 'Top Drive Gearbox',
    nameFa: 'گیربکس تاپ‌درایو',
    group: 'critical_rotating',
    installedAt: daysAgoIso(90),
    hoursInService: 1450,
    ratedLifeHours: 2000,
    unit: 'hours',
  }),
  computeAsset({
    id: 'drawworks-brake-pads',
    name: 'Drawworks Brake Pads',
    nameFa: 'لنت ترمز دراوورکس',
    group: 'surface',
    installedAt: daysAgoIso(35),
    hoursInService: 580,
    ratedLifeHours: 800,
    unit: 'hours',
  }),
  computeAsset({
    id: 'centrifugal-pump-mech-seal',
    name: 'Centrifugal Pump Mech. Seal',
    nameFa: 'مکانیکال سیل پمپ سانتریفیوژ',
    group: 'surface',
    installedAt: daysAgoIso(14),
    hoursInService: 240,
    ratedLifeHours: 600,
    unit: 'hours',
  }),
  computeAsset({
    id: 'desander-cone',
    name: 'Desander Cone Set',
    nameFa: 'مجموعه مخروط دی‌سندر',
    group: 'surface',
    installedAt: daysAgoIso(50),
    hoursInService: 900,
    ratedLifeHours: 1200,
    unit: 'hours',
  }),
  computeAsset({
    id: 'swivel-packing',
    name: 'Swivel Packing',
    nameFa: 'پکینگ سویول',
    group: 'surface',
    installedAt: daysAgoIso(12),
    hoursInService: 205,
    ratedLifeHours: 250,
    unit: 'hours',
  }),
]

function applyRulBias(assets: LifeAsset[], predictedRulHours: number | null): LifeAsset[] {
  if (predictedRulHours == null || !Number.isFinite(predictedRulHours)) return assets

  // Soft-bias critical rotating assets toward API RUL when available
  return assets.map((asset) => {
    if (asset.group !== 'critical_rotating') return asset
    const blendedRemaining = asset.remainingHours * 0.65 + predictedRulHours * 0.35
    const remainingHours = Math.max(0, Number(blendedRemaining.toFixed(1)))
    const remainingPct = Number(
      Math.max(0, Math.min(100, (remainingHours / asset.ratedLifeHours) * 100)).toFixed(1)
    )
    const hoursInService = Math.max(0, asset.ratedLifeHours - remainingHours)
    return {
      ...asset,
      hoursInService: Number(hoursInService.toFixed(1)),
      remainingHours,
      remainingPct,
      status: statusFromRemainingPct(remainingPct),
      notes: asset.notes
        ? `${asset.notes} · blended with rig RUL model`
        : 'Blended with rig-level RUL prediction',
    }
  })
}

function formatHours(hours: number, unit: 'hours' | 'days'): string {
  if (unit === 'days') {
    return `${(hours / 24).toFixed(1)} d`
  }
  if (hours >= 48) {
    return `${hours.toFixed(0)} h (~${(hours / 24).toFixed(1)} d)`
  }
  return `${hours.toFixed(0)} h`
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return iso
  }
}

function Sparkline({ data, status }: { data: number[]; status: LifeStatus }) {
  const stroke =
    status === 'overdue'
      ? '#ef4444'
      : status === 'replace_soon'
        ? '#f97316'
        : status === 'watch'
          ? '#f59e0b'
          : '#06b6d4'
  const chartData = data.map((v, i) => ({ i, v }))
  return (
    <div className="h-10 w-28">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <Tooltip
            contentStyle={{
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: 8,
              fontSize: 11,
            }}
            labelFormatter={() => 'Wear index'}
            formatter={(value: number) => [value, 'Wear']}
          />
          <Area type="monotone" dataKey="v" stroke={stroke} fill={stroke} fillOpacity={0.18} strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

function StatusBadge({ status }: { status: LifeStatus }) {
  const meta = STATUS_META[status]
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
    >
      {status === 'healthy' && <CheckCircle2 className="h-3 w-3" />}
      {status === 'watch' && <Clock className="h-3 w-3" />}
      {status === 'replace_soon' && <AlertTriangle className="h-3 w-3" />}
      {status === 'overdue' && <ShieldAlert className="h-3 w-3" />}
      {meta.label}
      <span className="opacity-70">/ {meta.labelFa}</span>
    </span>
  )
}

function AssetCard({ asset }: { asset: LifeAsset }) {
  const consumedPct = Math.min(100, Math.max(0, 100 - asset.remainingPct))
  const meta = STATUS_META[asset.status]

  return (
    <Card className="border-slate-200/80 dark:border-slate-700/80" padding="md">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <h4 className="text-base font-semibold text-slate-900 dark:text-white">{asset.name}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5" dir="rtl">
            {asset.nameFa}
          </p>
        </div>
        <StatusBadge status={asset.status} />
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm mb-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Installed / start</div>
          <div className="font-medium text-slate-800 dark:text-slate-100">{formatDate(asset.installedAt)}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Hours in service</div>
          <div className="font-medium text-slate-800 dark:text-slate-100">
            {asset.hoursInService.toFixed(0)} h
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Rated useful life</div>
          <div className="font-medium text-slate-800 dark:text-slate-100">
            {formatHours(asset.ratedLifeHours, asset.unit)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Remaining (RUL)</div>
          <div className={`font-semibold ${meta.text}`}>
            {asset.remainingPct.toFixed(0)}% · {formatHours(asset.remainingHours, asset.unit)}
          </div>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-500 dark:text-slate-400">Life consumed</span>
          <span className="font-medium text-slate-700 dark:text-slate-200">{consumedPct.toFixed(0)}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${meta.bar}`}
            style={{ width: `${consumedPct}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 flex-1">
          {asset.notes || 'Wear trend (relative index)'}
        </div>
        <Sparkline data={asset.wearTrend} status={asset.status} />
      </div>
    </Card>
  )
}

export default function PreventiveMaintenance() {
  const [rigId] = useState('RIG_01')
  const [statusFilter, setStatusFilter] = useState<'all' | LifeStatus>('all')

  const rulQuery = useQuery({
    queryKey: ['pdm-preventive-rul', rigId],
    queryFn: async () => {
      try {
        const res = await predictionsApi.predictRULAuto(rigId, 24, 'lstm')
        return res.data
      } catch {
        return null
      }
    },
    initialData: null,
    retry: 0,
    staleTime: 60_000,
    refetchInterval: 300_000,
    refetchOnWindowFocus: false,
  })

  const alertsQuery = useQuery({
    queryKey: ['pdm-preventive-alerts', rigId],
    queryFn: async () => {
      try {
        const res = await maintenanceApi.getAlerts(rigId)
        return Array.isArray(res.data) ? res.data : []
      } catch {
        return []
      }
    },
    initialData: [],
    retry: 0,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  })

  const predictedRul =
    rulQuery.data?.success && typeof rulQuery.data.predicted_rul_hours === 'number'
      ? rulQuery.data.predicted_rul_hours
      : null

  const assets = useMemo(
    () => applyRulBias(SAMPLE_ASSETS, predictedRul),
    [predictedRul]
  )

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return assets
    return assets.filter((a) => a.status === statusFilter)
  }, [assets, statusFilter])

  const counts = useMemo(() => {
    return {
      total: assets.length,
      healthy: assets.filter((a) => a.status === 'healthy').length,
      watch: assets.filter((a) => a.status === 'watch').length,
      replace_soon: assets.filter((a) => a.status === 'replace_soon').length,
      overdue: assets.filter((a) => a.status === 'overdue').length,
      avgRemaining: assets.reduce((s, a) => s + a.remainingPct, 0) / (assets.length || 1),
    }
  }, [assets])

  const groups: AssetGroup[] = ['critical_rotating', 'consumables', 'surface']
  const usingLiveRul = predictedRul != null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Preventive Maintenance
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1" dir="rtl">
            نگهداری پیشگیرانه — عمر مفید و عمر باقی‌مانده قطعات و مواد مصرفی
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Proactive useful life (RUL) for parts and consumables on {rigId}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <RefreshCw className={`h-3.5 w-3.5 ${rulQuery.isFetching ? 'animate-spin text-cyan-500' : ''}`} />
          {usingLiveRul ? (
            <span className="text-cyan-600 dark:text-cyan-400">
              Rig RUL model: {predictedRul!.toFixed(0)} h (blended into rotating equipment)
            </span>
          ) : (
            <span>Showing sample life data · API RUL unavailable</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card className="bg-gradient-to-br from-cyan-500 to-teal-600 border-0 text-white" padding="sm">
          <div className="flex items-center justify-between">
            <Gauge className="h-6 w-6 opacity-90" />
            <span className="text-2xl font-bold">{counts.avgRemaining.toFixed(0)}%</span>
          </div>
          <div className="text-xs mt-2 opacity-90">Avg remaining life</div>
        </Card>
        <Card padding="sm">
          <div className="flex items-center justify-between">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{counts.healthy}</span>
          </div>
          <div className="text-xs mt-2 text-slate-500">Healthy</div>
        </Card>
        <Card padding="sm">
          <div className="flex items-center justify-between">
            <Clock className="h-5 w-5 text-amber-500" />
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{counts.watch}</span>
          </div>
          <div className="text-xs mt-2 text-slate-500">Watch</div>
        </Card>
        <Card padding="sm">
          <div className="flex items-center justify-between">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{counts.replace_soon}</span>
          </div>
          <div className="text-xs mt-2 text-slate-500">Replace soon</div>
        </Card>
        <Card padding="sm">
          <div className="flex items-center justify-between">
            <ShieldAlert className="h-5 w-5 text-red-500" />
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{counts.overdue}</span>
          </div>
          <div className="text-xs mt-2 text-slate-500">Overdue</div>
        </Card>
      </div>

      {alertsQuery.data.length > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/5" padding="sm">
          <div className="flex items-center gap-2 mb-2">
            <Droplets className="h-4 w-4 text-amber-500" />
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Linked maintenance alerts ({alertsQuery.data.length})
            </span>
          </div>
          <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
            {alertsQuery.data.slice(0, 4).map((alert: any, idx: number) => (
              <li key={alert.id || idx}>
                <span className="font-medium">{alert.component || 'Component'}</span>
                {' — '}
                {alert.message || alert.alert_type || 'Maintenance attention'}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', 'All'],
            ['healthy', 'Healthy'],
            ['watch', 'Watch'],
            ['replace_soon', 'Replace Soon'],
            ['overdue', 'Overdue'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
              statusFilter === key
                ? 'bg-cyan-500 border-cyan-500 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {groups.map((groupKey) => {
        const meta = GROUP_META[groupKey]
        const Icon = meta.icon
        const groupAssets = filtered.filter((a) => a.group === groupKey)
        if (groupAssets.length === 0) return null

        return (
          <section key={groupKey} className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-2">
                <Icon className="h-5 w-5 text-cyan-500" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {meta.title}
                  <span className="text-slate-400 font-normal text-sm mr-2 ml-2" dir="rtl">
                    {meta.titleFa}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{meta.description}</p>
              </div>
              <span className="ml-auto text-xs font-medium text-slate-500 dark:text-slate-400">
                {groupAssets.length} items
              </span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {groupAssets.map((asset) => (
                <AssetCard key={asset.id} asset={asset} />
              ))}
            </div>
          </section>
        )
      })}

      {filtered.length === 0 && (
        <Card padding="lg" className="text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
          <p className="text-slate-700 dark:text-slate-200 font-medium">No assets match this filter</p>
        </Card>
      )}
    </div>
  )
}
