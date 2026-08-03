import { useState, useEffect, useRef } from 'react'
import { CircularGauge, LinearGauge } from '@/components/Gauges'

type GaugeSensorState = {
  wob: number
  rpm: number
  torque: number
  rop: number
  depth: number
  hookLoad: number
  mudPressure: number
  standpipePressure: number
  casingPressure: number
  annulusPressure: number
  pumpPressure: number
  mudFlow: number
  mudTemperature: number
  bitTemperature: number
  motorTemperature: number
  surfaceTemperature: number
  mudDensity: number
  mudViscosity: number
}

const INITIAL_SENSOR_DATA: GaugeSensorState = {
  wob: 32000,
  rpm: 140,
  torque: 11000,
  rop: 24,
  depth: 5100,
  hookLoad: 128000,
  mudPressure: 2800,
  standpipePressure: 3000,
  casingPressure: 2300,
  annulusPressure: 2450,
  pumpPressure: 3200,
  mudFlow: 650,
  mudTemperature: 75,
  bitTemperature: 112,
  motorTemperature: 88,
  surfaceTemperature: 27,
  mudDensity: 12.5,
  mudViscosity: 32,
}

function nudge(value: number, amplitude: number, min: number, max: number) {
  const next = value + (Math.random() - 0.5) * 2 * amplitude
  return Math.min(max, Math.max(min, next))
}

export default function GaugePage() {
  const [sensorData, setSensorData] = useState<GaugeSensorState>(INITIAL_SENSOR_DATA)
  const sensorRef = useRef(INITIAL_SENSOR_DATA)

  // Smooth real-time drift instead of random jumps every second
  useEffect(() => {
    const interval = setInterval(() => {
      const prev = sensorRef.current
      const next: GaugeSensorState = {
        wob: nudge(prev.wob, 400, 20000, 48000),
        rpm: nudge(prev.rpm, 2.5, 100, 190),
        torque: nudge(prev.torque, 180, 7000, 16000),
        rop: nudge(prev.rop, 0.6, 12, 36),
        depth: Math.min(12000, prev.depth + 0.05 + Math.random() * 0.08),
        hookLoad: nudge(prev.hookLoad, 500, 115000, 145000),
        mudPressure: nudge(prev.mudPressure, 25, 2400, 3800),
        standpipePressure: nudge(prev.standpipePressure, 25, 2600, 3900),
        casingPressure: nudge(prev.casingPressure, 20, 1800, 3000),
        annulusPressure: nudge(prev.annulusPressure, 20, 2000, 3000),
        pumpPressure: nudge(prev.pumpPressure, 30, 2800, 4200),
        mudFlow: nudge(prev.mudFlow, 8, 550, 900),
        mudTemperature: nudge(prev.mudTemperature, 0.4, 60, 95),
        bitTemperature: nudge(prev.bitTemperature, 0.5, 95, 130),
        motorTemperature: nudge(prev.motorTemperature, 0.4, 70, 110),
        surfaceTemperature: nudge(prev.surfaceTemperature, 0.2, 18, 40),
        mudDensity: nudge(prev.mudDensity, 0.05, 10, 16),
        mudViscosity: nudge(prev.mudViscosity, 0.3, 20, 50),
      }
      sensorRef.current = next
      setSensorData(next)
    }, 1500)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen bg-black text-white p-6">
      {/* Header Dropdowns */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex gap-4">
          <select className="bg-gray-800 border border-gray-600 px-4 py-2 rounded text-sm">
            <option>System</option>
          </select>
          <select className="bg-gray-800 border border-gray-600 px-4 py-2 rounded text-sm">
            <option>Gauge_parameter</option>
          </select>
          <select className="bg-gray-800 border border-gray-600 px-4 py-2 rounded text-sm">
            <option>sensor_parameter</option>
          </select>
        </div>
      </div>

      {/* Main Drilling Parameters */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-green-400 italic mb-4">Drilling Parameters</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <CircularGauge
            label="WOB"
            value={sensorData.wob}
            min={0}
            max={50000}
            unit="lbs"
          />
          <CircularGauge
            label="RPM"
            value={sensorData.rpm}
            min={0}
            max={200}
            unit="rpm"
          />
          <CircularGauge
            label="Torque"
            value={sensorData.torque}
            min={0}
            max={20000}
            unit="ft-lbs"
          />
          <CircularGauge
            label="ROP"
            value={sensorData.rop}
            min={0}
            max={50}
            unit="ft/hr"
          />
        </div>
      </div>

      {/* Pressure Monitoring */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-green-400 italic mb-4">Pressure Monitoring</h2>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
          <CircularGauge
            label="Mud Pressure"
            value={sensorData.mudPressure}
            min={0}
            max={5000}
            unit="psi"
          />
          <CircularGauge
            label="Standpipe"
            value={sensorData.standpipePressure}
            min={0}
            max={5000}
            unit="psi"
          />
          <CircularGauge
            label="Casing"
            value={sensorData.casingPressure}
            min={0}
            max={3000}
            unit="psi"
          />
          <CircularGauge
            label="Annulus"
            value={sensorData.annulusPressure}
            min={0}
            max={3000}
            unit="psi"
          />
          <CircularGauge
            label="Pump"
            value={sensorData.pumpPressure}
            min={0}
            max={5000}
            unit="psi"
          />
        </div>
      </div>

      {/* Flow and Load Parameters */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-green-400 italic mb-4">Flow & Load</h2>
        <div className="grid grid-cols-2 gap-6">
          <LinearGauge
            label="Mud Flow Rate"
            value={sensorData.mudFlow}
            min={0}
            max={2000}
            unit="gpm"
          />
          <LinearGauge
            label="Hook Load"
            value={sensorData.hookLoad}
            min={100000}
            max={200000}
            unit="lbs"
          />
        </div>
      </div>

      {/* Temperature Monitoring */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-green-400 italic mb-4">Temperature Monitoring</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <LinearGauge
            label="Mud Temperature"
            value={sensorData.mudTemperature}
            min={20}
            max={150}
            unit="°C"
          />
          <LinearGauge
            label="Bit Temperature"
            value={sensorData.bitTemperature}
            min={50}
            max={200}
            unit="°C"
          />
          <LinearGauge
            label="Motor Temperature"
            value={sensorData.motorTemperature}
            min={40}
            max={120}
            unit="°C"
          />
          <LinearGauge
            label="Surface Temperature"
            value={sensorData.surfaceTemperature}
            min={0}
            max={50}
            unit="°C"
          />
        </div>
      </div>

      {/* Mud Properties */}
      <div className="mt-8">
        <h2 className="text-xl font-bold text-green-400 italic mb-4">Mud Properties</h2>
        <div className="grid grid-cols-2 gap-6">
          <LinearGauge
            label="Mud Density"
            value={sensorData.mudDensity}
            min={8}
            max={20}
            unit="ppg"
          />
          <LinearGauge
            label="Mud Viscosity"
            value={sensorData.mudViscosity}
            min={1}
            max={100}
            unit="cP"
          />
        </div>
      </div>

      {/* Depth Display */}
      <div className="mt-8">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-600">
          <h2 className="text-xl font-bold text-green-400 italic mb-4">Current Depth</h2>
          <div className="text-center">
            <div className="text-6xl font-mono font-bold text-cyan-400">
              {sensorData.depth.toFixed(1)}
            </div>
            <div className="text-2xl text-gray-400 mt-2">feet</div>
          </div>
        </div>
      </div>
    </div>
  )
}

