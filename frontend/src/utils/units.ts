/**
 * Central measurement-unit map for i-Drill displays.
 * Matches backend SensorDataPoint conventions (ft, lbs, ft/hr, psi, gpm, °C, …).
 */

export const MEASUREMENT_UNITS = {
  // Depth / position
  depth: 'ft',
  bit_depth: 'ft',
  block_position: 'ft',
  tvd: 'm',
  md: 'm',
  open_hole: 'm',
  bit_to_sensor: 'm',
  loss_zone: 'm',

  // Mechanical drilling
  wob: 'lbs',
  wob_klbs: 'klbs',
  rpm: 'rpm',
  torque: 'ft-lbs',
  torque_kftlbs: 'kft-lbs',
  rop: 'ft/hr',
  hook_load: 'lbs',
  hookLoad: 'lbs',

  // Pressure
  mud_pressure: 'psi',
  mudPressure: 'psi',
  standpipe_pressure: 'psi',
  standpipePressure: 'psi',
  casing_pressure: 'psi',
  casingPressure: 'psi',
  annulus_pressure: 'psi',
  annulusPressure: 'psi',
  pump_pressure: 'psi',
  pumpPressure: 'psi',
  downhole_pressure: 'psi',
  pressure: 'psi',
  spp: 'psi',

  // Flow
  mud_flow: 'gpm',
  mudFlow: 'gpm',
  flow_in: 'gpm',
  flow_out: 'gpm',
  flow_rate: 'gpm',
  annular_velocity: 'm/min',

  // Temperature
  mud_temperature: '°C',
  mudTemperature: '°C',
  bit_temperature: '°C',
  bitTemperature: '°C',
  motor_temperature: '°C',
  motorTemperature: '°C',
  surface_temperature: '°C',
  surfaceTemperature: '°C',
  internal_temperature: '°C',
  temperature_lwd: '°C',
  downhole_temp: '°C',
  temperature: '°C',
  temperature_f: '°F',

  // Mud / fluid
  mud_density: 'ppg',
  mudDensity: 'ppg',
  mud_weight: 'ppg',
  mud_weight_ppg: 'ppg',
  mud_viscosity: 'cP',
  mudViscosity: 'cP',
  plastic_viscosity: 'cP',
  ecd: 'ppg',
  esd: 'ppg',
  ECD_ppg: 'ppg',
  ESD_ppg: 'ppg',
  pore_pressure_ppg: 'ppg',
  fracture_gradient_ppg: 'ppg',
  cement_density_ppg: 'ppg',
  density_sg: 'SG',
  yield_point: 'lb/100ft²',
  api_fluid_loss: 'ml',
  hthp_fluid_loss: 'ml',
  chlorides: 'mg/L',
  mbt: 'ppb',
  lcm: 'ppb',
  funnel_viscosity: 's',
  pit_gain_loss: 'bbl/h',
  solids: '%',

  // Vibration / dynamics
  vibration: 'g',
  vibration_level: 'g',
  vibration_lat: 'g',
  vibration_axial: 'g',
  vibration_tors: 'g',
  stick_slip: '-',
  shock_level: 'level',
  rpm_downhole: 'rpm',

  // Directional / MWD
  inclination: 'deg',
  azimuth: 'deg',
  inc: 'deg',
  azi: 'deg',
  dls: '°/30m',
  toolface: 'deg',
  gtf: 'deg',
  mtf: 'deg',
  formation_dip: 'deg',
  survey_age: 'min',

  // LWD logs
  gamma_ray: 'API',
  resistivity: 'ohm·m',
  resistivity_shallow: 'ohm·m',
  resistivity_medium: 'ohm·m',
  resistivity_deep: 'ohm·m',
  density: 'g/cc',
  porosity: '%',
  neutron_porosity: '%',
  sonic: 'μs/ft',
  sonic_dtc: 'μs/ft',
  sonic_dts: 'μs/ft',
  caliper: 'in',
  bit_size: 'in',
  pef: 'b/e',
  image_coverage: '%',

  // Telemetry / power / misc
  pulse_quality: '%',
  data_rate: 'bps',
  signal_noise: 'dB',
  battery: '%',
  power_consumption: 'kW',
  power_mwh: 'MWh',
  drilling_time: 'hours',
  rop_efficiency: '%',
  energy_efficiency: 'm/kWh',
  drilling_efficiency_index: 'index',
} as const

export type MeasurementKey = keyof typeof MEASUREMENT_UNITS

/** Resolve unit string for a parameter key (supports snake_case / camelCase aliases). */
export function getUnit(key: string): string {
  if (!key) return ''
  const direct = MEASUREMENT_UNITS[key as MeasurementKey]
  if (direct) return direct

  // Normalize camelCase → snake_case
  const snake = key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase()
  return MEASUREMENT_UNITS[snake as MeasurementKey] ?? ''
}

/** "Label (unit)" for axes, legends, and column headers. */
export function labelWithUnit(label: string, key: string): string {
  const unit = getUnit(key)
  return unit ? `${label} (${unit})` : label
}

/** Format a numeric value with its unit, e.g. "45000 lbs". */
export function formatWithUnit(
  value: number | null | undefined,
  key: string,
  decimals = 1
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '--'
  const unit = getUnit(key)
  const formatted = value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return unit ? `${formatted} ${unit}` : formatted
}

/** Recharts tooltip formatter: (value) => [display, name] */
export function unitTooltipFormatter(key: string, name?: string, decimals = 2) {
  const unit = getUnit(key)
  return (value: number) => {
    const display =
      value === null || value === undefined
        ? '--'
        : `${Number(value).toFixed(decimals)}${unit ? ` ${unit}` : ''}`
    return [display, name ?? key] as [string, string]
  }
}
