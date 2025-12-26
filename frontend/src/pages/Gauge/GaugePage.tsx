import { useState, useEffect } from 'react'
import { CircularGauge, LinearGauge } from '@/components/Gauges'

export default function GaugePage() {
  const [sensorData, setSensorData] = useState({
    // Drilling Parameters
    wob: 0,              // Weight on Bit (lbs)
    rpm: 0,              // Rotary Speed (rpm)
    torque: 0,           // Torque (ft-lbs)
    rop: 0,              // Rate of Penetration (ft/hr)
    depth: 0,            // Current Depth (ft)
    hookLoad: 0,         // Hook Load (lbs)
    // Pressure Parameters
    mudPressure: 0,      // Mud Pressure (psi)
    standpipePressure: 0, // Standpipe Pressure (psi)
    casingPressure: 0,   // Casing Pressure (psi)
    annulusPressure: 0,  // Annulus Pressure (psi)
    pumpPressure: 0,    // Pump Pressure (psi)
    // Flow Parameters
    mudFlow: 0,          // Mud Flow Rate (gpm)
    // Temperature Parameters
    mudTemperature: 0,   // Mud Temperature (°C)
    bitTemperature: 0,   // Bit Temperature (°C)
    motorTemperature: 0, // Motor Temperature (°C)
    surfaceTemperature: 0, // Surface Temperature (°C)
    // Mud Properties
    mudDensity: 0,       // Mud Density (ppg)
    mudViscosity: 0      // Mud Viscosity (cP)
  })

  // Simulate real-time data updates with drilling parameters
  useEffect(() => {
    const interval = setInterval(() => {
      setSensorData({
        // Drilling Parameters (realistic ranges)
        wob: 15000 + Math.random() * 35000,        // 15,000 - 50,000 lbs
        rpm: 80 + Math.random() * 120,             // 80 - 200 rpm
        torque: 5000 + Math.random() * 15000,      // 5,000 - 20,000 ft-lbs
        rop: 10 + Math.random() * 30,              // 10 - 40 ft/hr
        depth: 5000 + Math.random() * 5000,       // 5,000 - 10,000 ft
        hookLoad: 120000 + Math.random() * 30000,  // 120,000 - 150,000 lbs
        // Pressure Parameters
        mudPressure: 2500 + Math.random() * 2000,   // 2,500 - 4,500 psi
        standpipePressure: 2800 + Math.random() * 1200, // 2,800 - 4,000 psi
        casingPressure: 2000 + Math.random() * 1000,    // 2,000 - 3,000 psi
        annulusPressure: 2200 + Math.random() * 800,    // 2,200 - 3,000 psi
        pumpPressure: 3000 + Math.random() * 1500,      // 3,000 - 4,500 psi
        // Flow Parameters
        mudFlow: 600 + Math.random() * 600,        // 600 - 1,200 gpm
        // Temperature Parameters
        mudTemperature: 60 + Math.random() * 30,   // 60 - 90 °C
        bitTemperature: 100 + Math.random() * 30,  // 100 - 130 °C
        motorTemperature: 70 + Math.random() * 30, // 70 - 100 °C
        surfaceTemperature: 20 + Math.random() * 15, // 20 - 35 °C
        // Mud Properties
        mudDensity: 10 + Math.random() * 6,        // 10 - 16 ppg
        mudViscosity: 20 + Math.random() * 30       // 20 - 50 cP
      })
    }, 1000)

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

