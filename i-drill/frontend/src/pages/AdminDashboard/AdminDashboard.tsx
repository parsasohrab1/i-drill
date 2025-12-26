import { useQuery } from '@tanstack/react-query'
import { sensorDataApi, healthApi } from '@/services/api'
import { Activity, TrendingUp, Zap, AlertTriangle, Users, Settings, Database, Server } from 'lucide-react'
import SystemStatusBar from '@/components/System/SystemStatusBar'
import { Loading, ErrorDisplay, Card } from '@/components/UI'

export default function AdminDashboard() {
  // Fetch analytics data
  const { data: analyticsData, isLoading: analyticsLoading, error: analyticsError } = useQuery({
    queryKey: ['admin-analytics', 'RIG_01'],
    queryFn: () => sensorDataApi.getAnalytics('RIG_01').then((res) => res.data.summary),
    refetchInterval: 60000, // Refresh every minute
    retry: 1,
    retryDelay: 1000,
    staleTime: 30000,
    refetchOnWindowFocus: false,
  })

  const { data: serviceStatus, isLoading: serviceLoading, error: healthError } = useQuery({
    queryKey: ['admin-health'],
    queryFn: async () => {
      const res = await healthApi.check()
      return res.data
    },
    refetchInterval: 30000, // Refresh every 30 seconds
    retry: 1,
    retryDelay: 1000,
    staleTime: 15000,
    refetchOnWindowFocus: false,
  })

  // Mock data for demonstration when backend is not available
  const mockAnalyticsData = {
    current_depth: 5000,
    average_rop: 25.5,
    total_drilling_time_hours: 120,
    total_power_consumption: 500000,
    maintenance_alerts_count: 2,
    last_updated: new Date().toISOString(),
  }

  const mockServiceStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      api: 'healthy',
      database: 'healthy',
      kafka: 'healthy',
      redis: 'healthy',
      mlflow: 'available',
    },
    details: {
      kafka: {
        status: 'healthy',
        kafka: 'healthy',
        message: 'Kafka is healthy',
      },
      database: {
        status: 'healthy',
        database: 'healthy',
        message: 'PostgreSQL is healthy',
      },
      rl_environment: {
        status: 'available',
        rl_environment: 'available',
        message: 'RL environment is available',
      },
      mlflow: {
        status: 'available',
        mlflow: 'available',
        message: 'MLflow is available',
      },
    },
  }

  const analytics = analyticsData || mockAnalyticsData
  const health = serviceStatus || mockServiceStatus

  const isLoading = analyticsLoading || serviceLoading
  const hasError = analyticsError || healthError

  const OverviewContent = () => (
    <>
      {/* System Status Bar */}
      <SystemStatusBar />

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card padding="md" className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-white/20 p-3 rounded-xl">
              <Activity className="w-6 h-6" />
            </div>
          </div>
          <div className="text-blue-100 text-sm mb-1">Current Depth</div>
          <div className="text-3xl font-bold">{analytics.current_depth?.toFixed(1) || 0} m</div>
          <div className="text-xs text-blue-200 mt-1">
            Avg ROP: {analytics.average_rop?.toFixed(2) || 0} m/h
          </div>
        </Card>

        <Card padding="md" className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-white/20 p-3 rounded-xl">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          <div className="text-green-100 text-sm mb-1">Total Drilling Time</div>
          <div className="text-3xl font-bold">{analytics.total_drilling_time_hours?.toFixed(1) || 0} hours</div>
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
            {(analytics.total_power_consumption / 1000 || 0).toFixed(1)} MWh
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
          <div className="text-3xl font-bold">{analytics.maintenance_alerts_count || 0}</div>
          <div className="text-xs text-amber-200 mt-1">Active alerts</div>
        </Card>
      </div>

      {/* System Services Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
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
            <div className="space-y-4">
              {health.details && Object.entries(health.details).map(([key, value]: [string, any]) => (
                <div key={key} className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        value.status === 'healthy' || value.status === 'available'
                          ? 'bg-green-500'
                          : 'bg-red-500'
                      }`}
                    />
                    <span className="font-medium text-slate-700 dark:text-slate-300 capitalize">{key}</span>
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      value.status === 'healthy' || value.status === 'available'
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {value.status}
                  </span>
                </div>
              ))}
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
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-slate-500" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">System Status</span>
                </div>
                <span
                  className={`text-sm font-semibold ${
                    health.status === 'healthy' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {health.status}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-100 dark:bg-slate-800">
                <div className="flex items-center gap-3">
                  <Settings className="w-5 h-5 text-slate-500" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">Last Updated</span>
                </div>
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  {health.timestamp ? new Date(health.timestamp).toLocaleTimeString() : 'N/A'}
                </span>
              </div>
            </div>
          </Card.Content>
        </Card>
      </div>
    </>
  )

  if (hasError && !analyticsData && !serviceStatus) {
    return (
      <div className="space-y-6 text-slate-900 dark:text-slate-100">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-300">System administration and monitoring</p>
        </div>
        <Card padding="lg" className="border-amber-400 bg-amber-50 dark:bg-amber-900/20">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-amber-900 dark:text-amber-200 mb-2">
                  Backend Server Not Running
                </h3>
                <p className="text-amber-800 dark:text-amber-300 mb-4">
                  Unable to connect to backend services on <code className="bg-amber-100 dark:bg-amber-900/50 px-2 py-1 rounded">http://localhost:8001</code>
                </p>
                <div className="bg-white dark:bg-slate-800 rounded-lg p-4 space-y-3">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">To start the backend:</p>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    <li>Open PowerShell in the project directory</li>
                    <li>Run: <code className="bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded">.\START_SERVICES.ps1</code></li>
                    <li>Or manually start Docker services and backend server</li>
                  </ol>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                    See <code className="bg-slate-100 dark:bg-slate-700 px-1 py-0.5 rounded">BACKEND_START_GUIDE.md</code> for detailed instructions.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Retry Connection
              </button>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-slate-500 dark:text-slate-300">System administration and monitoring overview</p>
      </div>

      {/* Dashboard Content */}
      <div className="mt-6">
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
          <OverviewContent />
        )}
      </div>
    </div>
  )
}

