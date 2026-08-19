import { useState, ReactNode } from 'react'
import {
  BookOpen,
  Cpu,
  Database,
  Network,
  Radio,
  Shield,
  Gauge,
  Activity,
  Layers,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'

interface Section {
  id: string
  title: string
  icon: typeof BookOpen
  content: ReactNode
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
      <span className="text-slate-500 dark:text-slate-400 text-sm">{label}</span>
      <span className="text-sm font-medium text-end">{value}</span>
    </div>
  )
}

const SECTIONS: Section[] = [
  {
    id: 'overview',
    title: 'Overview',
    icon: BookOpen,
    content: (
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
        i-Drill is an intelligent drilling monitoring and control platform. It streams simulated (or, once a
        real protocol connector is configured, field-instrumented) drilling telemetry through a live pipeline,
        persists it, and layers prediction, anomaly detection, and optimization on top of it - surfaced across
        the dashboards, tabs, and equipment-monitoring views in this app.
      </p>
    ),
  },
  {
    id: 'pipeline',
    title: 'Data Pipeline',
    icon: Network,
    content: (
      <div className="space-y-2">
        <Row label="Generation" value="Producer.py generates simulated sensor readings and publishes them" />
        <Row label="Message bus" value="Apache Kafka (topic: rig.sensor.stream), coordinated by Zookeeper" />
        <Row label="Consumption" value="A backend Data Bridge consumes Kafka, persists to PostgreSQL, and broadcasts to connected dashboards over WebSocket in real time" />
        <Row label="Fallback" value="If Kafka is unreachable, the backend streams clearly-labeled simulated data instead of failing silently" />
        <Row label="Raw view" value="See the SCADA/PLC Raw Data page for the complete unfiltered feed" />
      </div>
    ),
  },
  {
    id: 'algorithms',
    title: 'Algorithms & AI/ML',
    icon: Cpu,
    content: (
      <div className="space-y-2">
        <Row label="RUL prediction" value="LSTM / Transformer / CNN-LSTM models (PyTorch, bundled in the backend image) - a real prediction still requires a trained model checkpoint; without one, RUL is reported as unavailable rather than showing an untrained model's output" />
        <Row label="Anomaly detection" value="Isolation Forest (scikit-learn), per-equipment, trained on rolling historical windows" />
        <Row label="Reinforcement learning" value="PPO / SAC agents (Stable-Baselines3) trained against a physics-based drilling environment for real-time drilling optimization" />
        <Row label="Formation/DVR validation" value="Rule-based Data Validation & Reconciliation (DVR) pipeline for reconciling and flagging sensor records" />
        <Row label="Experiment tracking" value="MLflow tracks model versions, parameters, and metrics" />
      </div>
    ),
  },
  {
    id: 'protocols',
    title: 'Hardware & Protocols',
    icon: Radio,
    content: (
      <div className="space-y-2">
        <Row label="Industrial protocols" value="Modbus, OPC-UA, and MQTT connectors for wiring in real SCADA/PLC/field instrumentation" />
        <Row label="Simulated instrumentation" value="Drilling parameters (WOB, RPM, torque, ROP), mud system, formation/LWD-MWD (gamma ray, resistivity, density, porosity), and rig-top equipment (mud pumps, top drive, rotary table, drawworks, shale shaker, crown block, BOP, power system)" />
        <Row label="Data loggers" value="Sensor readings are persisted to PostgreSQL as a continuous historical log, queryable per rig/time range" />
      </div>
    ),
  },
  {
    id: 'monitoring',
    title: 'Monitoring & Observability',
    icon: Activity,
    content: (
      <div className="space-y-2">
        <Row label="Metrics" value="Prometheus-compatible metrics endpoint (/metrics) for scraping request rates, latencies, and system health" />
        <Row label="Health checks" value="/health endpoint reports database, cache, and message-bus connectivity" />
        <Row label="Real-time alerts" value="Threshold and anomaly-based alerts (30-day / 2-week / 3-day RUL staging, plus critical), surfaced in-app and via WebSocket" />
        <Row label="Logging" value="Structured application logs, plus a scheduled database backup service" />
      </div>
    ),
  },
  {
    id: 'stack',
    title: 'Technology Stack',
    icon: Layers,
    content: (
      <div className="space-y-2">
        <Row label="Backend" value="Python 3.12, FastAPI, SQLAlchemy" />
        <Row label="Database / Cache" value="PostgreSQL, Redis" />
        <Row label="Messaging" value="Apache Kafka + Zookeeper" />
        <Row label="Frontend" value="React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, Recharts" />
        <Row label="Real-time transport" value="WebSocket" />
        <Row label="Deployment" value="Docker Compose (all services containerized; runs fully offline once images are pulled)" />
      </div>
    ),
  },
  {
    id: 'security',
    title: 'Security',
    icon: Shield,
    content: (
      <div className="space-y-2">
        <Row label="Authentication" value="JWT access + refresh tokens in httpOnly cookies" />
        <Row label="Authorization" value="Role-based access control (viewer / operator / engineer / maintenance)" />
        <Row label="Rate limiting" value="Per-endpoint request limits (in-memory in development, Redis-backed in production)" />
        <Row label="Secrets" value="No hardcoded credentials - SECRET_KEY and database/admin passwords must be set via environment variables, validated against common insecure patterns" />
      </div>
    ),
  },
  {
    id: 'pages',
    title: 'Dashboard Pages',
    icon: Gauge,
    content: (
      <div className="space-y-2">
        <Row label="Real-Time Monitoring" value="Live drilling parameters, kick/anomaly detection" />
        <Row label="LWD/MWD" value="Live formation-evaluation data (gamma ray, resistivity, density, porosity)" />
        <Row label="Equipment Monitoring" value="Per-equipment normal-range status, RUL, and mud pump A/B auto-failover" />
        <Row label="SCADA/PLC Raw Data" value="The complete unfiltered field-instrumentation feed" />
        <Row label="Admin / Engineer Dashboards" value="Fleet overview, RUL, RL/optimization output" />
        <Row label="PDM" value="Predictive maintenance recommendations, with manual or auto-execution" />
        <Row label="Predictions, Maintenance, Reporting, Historical Data" value="Model-driven forecasts, alert management, exports, and trend history" />
      </div>
    ),
  },
]

