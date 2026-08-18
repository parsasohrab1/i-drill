import { useMemo, useState, useEffect, useRef, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { sensorDataApi, optimizationApi, controlApi } from '@/services/api'
import {
  TrendingUp,
  Zap,
  Gauge,
  Droplets,
  Settings,
  AlertCircle,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  Target,
  Play,
  Bot,
  User,
  Sparkles,
  Loader2,
  ShieldAlert,
} from 'lucide-react'
import { useChangeManager } from '@/components/ChangeManagement/ChangeManager'
import {
  useIntelligentOperator,
  type AppliedSetpoint,
  type OptimizationRunResult,
} from '@/hooks/useIntelligentOperator'
import { toast } from '@/components/UI/Toast'

interface OptimizationRecommendation {
  parameter: string
  currentValue: number
  recommendedValue: number
  unit: string
  priority: 'high' | 'medium' | 'low'
  impact: string
  reason: string
  expectedImprovement: string
}

function mapParameterKey(parameter: string): string {
  const p = parameter.toLowerCase()
  if (p.includes('wob') || p.includes('weight')) return 'wob'
  if (p.includes('rpm') || p.includes('rotary')) return 'rpm'
  if (p.includes('flow') || p.includes('mud flow')) return 'mud_flow'
  if (p.includes('torque')) return 'torque'
  if (p.includes('mud weight')) return 'mud_weight'
  return parameter.replace(/\s+/g, '_').toLowerCase()
}

export default function RTOTab() {
  const rigId = 'RIG_01'
  const {
    enabled: intelligentOperatorEnabled,
    setEnabled: setIntelligentOperatorEnabled,
    lastRun,
    recordRun,
  } = useIntelligentOperator()
  const [autoExecutionEnabled, setAutoExecutionEnabled] = useState(false)
  const [isRunningLoad, setIsRunningLoad] = useState(false)
  const { createChange, changes, setAutoExecutionEnabled: setChangeManagerAutoEnabled } =
    useChangeManager(rigId)
  const lastAppliedRecommendations = useRef<Set<string>>(new Set())
  const aiDrivenIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Keep change-manager auto-exec in sync with Intelligent Operator
  useEffect(() => {
    if (intelligentOperatorEnabled) {
      setAutoExecutionEnabled(true)
      setChangeManagerAutoEnabled(true)
    } else {
      setAutoExecutionEnabled(false)
      setChangeManagerAutoEnabled(false)
    }
  }, [intelligentOperatorEnabled, setChangeManagerAutoEnabled])

  // Mock data for demonstration when backend is not available
  const mockRealtimeData = {
    depth: 5000,
    wob: 45000,
    rpm: 150,
    torque: 8000,
    mud_flow: 650,
    mud_pressure: 2800,
    rop: 25.5,
  }

  const mockAnalyticsData = {
    current_depth: 5000,
    average_rop: 25.5,
    total_drilling_time_hours: 120,
    total_power_consumption: 500000,
    maintenance_alerts_count: 2,
  }

  const { data: analyticsData, isLoading: analyticsLoading, error: analyticsError } = useQuery({
    queryKey: ['analytics', rigId],
    queryFn: () => sensorDataApi.getAnalytics(rigId).then((res) => res.data.summary),
    refetchInterval: 30000,
    retry: 1,
    retryDelay: 1000,
    staleTime: 30000,
    refetchOnWindowFocus: false,
  })

  const { data: realtimeData, isLoading: realtimeLoading, error: realtimeError } = useQuery({
    queryKey: ['realtime-optimization', rigId],
    queryFn: () => sensorDataApi.getRealtime(rigId, 1).then((res) => res.data.data?.[0]),
    refetchInterval: 10000,
    retry: 1,
    retryDelay: 1000,
    staleTime: 10000,
    refetchOnWindowFocus: false,
  })

  const effectiveRealtimeData = realtimeData || mockRealtimeData
  const effectiveAnalyticsData = analyticsData || mockAnalyticsData

  const isLoading =
    (analyticsLoading && !analyticsError && !mockAnalyticsData) ||
    (realtimeLoading && !realtimeError && !mockRealtimeData)

  const handleApplyRecommendation = (rec: OptimizationRecommendation, _autoExecute: boolean) => {
    if (!intelligentOperatorEnabled) {
      toast.warning(
        'Intelligent Operator is OFF',
        'Turn on اپراتور هوشمند to execute online optimization commands.'
      )
      return
    }

    createChange({
      type: 'optimization',
      component: 'Drilling Parameters',
      parameter: rec.parameter,
      currentValue: rec.currentValue,
      newValue: rec.recommendedValue,
      unit: rec.unit,
      reason: `Online optimization apply: ${rec.reason}`,
      priority: rec.priority === 'high' ? 'high' : rec.priority === 'medium' ? 'medium' : 'low',
      autoExecute: true,
    })
  }

  const recommendations = useMemo<OptimizationRecommendation[]>(() => {
    if (!effectiveRealtimeData || !effectiveAnalyticsData) return []

    const currentWOB = effectiveRealtimeData.wob || 0
    const currentRPM = effectiveRealtimeData.rpm || 0
    const currentTorque = effectiveRealtimeData.torque || 0
    const currentMudFlow = effectiveRealtimeData.mud_flow || 0
    const currentMudPressure = effectiveRealtimeData.mud_pressure || 0
    const currentDepth = effectiveRealtimeData.depth || effectiveAnalyticsData.current_depth || 0

    const recs: OptimizationRecommendation[] = []

    const optimalMudWeight = currentDepth * 0.052 + 0.5
    const currentMudWeight = currentMudPressure / (currentDepth * 0.052) || 9.5
    if (Math.abs(currentMudWeight - optimalMudWeight) > 0.2) {
      recs.push({
        parameter: 'Mud Weight',
        currentValue: currentMudWeight,
        recommendedValue: optimalMudWeight,
        unit: 'ppg',
        priority: 'high',
        impact: 'ROP +15-25%',
        reason:
          currentMudWeight < optimalMudWeight
            ? 'Mud weight is too low, increasing risk of wellbore instability'
            : 'Mud weight is too high, causing excessive pressure and reducing ROP',
        expectedImprovement: `Expected ROP increase: ${Math.abs(currentMudWeight - optimalMudWeight) * 5}%`,
      })
    }

    const optimalTorque = currentWOB * 0.15
    if (currentTorque > 0 && Math.abs(currentTorque - optimalTorque) / optimalTorque > 0.15) {
      recs.push({
        parameter: 'Torque',
        currentValue: currentTorque,
        recommendedValue: optimalTorque,
        unit: 'ft-lbs',
        priority: currentTorque > optimalTorque * 1.2 ? 'high' : 'medium',
        impact: 'Efficiency +10-20%',
        reason:
          currentTorque > optimalTorque
            ? 'Torque is too high, indicating potential bit balling or excessive friction'
            : 'Torque is below optimal, suggesting underutilized drilling capacity',
        expectedImprovement: `Expected efficiency gain: ${(
          (Math.abs(currentTorque - optimalTorque) / optimalTorque) *
          100
        ).toFixed(1)}%`,
      })
    }

    const optimalRPM = currentDepth < 5000 ? 180 : currentDepth < 10000 ? 150 : 120
    if (Math.abs(currentRPM - optimalRPM) > 20) {
      recs.push({
        parameter: 'Rotary Speed (RPM)',
        currentValue: currentRPM,
        recommendedValue: optimalRPM,
        unit: 'rpm',
        priority: 'medium',
        impact: 'ROP +8-15%',
        reason:
          currentRPM > optimalRPM
            ? 'RPM is too high for current depth, causing excessive wear'
            : 'RPM can be increased to improve penetration rate',
        expectedImprovement: `Expected ROP improvement: ${Math.abs(currentRPM - optimalRPM) * 0.3}%`,
      })
    }

    const optimalWOB = currentDepth * 2.5
    if (currentWOB > 0 && Math.abs(currentWOB - optimalWOB) / optimalWOB > 0.2) {
      recs.push({
        parameter: 'Weight on Bit (WOB)',
        currentValue: currentWOB,
        recommendedValue: optimalWOB,
        unit: 'lbs',
        priority: 'medium',
        impact: 'ROP +12-18%',
        reason:
          currentWOB < optimalWOB
            ? 'WOB is below optimal, reducing penetration efficiency'
            : 'WOB is too high, risking bit damage and excessive torque',
        expectedImprovement: `Expected ROP increase: ${(
          (Math.abs(currentWOB - optimalWOB) / optimalWOB) *
          100
        ).toFixed(1)}%`,
      })
    }

    const optimalMudFlow = currentDepth < 5000 ? 600 : currentDepth < 10000 ? 700 : 800
    if (Math.abs(currentMudFlow - optimalMudFlow) > 50) {
      recs.push({
        parameter: 'Mud Flow Rate',
        currentValue: currentMudFlow,
        recommendedValue: optimalMudFlow,
        unit: 'gpm',
        priority: 'low',
        impact: 'Cuttings Removal +10%',
        reason:
          currentMudFlow < optimalMudFlow
            ? 'Flow rate is below optimal, affecting cuttings removal'
            : 'Flow rate is above optimal, increasing pump wear',
        expectedImprovement: 'Improved hole cleaning and reduced risk of stuck pipe',
      })
    }

    return recs.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    })
  }, [effectiveRealtimeData, effectiveAnalyticsData])

  const optimizationScore = useMemo(() => {
    if (recommendations.length === 0) return 95
    const highPriorityCount = recommendations.filter((r) => r.priority === 'high').length
    const mediumPriorityCount = recommendations.filter((r) => r.priority === 'medium').length
    return Math.max(0, 100 - (highPriorityCount * 15 + mediumPriorityCount * 5))
  }, [recommendations])

  const potentialImprovements = useMemo(() => {
    const ropImprovement = recommendations
      .filter((r) => r.impact.includes('ROP'))
      .reduce((sum, r) => {
        const match = r.impact.match(/ROP \+(\d+)-(\d+)%/)
        if (match) {
          return sum + parseFloat(match[1])
        }
        return sum
      }, 0)

    const efficiencyImprovement = recommendations
      .filter((r) => r.impact.includes('Efficiency'))
      .reduce((sum, r) => {
        const match = r.impact.match(/Efficiency \+(\d+)-(\d+)%/)
        if (match) {
          return sum + parseFloat(match[1])
        }
        return sum
      }, 0)

    return {
      ropImprovement: ropImprovement > 0 ? ropImprovement : 0,
      efficiencyImprovement: efficiencyImprovement > 0 ? efficiencyImprovement : 0,
      estimatedCostReduction: (ropImprovement + efficiencyImprovement) * 0.5,
    }
  }, [recommendations])

  const applySetpoints = useCallback(
    async (
      targets: AppliedSetpoint[],
      reasonPrefix: string
    ): Promise<{ mode: 'api' | 'local'; applied: AppliedSetpoint[] }> => {
      let mode: 'api' | 'local' = 'api'
      const applied: AppliedSetpoint[] = []

      for (const target of targets) {
        try {
          await controlApi.applyChange({
            rig_id: rigId,
            change_type: 'optimization',
            component: 'Drilling Parameters',
            parameter: mapParameterKey(target.parameter),
            value: target.to,
            auto_execute: true,
            metadata: { advisory: true, source: 'intelligent_operator' },
          })
        } catch {
          mode = 'local'
        }

        createChange({
          type: 'optimization',
          component: 'Drilling Parameters',
          parameter: target.parameter,
          currentValue: target.from,
          newValue: target.to,
          unit: target.unit,
          reason: `${reasonPrefix}: ${target.parameter} → ${target.to} ${target.unit}`,
          priority: 'high',
          autoExecute: true,
        })
        applied.push(target)
      }

      return { mode, applied }
    },
    [createChange, rigId]
  )

  const runOnlineOptimizationLoad = useCallback(async () => {
    if (!intelligentOperatorEnabled) {
      toast.warning(
        'Intelligent Operator is OFF',
        'Enable اپراتور هوشمند to run online optimization load.'
      )
      return
    }

    const confirmed = window.confirm(
      'Run online optimization load (بار بهینه‌سازی برخط)?\n\n' +
        'This will apply recommended WOB / RPM / Flow setpoints.\n' +
        'If the control/optimization API is unavailable, values are applied in local/demo advisory mode only — not real hardware.'
    )
    if (!confirmed) return

    setIsRunningLoad(true)
    try {
      let targets: AppliedSetpoint[] = []
      let mode: 'api' | 'local' = 'local'

      // Prefer backend RL / optimization recommendations when available
      try {
        const [rlRes, recRes] = await Promise.allSettled([
          optimizationApi.getRlRecommendation(rigId),
          optimizationApi.getRecommendations(rigId),
        ])

        if (rlRes.status === 'fulfilled') {
          const rec = rlRes.value.data?.recommendation || rlRes.value.data
          if (rec && (rec.wob != null || rec.rpm != null || rec.flow_rate != null || rec.mud_flow != null)) {
            mode = 'api'
            if (rec.wob != null) {
              targets.push({
                parameter: 'Weight on Bit (WOB)',
                from: effectiveRealtimeData.wob || 0,
                to: Number(rec.wob),
                unit: 'lbs',
              })
            }
            if (rec.rpm != null) {
              targets.push({
                parameter: 'Rotary Speed (RPM)',
                from: effectiveRealtimeData.rpm || 0,
                to: Number(rec.rpm),
                unit: 'rpm',
              })
            }
            const flow = rec.flow_rate ?? rec.mud_flow
            if (flow != null) {
              targets.push({
                parameter: 'Mud Flow Rate',
                from: effectiveRealtimeData.mud_flow || 0,
                to: Number(flow),
                unit: 'gpm',
              })
            }
          }
        }

        if (targets.length === 0 && recRes.status === 'fulfilled') {
          const list = recRes.value.data?.recommendations || recRes.value.data || []
          if (Array.isArray(list) && list.length > 0) {
            mode = 'api'
            for (const item of list.slice(0, 5)) {
              const parameter = item.parameter || item.name || 'Parameter'
              const currentValue = Number(item.current_value ?? item.currentValue ?? 0)
              const recommendedValue = Number(
                item.recommended_value ?? item.recommendedValue ?? item.value ?? 0
              )
              if (!Number.isFinite(recommendedValue)) continue
              targets.push({
                parameter,
                from: currentValue,
                to: recommendedValue,
                unit: item.unit || '',
              })
            }
          }
        }
      } catch {
        mode = 'local'
      }

      // Local recommendations fallback (WOB / RPM / Flow priority)
      if (targets.length === 0) {
        mode = 'local'
        const priorityParams = ['Weight on Bit (WOB)', 'Rotary Speed (RPM)', 'Mud Flow Rate']
        targets = recommendations
          .filter((r) => priorityParams.includes(r.parameter) || r.priority !== 'low')
          .slice(0, 3)
          .map((r) => ({
            parameter: r.parameter,
            from: r.currentValue,
            to: r.recommendedValue,
            unit: r.unit,
          }))
      }

      if (targets.length === 0) {
        const emptyResult: OptimizationRunResult = {
          timestamp: new Date().toISOString(),
          mode,
          success: true,
          message: 'No optimization actions required — parameters already near optimal.',
          applied: [],
        }
        recordRun(emptyResult)
        toast.info('Online optimization', emptyResult.message)
        return
      }

      const result = await applySetpoints(targets, 'Online optimization load')
      const runResult: OptimizationRunResult = {
        timestamp: new Date().toISOString(),
        mode: result.mode === 'local' ? 'local' : mode,
        success: true,
        message:
          result.mode === 'local' || mode === 'local'
            ? `Applied ${result.applied.length} setpoint(s) in local/demo advisory mode`
            : `Applied ${result.applied.length} setpoint(s) via control/optimization API`,
        applied: result.applied,
      }
      recordRun(runResult)
      toast.success(
        'Online optimization load complete',
        `${runResult.message} @ ${new Date(runResult.timestamp).toLocaleTimeString()}`
      )
    } catch (err: any) {
      const failResult: OptimizationRunResult = {
        timestamp: new Date().toISOString(),
        mode: 'local',
        success: false,
        message: err?.message || 'Online optimization load failed',
        applied: [],
      }
      recordRun(failResult)
      toast.error('Online optimization failed', failResult.message)
    } finally {
      setIsRunningLoad(false)
    }
  }, [
    intelligentOperatorEnabled,
    rigId,
    effectiveRealtimeData,
    recommendations,
    applySetpoints,
    recordRun,
  ])

  // Intelligent Operator ON: periodically auto-apply high/medium recommendations
  useEffect(() => {
    if (intelligentOperatorEnabled && recommendations.length > 0) {
      if (aiDrivenIntervalRef.current) {
        clearInterval(aiDrivenIntervalRef.current)
      }

      const applyOptimizations = () => {
        recommendations.forEach((rec) => {
          const recKey = `${rec.parameter}-${rec.recommendedValue.toFixed(2)}`
          if (lastAppliedRecommendations.current.has(recKey)) {
            return
          }

          if (rec.priority === 'high' || rec.priority === 'medium') {
            const existingChange = changes.find(
              (c) => c.parameter === rec.parameter && c.status === 'pending'
            )

            if (!existingChange) {
              createChange({
                type: 'optimization',
                component: 'Drilling Parameters',
                parameter: rec.parameter,
                currentValue: rec.currentValue,
                newValue: rec.recommendedValue,
                unit: rec.unit,
                reason: `Intelligent Operator: ${rec.reason}`,
                priority: rec.priority === 'high' ? 'high' : 'medium',
                autoExecute: true,
              })

              lastAppliedRecommendations.current.add(recKey)
              setTimeout(() => {
                lastAppliedRecommendations.current.delete(recKey)
              }, 30000)
            }
          }
        })
      }

      applyOptimizations()
      aiDrivenIntervalRef.current = setInterval(applyOptimizations, 15000)
    } else {
      if (aiDrivenIntervalRef.current) {
        clearInterval(aiDrivenIntervalRef.current)
        aiDrivenIntervalRef.current = null
      }
    }

    return () => {
      if (aiDrivenIntervalRef.current) {
        clearInterval(aiDrivenIntervalRef.current)
      }
    }
  }, [intelligentOperatorEnabled, recommendations, createChange, changes])

  if (isLoading && !effectiveRealtimeData && !effectiveAnalyticsData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading optimization data...</div>
      </div>
    )
  }

  const nextActionLabel = intelligentOperatorEnabled
    ? recommendations.length > 0
      ? `Next: apply ${recommendations[0].parameter} → ${recommendations[0].recommendedValue.toFixed(1)} ${recommendations[0].unit}`
      : 'Next: monitor — no pending high-priority actions'
    : 'Next: enable Intelligent Operator to schedule optimization actions'

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      {/* Intelligent Operator (اپراتور هوشمند) */}
      <div className="rounded-2xl bg-gradient-to-r from-cyan-500/10 to-emerald-500/10 border-2 border-cyan-500/50 dark:border-cyan-400/50 p-6 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`p-3 rounded-xl ${
                intelligentOperatorEnabled
                  ? 'bg-gradient-to-br from-cyan-500 to-emerald-500 animate-pulse'
                  : 'bg-slate-200 dark:bg-slate-700'
              }`}
            >
              {intelligentOperatorEnabled ? (
                <Sparkles className="w-6 h-6 text-white" />
              ) : (
                <Bot className="w-6 h-6 text-slate-600 dark:text-slate-300" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold flex items-center gap-2 flex-wrap">
                Intelligent Operator
                <span className="text-slate-500 dark:text-slate-400 font-normal text-base">
                  (اپراتور هوشمند)
                </span>
                {intelligentOperatorEnabled && (
                  <span className="px-2 py-1 bg-green-500 text-white text-xs rounded-full animate-pulse">
                    ON
                  </span>
                )}
                {!intelligentOperatorEnabled && (
                  <span className="px-2 py-1 bg-slate-500 text-white text-xs rounded-full">OFF</span>
                )}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {intelligentOperatorEnabled
                  ? 'فعال — می‌تواند بار/دستورات بهینه‌سازی برخط را اجرا کند'
                  : 'خاموش — اجرای بهینه‌سازی برخط غیرفعال است'}
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer self-start lg:self-center">
            <input
              type="checkbox"
              checked={intelligentOperatorEnabled}
              onChange={(e) => {
                const enabled = e.target.checked
                if (enabled) {
                  const ok = window.confirm(
                    'Enable Intelligent Operator (اپراتور هوشمند)?\n\n' +
                      'When ON, the system may execute online optimization loads (WOB/RPM/Flow setpoints).\n' +
                      'Without a live control API this runs in advisory/demo mode only.'
                  )
                  if (!ok) return
                }
                setIntelligentOperatorEnabled(enabled)
              }}
              className="sr-only peer"
            />
            <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cyan-300 dark:peer-focus:ring-cyan-800 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all dark:border-slate-600 peer-checked:bg-gradient-to-r peer-checked:from-cyan-500 peer-checked:to-emerald-500"></div>
          </label>
        </div>

        <div className="mt-4 flex flex-col md:flex-row gap-3">
          <button
            type="button"
            onClick={runOnlineOptimizationLoad}
            disabled={!intelligentOperatorEnabled || isRunningLoad}
            className={`flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold transition-all ${
              !intelligentOperatorEnabled || isRunningLoad
                ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md'
            }`}
            title={
              intelligentOperatorEnabled
                ? 'Execute online optimization load'
                : 'Turn on Intelligent Operator first'
            }
          >
            {isRunningLoad ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            Run Online Optimization Load
            <span className="opacity-80 font-normal">(بار بهینه‌سازی برخط)</span>
          </button>
          {!intelligentOperatorEnabled && (
            <div className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-300">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              Online optimization commands are disabled while Intelligent Operator is OFF.
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 bg-white/60 dark:bg-slate-800/50 rounded-lg border border-cyan-200/60 dark:border-cyan-800">
            <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
              Last optimization action
            </div>
            {lastRun ? (
              <div className="text-sm space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      lastRun.success ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                    }`}
                  >
                    {lastRun.success ? 'Success' : 'Failed'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      lastRun.mode === 'api'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-amber-500 text-white'
                    }`}
                  >
                    {lastRun.mode === 'api' ? 'API' : 'Local / Demo'}
                  </span>
                  <span className="text-xs text-slate-500">
                    {new Date(lastRun.timestamp).toLocaleString()}
                  </span>
                </div>
                <div className="text-slate-700 dark:text-slate-300">{lastRun.message}</div>
                {lastRun.applied.length > 0 && (
                  <ul className="text-xs text-slate-600 dark:text-slate-400 list-disc list-inside">
                    {lastRun.applied.map((a, i) => (
                      <li key={i}>
                        {a.parameter}: {a.from.toFixed(1)} → {a.to.toFixed(1)} {a.unit}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <div className="text-sm text-slate-500">No optimization load has been run yet.</div>
            )}
          </div>
          <div className="p-3 bg-white/60 dark:bg-slate-800/50 rounded-lg border border-cyan-200/60 dark:border-cyan-800">
            <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
              Next / status
            </div>
            <div className="text-sm text-slate-700 dark:text-slate-300">{nextActionLabel}</div>
            {intelligentOperatorEnabled && (
              <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-slate-600 dark:text-slate-400">
                <li>High/medium priority recommendations auto-apply every ~15s</li>
                <li>Manual &quot;Run Online Optimization Load&quot; applies WOB/RPM/Flow setpoints</li>
                <li>Without live APIs, execution is advisory/demo only</li>
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Auto-Execution indicator (tied to Intelligent Operator) */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`p-3 rounded-xl ${
                autoExecutionEnabled ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-700'
              }`}
            >
              {autoExecutionEnabled ? (
                <Bot className="w-6 h-6 text-white" />
              ) : (
                <User className="w-6 h-6 text-slate-600 dark:text-slate-300" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold">Auto-Execution (gated)</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {autoExecutionEnabled
                  ? 'Linked to Intelligent Operator — optimization changes can auto-apply'
                  : 'Disabled while Intelligent Operator is OFF'}
              </p>
            </div>
          </div>
          <div
            className={`w-14 h-7 rounded-full relative opacity-60 cursor-not-allowed ${
              autoExecutionEnabled ? 'bg-cyan-500' : 'bg-slate-200 dark:bg-slate-700'
            }`}
            title="Controlled by Intelligent Operator toggle"
          >
            <div
              className={`absolute top-0.5 h-6 w-6 rounded-full bg-white border border-slate-300 transition-all ${
                autoExecutionEnabled ? 'left-[30px]' : 'left-1'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Optimization Score Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <Target className="w-8 h-8" />
            <span className="text-3xl font-bold">{optimizationScore}%</span>
          </div>
          <div className="text-sm opacity-90">Optimization Score</div>
        </div>

        {potentialImprovements && (
          <>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <TrendingUp className="w-6 h-6 text-green-500" />
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    +{potentialImprovements.ropImprovement.toFixed(1)}%
                  </div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">
                    Potential ROP Improvement
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <Zap className="w-6 h-6 text-yellow-500" />
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    +{potentialImprovements.efficiencyImprovement.toFixed(1)}%
                  </div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">Efficiency Gain</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Current Parameters */}
      {effectiveRealtimeData && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Gauge className="w-5 h-5 text-cyan-500" />
            Current Drilling Parameters
            {!realtimeData && (
              <span className="text-xs text-slate-400 dark:text-slate-500 ml-2">(Demo Data)</span>
            )}
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 bg-slate-50 dark:bg-slate-800/40">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Depth</div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {(effectiveRealtimeData.depth || 0).toFixed(1)} ft
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 bg-slate-50 dark:bg-slate-800/40">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">WOB</div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {(effectiveRealtimeData.wob || 0).toFixed(0)} lbs
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 bg-slate-50 dark:bg-slate-800/40">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">RPM</div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {(effectiveRealtimeData.rpm || 0).toFixed(0)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 bg-slate-50 dark:bg-slate-800/40">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Torque</div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {(effectiveRealtimeData.torque || 0).toFixed(0)} ft-lbs
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 bg-slate-50 dark:bg-slate-800/40">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">ROP</div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {(effectiveRealtimeData.rop || 0).toFixed(1)} ft/hr
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 bg-slate-50 dark:bg-slate-800/40">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Mud Flow</div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {(effectiveRealtimeData.mud_flow || 0).toFixed(0)} gpm
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Optimization Recommendations */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5 text-cyan-500" />
          Optimization Recommendations
          <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
            ({recommendations.length} recommendations)
          </span>
        </h3>

        {recommendations.length === 0 ? (
          <div className="rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-6 py-8 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <div className="text-emerald-700 dark:text-emerald-300 font-semibold mb-1">
              Optimal Configuration
            </div>
            <div className="text-sm text-emerald-600 dark:text-emerald-400">
              All parameters are within optimal range. Excellent performance!
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {recommendations.map((rec, index) => {
              const isIncrease = rec.recommendedValue > rec.currentValue
              const changePercent =
                ((rec.recommendedValue - rec.currentValue) / (rec.currentValue || 1)) * 100
              const priorityColors = {
                high: 'border-red-500/50 bg-red-500/10',
                medium: 'border-amber-500/50 bg-amber-500/10',
                low: 'border-blue-500/50 bg-blue-500/10',
              }
              const priorityIcons = {
                high: AlertCircle,
                medium: Settings,
                low: CheckCircle2,
              }
              const PriorityIcon = priorityIcons[rec.priority]

              return (
                <div
                  key={index}
                  className={`rounded-xl border ${priorityColors[rec.priority]} p-5 transition-all hover:shadow-md`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <PriorityIcon
                        className={`w-5 h-5 ${
                          rec.priority === 'high'
                            ? 'text-red-500'
                            : rec.priority === 'medium'
                              ? 'text-amber-500'
                              : 'text-blue-500'
                        }`}
                      />
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {rec.parameter}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Priority: {rec.priority.toUpperCase()}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        rec.priority === 'high'
                          ? 'bg-red-500 text-white'
                          : rec.priority === 'medium'
                            ? 'bg-amber-500 text-white'
                            : 'bg-blue-500 text-white'
                      }`}
                    >
                      {rec.priority}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                    <div className="rounded-lg bg-white dark:bg-slate-800 px-4 py-3">
                      <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                        Current Value
                      </div>
                      <div className="text-lg font-semibold text-slate-900 dark:text-white">
                        {rec.currentValue.toFixed(2)} {rec.unit}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-slate-800 px-4 py-3">
                      <div className="text-xs text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
                        Recommended Value
                        {isIncrease ? (
                          <ArrowUp className="w-4 h-4 text-green-500" />
                        ) : (
                          <ArrowDown className="w-4 h-4 text-red-500" />
                        )}
                      </div>
                      <div className="text-lg font-semibold text-slate-900 dark:text-white">
                        {rec.recommendedValue.toFixed(2)} {rec.unit}
                        <span
                          className={`ml-2 text-sm ${
                            isIncrease
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          ({isIncrease ? '+' : ''}
                          {changePercent.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg bg-white dark:bg-slate-800 px-4 py-3 mb-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Expected Impact
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {rec.impact}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-sm text-slate-700 dark:text-slate-300">
                      <span className="font-semibold">Reason:</span> {rec.reason}
                    </div>
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      <span className="font-semibold">Expected Improvement:</span>{' '}
                      {rec.expectedImprovement}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-700 mt-3 flex-wrap">
                    <button
                      onClick={() => handleApplyRecommendation(rec, true)}
                      disabled={!intelligentOperatorEnabled}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
                        intelligentOperatorEnabled
                          ? 'bg-cyan-500 hover:bg-cyan-400 text-white'
                          : 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                      title={
                        intelligentOperatorEnabled
                          ? 'Apply recommended setpoint'
                          : 'Enable Intelligent Operator first'
                      }
                    >
                      <Play className="w-4 h-4" />
                      Apply Now
                    </button>
                    {intelligentOperatorEnabled && (
                      <button
                        onClick={() => handleApplyRecommendation(rec, true)}
                        className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-400 text-white rounded-lg text-sm font-semibold"
                      >
                        <Bot className="w-4 h-4" />
                        Auto-Apply
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (!intelligentOperatorEnabled) {
                          toast.warning(
                            'Intelligent Operator is OFF',
                            'Turn on اپراتور هوشمند to execute setpoint changes.'
                          )
                          return
                        }
                        const manualValue = prompt(
                          `Enter new value for ${rec.parameter} (${rec.unit}):`,
                          rec.recommendedValue.toString()
                        )
                        if (manualValue) {
                          const numValue = parseFloat(manualValue)
                          if (!isNaN(numValue)) {
                            createChange({
                              type: 'optimization',
                              component: 'Drilling Parameters',
                              parameter: rec.parameter,
                              currentValue: rec.currentValue,
                              newValue: numValue,
                              unit: rec.unit,
                              reason: `Manual adjustment: ${rec.reason}`,
                              priority:
                                rec.priority === 'high'
                                  ? 'high'
                                  : rec.priority === 'medium'
                                    ? 'medium'
                                    : 'low',
                              autoExecute: true,
                            })
                          }
                        }
                      }}
                      disabled={!intelligentOperatorEnabled}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
                        intelligentOperatorEnabled
                          ? 'bg-slate-500 hover:bg-slate-400 text-white'
                          : 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <User className="w-4 h-4" />
                      Manual Entry
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Change History */}
      {changes.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Settings className="w-5 h-5 text-cyan-500" />
            Change History
          </h3>
          <div className="space-y-2">
            {changes
              .slice(-10)
              .reverse()
              .map((change) => (
                <div
                  key={change.id}
                  className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg text-sm"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    {change.requestedBy === 'ai' ? (
                      <Bot className="w-4 h-4 text-cyan-500" />
                    ) : (
                      <User className="w-4 h-4 text-blue-500" />
                    )}
                    <span className="text-slate-700 dark:text-slate-300">
                      {change.parameter}: {change.currentValue} {change.unit} → {change.newValue}{' '}
                      {change.unit}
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

      <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
          <Droplets className="w-4 h-4 text-cyan-500" />
          Optimization Notes / Safety
        </h3>
        <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-1 list-disc list-inside">
          <li>
            Intelligent Operator must be ON to execute online optimization load or apply setpoints
          </li>
          <li>
            Without a live control API, actions run in local/demo advisory mode (no real hardware
            actuation)
          </li>
          <li>High-priority recommendations should be reviewed by the operator</li>
          <li>
            Predicted improvements are calculated from statistical / empirical models and RL
            endpoints when available
          </li>
        </ul>
      </div>
    </div>
  )
}
