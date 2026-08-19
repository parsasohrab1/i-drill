// Shared rule-based intelligence for raw SCADA/PLC sensor fields.
// These are the same engineering normal-operating ranges used by the
// Equipment Monitoring page's per-component status cards, applied here to
// the raw field stream so the "raw data" page isn't purely unprocessed -
// every numeric field gets a deterministic in-range/out-of-range verdict,
// and fields that map to a monitored component are cross-referenced with
// that component's live anomaly-detection/RUL result instead of inventing
// a second, separate signal.

export type FieldStatus = 'normal' | 'warning' | 'critical' | 'unknown'

export interface FieldRange {
  min: number
  max: number
}

export const FIELD_RANGES: Record<string, FieldRange> = {
  // wob/torque/rop/mud_temperature match RealTimeMonitoring.tsx's
  // SENSOR_RANGES (this app's other canonical range table); the rest
  // match Equipment Monitoring's EQUIPMENT ranges, per the module doc
  // comment above.
  wob: { min: 40000, max: 50000 },
  rpm: { min: 60, max: 200 },
  torque: { min: 7000, max: 9000 },
  rop: { min: 20, max: 30 },
  mud_flow_rate: { min: 600, max: 700 },
  mud_pressure: { min: 2500, max: 3200 },
  mud_temperature: { min: 70, max: 85 },
  mud_density: { min: 1000, max: 1600 },
  mud_viscosity: { min: 30, max: 60 },
  mud_ph: { min: 8, max: 11 },
  power_consumption: { min: 100, max: 300 },
  vibration_level: { min: 0, max: 3.5 },
  bit_temperature: { min: 80, max: 130 },
  motor_temperature: { min: 60, max: 100 },
  hook_load: { min: 100000, max: 140000 },
  block_position: { min: 0, max: 200 },
}

// Raw field key -> Equipment Monitoring component id, for fields that
// already have a monitored component carrying real RUL / anomaly-detection
// output.
export const FIELD_TO_COMPONENT: Record<string, string> = {
  mud_pressure: 'mud_pump',
  motor_temperature: 'top_drive',
  rpm: 'rotary_table',
  hook_load: 'drawworks',
  vibration_level: 'shale_shaker',
  block_position: 'crown_block',
  mud_flow_rate: 'mud_system',
  power_consumption: 'power_system',
  bit_temperature: 'drill_bit',
}

export function getFieldStatus(value: number | undefined, range?: FieldRange): FieldStatus {
  if (value === undefined || value === null || Number.isNaN(value)) return 'unknown'
  if (!range) return 'unknown'
  const mid = (range.min + range.max) / 2
  const half = (range.max - range.min) / 2 || 1
  const deviation = Math.abs(value - mid) / half
  if (deviation > 1.3) return 'critical'
  if (deviation > 1 || value < range.min || value > range.max) return 'warning'
  return 'normal'
}

export const STATUS_DOT_CLASS: Record<FieldStatus, string> = {
  normal: 'bg-emerald-500',
  warning: 'bg-amber-500',
  critical: 'bg-red-500',
  unknown: 'bg-slate-300 dark:bg-slate-600',
}

export const STATUS_TEXT_CLASS: Record<FieldStatus, string> = {
  normal: 'text-emerald-600 dark:text-emerald-400',
  warning: 'text-amber-600 dark:text-amber-400',
  critical: 'text-red-600 dark:text-red-400',
  unknown: 'text-slate-400',
}
