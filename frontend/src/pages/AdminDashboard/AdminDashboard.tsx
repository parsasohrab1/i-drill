import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  TrendingUp,
  Zap,
  AlertTriangle,
  Users,
  Settings,
  Database,
  Server,
  Gauge,
  Wrench,
  Cpu,
  Layers,
  Radio,
  BookOpen,
  ArrowRight,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { sensorDataApi, healthApi, maintenanceApi, predictionsApi, optimizationApi } from '@/services/api'
import SystemStatusBar from '@/components/System/SystemStatusBar'
import { Loading, Card } from '@/components/UI'

const MOCK_ANALYTICS = {
  current_depth: 5125.0,
  average_rop: 24.7,
  total_drilling_time_hours: 136.5,
  total_power_consumption: 548000,
  last_updated: new Date().toISOString(),
}

const MOCK_HEALTH = {
  status: 'degraded',
  timestamp: new Date().toISOString(),
  services: {
    api: 'healthy',
    database: 'unavailable',
    kafka: 'unavailable',
    redis: 'unavailable',
    mlflow: 'available',
  },
  details: {
    api: { status: 'healthy', message: 'API server responding' },
    database: { status: 'unavailable', message: 'PostgreSQL not connected (local mode)' },
    kafka: { status: 'unavailable', message: 'Kafka broker offline (local mode)' },
    redis: { status: 'unavailable', message: 'Redis offline (local mode)' },
    mlflow: { status: 'available', message: 'Optional ML tracking' },
  },
}

const QUICK_LINKS = [
  {
    path: '/equipment',
    icon: Wrench,
    title: 'Equipment Monitoring',
    description: 'Normal-range status, RUL, and mud pump A/B auto-failover for every rig-top component',
    color: 'from-cyan-500 to-cyan-600',
  },
  {
    path: '/lwd-mwd',
    icon: Layers,
    title: 'LWD/MWD',
    description: 'Live formation-evaluation data (gamma ray, resistivity, density, porosity)',
    color: 'from-indigo-500 to-indigo-600',
  },
  {
    path: '/scada-data',
    icon: Radio,
    title: 'SCADA/PLC Raw Data',
    description: 'The full field-instrumentation feed with rule-based range checks and anomaly/RUL cross-references',
    color: 'from-teal-500 to-teal-600',
  },
  {
    path: '/user-guide',
    icon: BookOpen,
    title: 'User Guide',
    description: 'Algorithms, hardware, protocols, and technology stack behind i-Drill',
    color: 'from-slate-500 to-slate-600',
  },
]

function buildTrendPoints() {
  const now = Date.now()
  return Array.from({ length: 12 }, (_, i) => ({
    time: new Date(now - (11 - i) * 60 * 60 * 1000).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
    depth: Number((5000 + i * 10 + Math.sin(i / 2) * 4).toFixed(1)),
    rop: Number((22 + Math.sin(i / 1.8) * 4 + i * 0.2).toFixed(1)),
  }))
}

