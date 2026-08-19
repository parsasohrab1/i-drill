import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react'

export type RigType = 'onshore' | 'offshore' | 'workover'
export type OperationType = 'production' | 'workover' | 'acidizing' | 'development' | 'observation'

export const RIG_TYPES: RigType[] = ['onshore', 'offshore', 'workover']
export const OPERATION_TYPES: OperationType[] = [
  'production',
  'workover',
  'acidizing',
  'development',
  'observation',
]

interface RigConfigContextValue {
  rigType: RigType
  setRigType: (rigType: RigType) => void
  operationType: OperationType
  setOperationType: (operationType: OperationType) => void
}

const RIG_TYPE_STORAGE_KEY = 'idrill-rig-type'
const OPERATION_TYPE_STORAGE_KEY = 'idrill-operation-type'
const DEFAULT_RIG_TYPE: RigType = 'onshore'
const DEFAULT_OPERATION_TYPE: OperationType = 'production'

const RigConfigContext = createContext<RigConfigContextValue | undefined>(undefined)

export function RigConfigProvider({ children }: { children: ReactNode }) {
  const [rigType, setRigType] = useState<RigType>(() => {
    if (typeof window === 'undefined') return DEFAULT_RIG_TYPE
    const stored = window.localStorage.getItem(RIG_TYPE_STORAGE_KEY) as RigType | null
    return stored && RIG_TYPES.includes(stored) ? stored : DEFAULT_RIG_TYPE
  })

  const [operationType, setOperationType] = useState<OperationType>(() => {
    if (typeof window === 'undefined') return DEFAULT_OPERATION_TYPE
    const stored = window.localStorage.getItem(OPERATION_TYPE_STORAGE_KEY) as OperationType | null
    return stored && OPERATION_TYPES.includes(stored) ? stored : DEFAULT_OPERATION_TYPE
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.localStorage.setItem(RIG_TYPE_STORAGE_KEY, rigType)
  }, [rigType])

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.localStorage.setItem(OPERATION_TYPE_STORAGE_KEY, operationType)
  }, [operationType])

  const value = useMemo(
    () => ({ rigType, setRigType, operationType, setOperationType }),
    [rigType, operationType]
  )

  return <RigConfigContext.Provider value={value}>{children}</RigConfigContext.Provider>
}

export function useRigConfig() {
  const ctx = useContext(RigConfigContext)
  if (!ctx) {
    throw new Error('useRigConfig must be used within RigConfigProvider')
  }
  return ctx
}
