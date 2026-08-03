import { useMemo, useState } from 'react'
import { CheckCircle2, Circle, ClipboardList, RotateCcw, Shield, Wrench, Layers } from 'lucide-react'
import { Card, Button } from '@/components/UI'

type ChecklistItem = {
  id: string
  label: string
  hint?: string
  critical?: boolean
}

type ChecklistGroup = {
  id: string
  title: string
  description: string
  icon: typeof ClipboardList
  items: ChecklistItem[]
}

const CHECKLISTS: ChecklistGroup[] = [
  {
    id: 'pre-tour',
    title: 'Pre-Tour Checklist',
    description: 'Verify readiness before starting the tour',
    icon: ClipboardList,
    items: [
      { id: 'pt1', label: 'Handover briefing completed with previous crew', critical: true },
      { id: 'pt2', label: 'Well control equipment status reviewed', critical: true },
      { id: 'pt3', label: 'Mud properties within target range', hint: 'Density, viscosity, pH' },
      { id: 'pt4', label: 'Sensor & telemetry channels online', critical: true },
      { id: 'pt5', label: 'Emergency stop and ESD tested', critical: true },
      { id: 'pt6', label: 'Bit / BHA configuration confirmed vs. program' },
      { id: 'pt7', label: 'Alarm thresholds verified for current section' },
      { id: 'pt8', label: 'PPE and muster stations confirmed' },
    ],
  },
  {
    id: 'safety',
    title: 'Safety & Well Control',
    description: 'Critical barriers and safety systems',
    icon: Shield,
    items: [
      { id: 'sf1', label: 'BOP stack pressure test valid', critical: true },
      { id: 'sf2', label: 'Kill / choke lines lined up and clear', critical: true },
      { id: 'sf3', label: 'Gas detection systems operational', critical: true },
      { id: 'sf4', label: 'Fire & gas panel status green' },
      { id: 'sf5', label: 'Trip tank and pit volume monitoring active' },
      { id: 'sf6', label: 'H2S / CO2 contingency procedures briefed' },
      { id: 'sf7', label: 'Escape routes and eye-wash stations clear' },
    ],
  },
  {
    id: 'equipment',
    title: 'Equipment Readiness',
    description: 'Top drive, pumps, and surface systems',
    icon: Wrench,
    items: [
      { id: 'eq1', label: 'Top drive / rotary system inspected', critical: true },
      { id: 'eq2', label: 'Mud pumps A/B ready with spare liner kit' },
      { id: 'eq3', label: 'Drawworks brakes and auto-driller checked', critical: true },
      { id: 'eq4', label: 'Shakers and solids control online' },
      { id: 'eq5', label: 'Hydraulic / air supply pressures OK' },
      { id: 'eq6', label: 'Power generation redundancy confirmed' },
      { id: 'eq7', label: 'Spare sensors and critical parts available' },
    ],
  },
  {
    id: 'section',
    title: 'Section Start Checklist',
    description: 'Before drilling ahead in a new section',
    icon: Layers,
    items: [
      { id: 'sc1', label: 'Casing / liner integrity verified', critical: true },
      { id: 'sc2', label: 'Mud weight program for section loaded', critical: true },
      { id: 'sc3', label: 'ROP / WOB / RPM operating envelope set' },
      { id: 'sc4', label: 'Survey / MWD tool string validated' },
      { id: 'sc5', label: 'Formation hazards reviewed (losses, kicks, H2S)' },
      { id: 'sc6', label: 'Connection practices briefed with floor crew' },
    ],
  },
]

function loadChecked(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem('i-drill-checklist-state')
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export default function Checklist() {
  const [activeGroup, setActiveGroup] = useState(CHECKLISTS[0].id)
  const [checked, setChecked] = useState<Record<string, boolean>>(loadChecked)

  const group = CHECKLISTS.find((g) => g.id === activeGroup) ?? CHECKLISTS[0]

  const progress = useMemo(() => {
    const total = group.items.length
    const done = group.items.filter((item) => checked[item.id]).length
    const criticalLeft = group.items.filter((item) => item.critical && !checked[item.id]).length
    return { total, done, percent: total ? Math.round((done / total) * 100) : 0, criticalLeft }
  }, [group, checked])

  const overall = useMemo(() => {
    const all = CHECKLISTS.flatMap((g) => g.items)
    const done = all.filter((item) => checked[item.id]).length
    return { total: all.length, done, percent: Math.round((done / all.length) * 100) }
  }, [checked])

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] }
      localStorage.setItem('i-drill-checklist-state', JSON.stringify(next))
      return next
    })
  }

  const resetGroup = () => {
    setChecked((prev) => {
      const next = { ...prev }
      group.items.forEach((item) => {
        delete next[item.id]
      })
      localStorage.setItem('i-drill-checklist-state', JSON.stringify(next))
      return next
    })
  }

  const Icon = group.icon

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Drilling Checklist</h1>
          <p className="text-slate-500 dark:text-slate-300 mt-1">
            Pre-tour, safety, and equipment readiness checks
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 min-w-[180px]">
          <div className="text-xs uppercase tracking-wide text-slate-500">Overall progress</div>
          <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{overall.percent}%</div>
          <div className="text-sm text-slate-500">
            {overall.done}/{overall.total} items
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {CHECKLISTS.map((item) => {
          const done = item.items.filter((i) => checked[i.id]).length
          const pct = Math.round((done / item.items.length) * 100)
          const ItemIcon = item.icon
          const active = item.id === activeGroup
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveGroup(item.id)}
              className={`text-left rounded-xl border p-4 transition-colors ${
                active
                  ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-cyan-400/60'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <ItemIcon className={`w-4 h-4 ${active ? 'text-cyan-600' : 'text-slate-500'}`} />
                <span className="font-semibold text-sm">{item.title}</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-cyan-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2 text-xs text-slate-500">
                {done}/{item.items.length} complete
              </div>
            </button>
          )
        })}
      </div>

      <Card padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-cyan-100 dark:bg-cyan-900/40 p-2">
              <Icon className="w-5 h-5 text-cyan-700 dark:text-cyan-300" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">{group.title}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{group.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-slate-500">
              {progress.done}/{progress.total} · {progress.percent}%
              {progress.criticalLeft > 0 && (
                <span className="ml-2 text-amber-600 dark:text-amber-400">
                  {progress.criticalLeft} critical open
                </span>
              )}
            </div>
            <Button variant="secondary" onClick={resetGroup} className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4" />
              Reset
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          {group.items.map((item) => {
            const isDone = !!checked[item.id]
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggle(item.id)}
                className={`w-full flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                  isDone
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-cyan-400/50'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className={`font-medium ${isDone ? 'line-through text-slate-500' : ''}`}>
                    {item.label}
                    {item.critical && (
                      <span className="ml-2 text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                        Critical
                      </span>
                    )}
                  </div>
                  {item.hint && <div className="text-xs text-slate-500 mt-0.5">{item.hint}</div>}
                </div>
              </button>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