export default function UserGuide() {
  const [expanded, setExpanded] = useState<Set<string>>(new Set(['overview']))

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <BookOpen className="w-8 h-8 text-cyan-500" /> User Guide
        </h1>
        <p className="text-slate-500 dark:text-slate-300">
          Technologies, algorithms, and architecture behind i-Drill, and a directory of what each dashboard page
          shows.
        </p>
      </div>

      <div className="space-y-3">
        {SECTIONS.map((section) => {
          const Icon = section.icon
          const isOpen = expanded.has(section.id)
          return (
            <div key={section.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <button
                onClick={() => toggle(section.id)}
                className="w-full flex items-center justify-between px-6 py-4 text-start"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                  <span className="font-semibold">{section.title}</span>
                </div>
                {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
              {isOpen && <div className="px-6 pb-5">{section.content}</div>}
            </div>
          )
        })}
      </div>

      <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 p-6">
        <div className="flex items-center gap-2 mb-2">
          <Database className="w-4 h-4 text-cyan-500" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">A note on honesty</h3>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Any panel showing simulated or demo data is labeled as such in the UI. RUL predictions and Isolation
          Forest anomaly scores are only shown once the underlying models are actually available and have
          produced a real result - a component with no data yet is shown as "unavailable", never a fabricated
          number. This also applies to RUL specifically: PyTorch is bundled so the LSTM/Transformer/CNN-LSTM
          models can run, but until a trained checkpoint is placed in the model directory, RUL is reported as
          unavailable rather than showing the meaningless output of an untrained network.
        </p>
      </div>
    </div>
  )
}