export default function AdminDashboard() {
  const analyticsQuery = useQuery({
    queryKey: ['admin-analytics', 'RIG_01'],
    queryFn: async () => {
      const res = await sensorDataApi.getAnalytics('RIG_01')
      return res.data?.summary ?? res.data
    },
    refetchInterval: 60000,
    retry: 0,
    staleTime: 30000,
    refetchOnWindowFocus: false,
  })

  const healthQuery = useQuery({
    queryKey: ['admin-health'],
    queryFn: async () => {
      try {
        const res = await healthApi.detailed()
        return res.data
      } catch {
        const res = await healthApi.check()
        return res.data
      }
    },
    refetchInterval: 30000,
    retry: 0,
    staleTime: 15000,
    refetchOnWindowFocus: false,
  })

  const alertsQuery = useQuery({
    queryKey: ['admin-alerts'],
    queryFn: async () => {
      const res = await maintenanceApi.getAlerts('RIG_01')
      return Array.isArray(res.data) ? res.data : []
    },
    retry: 0,
    staleTime: 20000,
  })

  // RUL predictions and RL optimization output both exist and work on the
  // backend but were previously never surfaced anywhere in the dashboard —
  // an operator had to know to visit a separate page. Both queries fail
  // gracefully (the card shows the real "unavailable" reason from the API
  // rather than hiding the section or faking data).
  const rulQuery = useQuery({
    queryKey: ['admin-rul', 'RIG_01'],
    queryFn: async () => {
      const res = await predictionsApi.predictRULAuto('RIG_01', 24, 'lstm')
      return res.data
    },
    refetchInterval: 5 * 60000,
    retry: 0,
    staleTime: 60000,
  })

  const optimizationQuery = useQuery({
    queryKey: ['admin-optimization', 'RIG_01'],
    queryFn: async () => {
      const res = await optimizationApi.getSummary('RIG_01')
      return res.data
    },
    refetchInterval: 60000,
    retry: 0,
    staleTime: 30000,
  })

  const analytics = analyticsQuery.data || MOCK_ANALYTICS
  const health = healthQuery.data || MOCK_HEALTH
  // Keep banner stable: only show after first settle, not during refetch flicker
  const usingLocalData =
    (!analyticsQuery.isLoading && !analyticsQuery.data) ||
    (!healthQuery.isLoading && !healthQuery.data) ||
    analyticsQuery.isError
  const isLoading =
    (analyticsQuery.isLoading || healthQuery.isLoading) &&
    !analyticsQuery.data &&
    !healthQuery.data
  const trendData = useMemo(() => buildTrendPoints(), [])

  // Alerts always come straight from the API. If the request failed or the
  // rig genuinely has no alerts, we show a real empty state below instead of
  // fabricating alert-looking placeholders that an operator could mistake
  // for a live warning.
  const alertsUnavailable = alertsQuery.isError
  const recentAlerts = (alertsQuery.data ?? []).slice(0, 5)
  const alertCount = alertsUnavailable ? null : alertsQuery.data?.length ?? 0

  const serviceDetails =
    health.details && Object.keys(health.details).length > 0
      ? health.details
      : MOCK_HEALTH.details

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-300">
            System administration and monitoring overview
          </p>
        </div>
        <div className="text-xs text-slate-500">
          Rig RIG_01 · Updated{' '}
          {analytics.last_updated
            ? new Date(analytics.last_updated).toLocaleTimeString()
            : new Date().toLocaleTimeString()}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {QUICK_LINKS.map((link) => {
          const Icon = link.icon
          return (
            <Link
              key={link.path}
              to={link.path}
              className={`group rounded-2xl p-5 bg-gradient-to-br ${link.color} text-white shadow-sm hover:shadow-lg transition-shadow`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="bg-white/20 p-2.5 rounded-xl">
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 opacity-70 group-hover:translate-x-1 transition-transform" />
              </div>
              <div className="font-semibold mb-1">{link.title}</div>
              <div className="text-xs text-white/80 leading-snug">{link.description}</div>
            </Link>
          )
        })}
      </div>

      {usingLocalData && (
        <div className="rounded-lg border border-slate-300/70 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-sm text-slate-600 dark:text-slate-300">
          Showing local dashboard metrics (database/analytics unavailable). Backend API is reachable
          for live pages that use mock streams.
        </div>
      )}

      {isLoading ? (
        <div className="space-y-6">
          <Loading.SkeletonText lines={3} />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} padding="md">
                <Loading.Skeleton height={60} />
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <>
          <SystemStatusBar />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card padding="md" className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white/20 p-3 rounded-xl">
                  <Activity className="w-6 h-6" />
                </div>
                <Gauge className="w-5 h-5 opacity-70" />
              </div>
              <div className="text-blue-100 text-sm mb-1">Current Depth</div>
              <div className="text-3xl font-bold">{Number(analytics.current_depth || 0).toFixed(1)} m</div>
              <div className="text-xs text-blue-200 mt-1">
                Avg ROP: {Number(analytics.average_rop || 0).toFixed(2)} m/h
              </div>
            </Card>

            <Card padding="md" className="bg-gradient-to-br from-green-500 to-green-600 text-white">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white/20 p-3 rounded-xl">
                  <TrendingUp className="w-6 h-6" />
                </div>
              </div>
              <div className="text-green-100 text-sm mb-1">Total Drilling Time</div>
              <div className="text-3xl font-bold">
                {Number(analytics.total_drilling_time_hours || 0).toFixed(1)} hours
              </div>
              <div className="text-xs text-green-200 mt-1">Continuous operation</div>
            </Card>

            <Card padding="md" className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white/20 p-3 rounded-xl">
                  <Zap className="w-6 h-6" />
                </div>
              </div>
              <div className="text-purple-100 text-sm mb-1">Power Consumption</div>
              <div className="text-3xl font-bold">
                {(Number(analytics.total_power_consumption || 0) / 1000).toFixed(1)} MWh
              </div>
              <div className="text-xs text-purple-200 mt-1">Total energy used</div>
            </Card>

            <Card padding="md" className="bg-gradient-to-br from-amber-500 to-amber-600 text-white">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white/20 p-3 rounded-xl">
                  <AlertTriangle className="w-6 h-6" />
                </div>
              </div>
              <div className="text-amber-100 text-sm mb-1">Maintenance Alerts</div>
              <div className="text-3xl font-bold">{alertCount === null ? '—' : alertCount}</div>
              <div className="text-xs text-amber-200 mt-1">
                {alertCount === null ? 'Unavailable' : 'Active / recent alerts'}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <Card padding="md" className="xl:col-span-2">
              <Card.Header title="Depth & ROP Trend (12h)" />
              <Card.Content>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-slate-300 dark:stroke-slate-700" />
                      <XAxis dataKey="time" className="text-xs" />
                      <YAxis yAxisId="left" className="text-xs" />
                      <YAxis yAxisId="right" orientation="right" className="text-xs" />
                      <Tooltip />
                      <Area
                        yAxisId="left"
                        type="monotone"
                        dataKey="depth"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.25}
                        name="Depth (m)"
                      />
                      <Area
                        yAxisId="right"
                        type="monotone"
                        dataKey="rop"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.2}
                        name="ROP (m/h)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card.Content>
            </Card>

            <Card padding="md">
              <Card.Header title="Recent Alerts" />
              <Card.Content>
                {alertsUnavailable ? (
                  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-4 text-sm text-slate-500 text-center">
                    Alerts unavailable — could not reach the maintenance API.
                  </div>
                ) : recentAlerts.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-4 text-sm text-slate-500 text-center">
                    No active alerts for RIG_01.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentAlerts.map((alert: any) => (
                      <div
                        key={alert.id}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 p-3"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-sm">
                            {alert.alert_type || alert.component || 'Alert'}
                          </span>
                          <span className="text-[10px] uppercase tracking-wide text-slate-500">
                            {alert.severity || 'info'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2">
                          {alert.message || 'No details'}
                        </p>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {alert.timestamp
                            ? new Date(alert.timestamp).toLocaleString()
                            : 'Just now'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card.Content>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card padding="md">
              <Card.Header
                title={
                  <div className="flex items-center gap-2">
                    <Wrench className="w-5 h-5 text-cyan-500" />
                    Remaining Useful Life (RUL)
                  </div>
                }
              />
              <Card.Content>
                {rulQuery.isLoading ? (
                  <Loading.Skeleton height={60} />
                ) : rulQuery.isError || !rulQuery.data?.success ? (
                  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-4 text-sm text-slate-500 text-center">
                    {rulQuery.isError
                      ? 'RUL prediction unavailable — could not reach the predictions API.'
                      : rulQuery.data?.message || 'No RUL prediction available for RIG_01 right now.'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(rulQuery.data.predictions ?? []).slice(0, 4).map((p: any, i: number) => (
                      <div
                        key={`${p.component}-${i}`}
                        className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800"
                      >
                        <div>
                          <div className="font-medium text-slate-700 dark:text-slate-300 capitalize">
                            {p.component}
                          </div>
                          {p.recommendation && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {p.recommendation}
                            </div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-semibold">
                            {Number(p.predicted_rul).toFixed(0)} h
                          </div>
                          <div className="text-xs text-slate-400">
                            {Math.round(Number(p.confidence) * 100)}% confidence
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card.Content>
            </Card>

            <Card padding="md">
              <Card.Header
                title={
                  <div className="flex items-center gap-2">
                    <Cpu className="w-5 h-5 text-cyan-500" />
                    RL Optimization
                  </div>
                }
              />
              <Card.Content>
                {optimizationQuery.isLoading ? (
                  <Loading.Skeleton height={60} />
                ) : optimizationQuery.isError ? (
                  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-4 text-sm text-slate-500 text-center">
                    Optimization data unavailable — could not reach the optimization API.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {optimizationQuery.data?.metrics ? (
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
                          <div className="text-lg font-bold">
                            {Number(optimizationQuery.data.metrics.rop_efficiency?.current ?? 0).toFixed(1)}%
                          </div>
                          <div className="text-[11px] text-slate-500">ROP Efficiency</div>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
                          <div className="text-lg font-bold">
                            {Number(optimizationQuery.data.metrics.energy_efficiency?.current ?? 0).toFixed(1)}
                          </div>
                          <div className="text-[11px] text-slate-500">Energy Efficiency</div>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
                          <div className="text-lg font-bold">
                            {Number(optimizationQuery.data.metrics.drilling_efficiency_index?.current ?? 0).toFixed(1)}
                          </div>
                          <div className="text-[11px] text-slate-500">Drilling Efficiency</div>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-3 text-sm text-slate-500 text-center">
                        No live performance metrics for RIG_01 right now.
                      </div>
                    )}

                    <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                      <div className="text-xs font-semibold text-slate-500 mb-1">RL Recommendation</div>
                      {optimizationQuery.data?.rl_recommendation ? (
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                          {typeof optimizationQuery.data.rl_recommendation === 'string'
                            ? optimizationQuery.data.rl_recommendation
                            : JSON.stringify(optimizationQuery.data.rl_recommendation)}
                        </p>
                      ) : (
                        <p className="text-sm text-slate-500">
                          No RL model is currently loaded for RIG_01.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </Card.Content>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card padding="md">
              <Card.Header
                title={
                  <div className="flex items-center gap-2">
                    <Server className="w-5 h-5 text-cyan-500" />
                    System Services Status
                  </div>
                }
              />
              <Card.Content>
                <div className="space-y-3">
                  {Object.entries(serviceDetails).map(([key, value]: [string, any]) => {
                    const status = value?.status || value || 'unknown'
                    const healthy = status === 'healthy' || status === 'available'
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-3 h-3 rounded-full ${healthy ? 'bg-green-500' : 'bg-amber-500'}`}
                          />
                          <span className="font-medium text-slate-700 dark:text-slate-300 capitalize">
                            {key.replace('_', ' ')}
                          </span>
                        </div>
                        <span
                          className={`text-sm font-semibold ${
                            healthy
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {String(status)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </Card.Content>
            </Card>

            <Card padding="md">
              <Card.Header
                title={
                  <div className="flex items-center gap-2">
                    <Database className="w-5 h-5 text-cyan-500" />
                    System Information
                  </div>
                }
              />
              <Card.Content>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <div className="flex items-center gap-3">
                      <Users className="w-5 h-5 text-slate-500" />
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        System Status
                      </span>
                    </div>
                    <span className="text-sm font-semibold capitalize">
                      {health.status || 'unknown'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <div className="flex items-center gap-3">
                      <Settings className="w-5 h-5 text-slate-500" />
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        Last Updated
                      </span>
                    </div>
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {health.timestamp
                        ? new Date(health.timestamp).toLocaleTimeString()
                        : new Date().toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <div className="flex items-center gap-3">
                      <Activity className="w-5 h-5 text-slate-500" />
                      <span className="font-medium text-slate-700 dark:text-slate-300">Active Rig</span>
                    </div>
                    <span className="text-sm font-semibold">RIG_01</span>
                  </div>
                </div>
              </Card.Content>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
