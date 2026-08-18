import { useCallback, useEffect, useState } from 'react'

const ENABLED_KEY = 'i-drill-intelligent-operator-enabled'
const LAST_RUN_KEY = 'i-drill-intelligent-operator-last-run'
const EVENT_NAME = 'intelligentOperatorChange'

export interface AppliedSetpoint {
  parameter: string
  from: number
  to: number
  unit: string
}

export interface OptimizationRunResult {
  timestamp: string
  mode: 'api' | 'local'
  success: boolean
  message: string
  applied: AppliedSetpoint[]
}

function readEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_KEY) === 'true'
  } catch {
    return false
  }
}

function readLastRun(): OptimizationRunResult | null {
  try {
    const raw = localStorage.getItem(LAST_RUN_KEY)
    if (!raw) return null
    return JSON.parse(raw) as OptimizationRunResult
  } catch {
    return null
  }
}

/**
 * Persistent Intelligent Operator (اپراتور هوشمند) gate.
 * When enabled, online optimization load/commands may execute.
 */
export function useIntelligentOperator() {
  const [enabled, setEnabledState] = useState<boolean>(readEnabled)
  const [lastRun, setLastRunState] = useState<OptimizationRunResult | null>(readLastRun)

  const setEnabled = useCallback((value: boolean) => {
    setEnabledState(value)
    try {
      localStorage.setItem(ENABLED_KEY, String(value))
    } catch {
      // ignore quota / private mode
    }
    window.dispatchEvent(
      new CustomEvent(EVENT_NAME, {
        detail: { enabled: value },
      })
    )
  }, [])

  const recordRun = useCallback((run: OptimizationRunResult) => {
    setLastRunState(run)
    try {
      localStorage.setItem(LAST_RUN_KEY, JSON.stringify(run))
    } catch {
      // ignore
    }
    window.dispatchEvent(
      new CustomEvent(EVENT_NAME, {
        detail: { lastRun: run },
      })
    )
  }, [])

  useEffect(() => {
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (typeof detail?.enabled === 'boolean') {
        setEnabledState(detail.enabled)
      }
      if (detail?.lastRun) {
        setLastRunState(detail.lastRun as OptimizationRunResult)
      }
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === ENABLED_KEY) {
        setEnabledState(e.newValue === 'true')
      }
      if (e.key === LAST_RUN_KEY && e.newValue) {
        try {
          setLastRunState(JSON.parse(e.newValue) as OptimizationRunResult)
        } catch {
          // ignore
        }
      }
    }

    window.addEventListener(EVENT_NAME, onCustom as EventListener)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(EVENT_NAME, onCustom as EventListener)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return { enabled, setEnabled, lastRun, recordRun }
}
