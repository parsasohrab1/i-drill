import { useMemo, useState } from 'react'
import { Droplets, Layers, AlertTriangle, Pipette, Mountain, Thermometer } from 'lucide-react'
import { Card } from '@/components/UI'
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from 'recharts'

type FormationRow = {
  top_m: number
  bottom_m: number
  name: string
  lithology: string
  pore_pressure_ppg: number
  fracture_gradient_ppg: number
  notes: string
}

type CasingRow = {
  section: string
  shoe_depth_m: number
  od_in: number
  id_in: number
  weight_ppf: number
  grade: string
  cement_type: string
  cement_density_ppg: number
  excess_pct: number
  toc_m: number
}

const MUD_PROPERTIES = {
  mud_weight_ppg: 12.4,
  mud_type: 'Oil-Based Mud (OBM)',
  base_oil: 'Mineral oil',
  oil_water_ratio: '80/20',
  density_sg: 1.49,
  plastic_viscosity_cp: 28,
  yield_point_lb_100ft2: 14,
  gel_10s: 8,
  gel_10m: 16,
  api_fluid_loss_ml: 3.2,
  hthp_fluid_loss_ml: 8.5,
  mud_ph: 9.2,
  chlorides_mg_l: 45000,
  solids_pct: 12.5,
  lgs_pct: 4.2,
  mbt_ppb: 18,
  funnel_viscosity_s: 52,
  temperature_c: 78,
  ECD_ppg: 12.85,
  ESD_ppg: 12.55,
  loss_probability_pct: 22,
  loss_risk: 'Moderate',
  loss_zone_m: '3180 – 3260',
  loss_type: 'Partial seepage / induced fractures',
}

const FORMATIONS: FormationRow[] = [
  {
    top_m: 0,
    bottom_m: 450,
    name: 'Surface / Alluvium',
    lithology: 'Sand / Clay',
    pore_pressure_ppg: 8.6,
    fracture_gradient_ppg: 12.2,
    notes: 'Unconsolidated, possible shallow gas',
  },
  {
    top_m: 450,
    bottom_m: 1450,
    name: 'Asmari',
    lithology: 'Limestone / Dolomite',
    pore_pressure_ppg: 9.1,
    fracture_gradient_ppg: 14.8,
    notes: 'Karstic intervals, loss risk',
  },
  {
    top_m: 1450,
    bottom_m: 2550,
    name: 'Pabdeh',
    lithology: 'Shale / Marl',
    pore_pressure_ppg: 10.4,
    fracture_gradient_ppg: 15.6,
    notes: 'Reactive shale, borehole stability',
  },
  {
    top_m: 2550,
    bottom_m: 3180,
    name: 'Gurpi',
    lithology: 'Marl / Shale',
    pore_pressure_ppg: 11.2,
    fracture_gradient_ppg: 16.1,
    notes: 'Tight mud window',
  },
  {
    top_m: 3180,
    bottom_m: 3650,
    name: 'Ilam / Sarvak',
    lithology: 'Carbonate',
    pore_pressure_ppg: 11.8,
    fracture_gradient_ppg: 16.4,
    notes: 'Primary loss zone candidate',
  },
  {
    top_m: 3650,
    bottom_m: 4120,
    name: 'Kazhdumi',
    lithology: 'Shale / Source rock',
    pore_pressure_ppg: 12.6,
    fracture_gradient_ppg: 17.0,
    notes: 'Overpressure onset',
  },
]

const CASING_PROGRAM: CasingRow[] = [
  {
    section: 'Conductor',
    shoe_depth_m: 80,
    od_in: 30,
    id_in: 28,
    weight_ppf: 310,
    grade: 'X-56',
    cement_type: 'Class G + 2% CaCl2 (surface cement)',
    cement_density_ppg: 15.8,
    excess_pct: 100,
    toc_m: 0,
  },
  {
    section: 'Surface',
    shoe_depth_m: 650,
    od_in: 20,
    id_in: 18.73,
    weight_ppf: 133,
    grade: 'K-55',
    cement_type: 'Class G Lead/Tail (1.90 / 1.95 SG)',
    cement_density_ppg: 15.9,
    excess_pct: 50,
    toc_m: 0,
  },
  {
    section: 'Intermediate',
    shoe_depth_m: 2550,
    od_in: 13.375,
    id_in: 12.347,
    weight_ppf: 72,
    grade: 'N-80',
    cement_type: 'Class G + silica flour (thermal)',
    cement_density_ppg: 15.6,
    excess_pct: 30,
    toc_m: 1450,
  },
  {
    section: 'Production',
    shoe_depth_m: 3650,
    od_in: 9.625,
    id_in: 8.681,
    weight_ppf: 47,
    grade: 'P-110',
    cement_type: 'Class G + latex anti-gas migration',
    cement_density_ppg: 16.2,
    excess_pct: 20,
    toc_m: 2800,
  },
  {
    section: 'Liner',
    shoe_depth_m: 4120,
    od_in: 7,
    id_in: 6.184,
    weight_ppf: 29,
    grade: 'P-110',
    cement_type: 'Lightweight microsphere slurry + Class G tail',
    cement_density_ppg: 13.5,
    excess_pct: 15,
    toc_m: 3500,
  },
]

const RELATED_VARS = [
  { label: 'Current Depth', value: '3,245 m', hint: 'MD' },
  { label: 'TVD', value: '3,180 m', hint: 'True vertical' },
  { label: 'Bit Size', value: '8.5 in', hint: 'Current hole' },
  { label: 'Open Hole', value: '695 m', hint: 'Below last shoe' },
  { label: 'Annular Velocity', value: '72 m/min', hint: 'At bit' },
  { label: 'Flow Rate', value: '650 gpm', hint: 'Active pumps' },
  { label: 'SPP', value: '3,050 psi', hint: 'Standpipe' },
  { label: 'MW In / Out', value: '12.40 / 12.38 ppg', hint: 'Active system' },
  { label: 'Temp In / Out', value: '42 / 78 °C', hint: 'Flowline' },
  { label: 'Pit Gain/Loss', value: '-1.8 bbl/h', hint: 'Trend' },
  { label: 'LCM Concentration', value: '25 ppb', hint: 'Fine/medium blend' },
  { label: 'Equivalent Circulating Density', value: '12.85 ppg', hint: 'At shoe' },
]

function riskTone(level: string) {
  const n = level.toLowerCase()
  if (n.includes('high') || n.includes('severe')) return 'text-red-500'
  if (n.includes('mod')) return 'text-amber-500'
  return 'text-emerald-500'
}

export default function MudFootprint() {
  const [rigId, setRigId] = useState('RIG_01')

  const pressureWindow = useMemo(
    () =>
      FORMATIONS.map((f) => ({
        depth: f.bottom_m,
        formation: f.name,
        pore: f.pore_pressure_ppg,
        frac: f.fracture_gradient_ppg,
        mud: MUD_PROPERTIES.mud_weight_ppg,
        ecd: MUD_PROPERTIES.ECD_ppg,
      })),
    []
  )

  const lossProfile = useMemo(
    () =>
      FORMATIONS.map((f, i) => ({
        name: f.name,
        loss_prob: i === 4 ? MUD_PROPERTIES.loss_probability_pct : Math.max(4, 8 + i * 2),
      })),
    []
  )

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Droplets className="w-8 h-8 text-cyan-500" />
            Mud Footprint
          </h1>
          <p className="text-slate-500 dark:text-slate-300 mt-1">
            وزن/جنس گل، احتمال هرزروی، سازندها، سیمان و سایز کیسینگ در هر عمق
          </p>
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Rig</label>
          <select
            value={rigId}
            onChange={(e) => setRigId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="RIG_01">RIG_01</option>
            <option value="RIG_02">RIG_02</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card padding="md">
          <div className="text-xs uppercase text-slate-500">Mud Weight</div>
          <div className="text-2xl font-bold mt-1">{MUD_PROPERTIES.mud_weight_ppg} ppg</div>
          <div className="text-xs text-slate-500 mt-1">{MUD_PROPERTIES.density_sg} SG</div>
        </Card>
        <Card padding="md">
          <div className="text-xs uppercase text-slate-500">Mud Type / جنس گل</div>
          <div className="text-lg font-bold mt-1">{MUD_PROPERTIES.mud_type}</div>
          <div className="text-xs text-slate-500 mt-1">OWR {MUD_PROPERTIES.oil_water_ratio}</div>
        </Card>
        <Card padding="md">
          <div className="text-xs uppercase text-slate-500">Loss Probability / هرزروی</div>
          <div className={`text-2xl font-bold mt-1 ${riskTone(MUD_PROPERTIES.loss_risk)}`}>
            {MUD_PROPERTIES.loss_probability_pct}%
          </div>
          <div className="text-xs text-slate-500 mt-1">{MUD_PROPERTIES.loss_risk} · {MUD_PROPERTIES.loss_zone_m} m</div>
        </Card>
        <Card padding="md">
          <div className="text-xs uppercase text-slate-500">ECD / ESD</div>
          <div className="text-2xl font-bold mt-1">
            {MUD_PROPERTIES.ECD_ppg} / {MUD_PROPERTIES.ESD_ppg}
          </div>
          <div className="text-xs text-slate-500 mt-1">ppg at current depth</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card padding="md" className="xl:col-span-2">
          <Card.Header
            title={
              <div className="flex items-center gap-2">
                <Pipette className="w-5 h-5 text-cyan-500" />
                Mud System Properties
              </div>
            }
          />
          <Card.Content>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
              {[
                ['Plastic Viscosity', `${MUD_PROPERTIES.plastic_viscosity_cp} cP`],
                ['Yield Point', `${MUD_PROPERTIES.yield_point_lb_100ft2} lb/100ft²`],
                ['Gel 10s / 10m', `${MUD_PROPERTIES.gel_10s} / ${MUD_PROPERTIES.gel_10m}`],
                ['API Fluid Loss', `${MUD_PROPERTIES.api_fluid_loss_ml} ml`],
                ['HTHP Fluid Loss', `${MUD_PROPERTIES.hthp_fluid_loss_ml} ml`],
                ['pH', `${MUD_PROPERTIES.mud_ph}`],
                ['Chlorides', `${MUD_PROPERTIES.chlorides_mg_l} mg/L`],
                ['Solids / LGS', `${MUD_PROPERTIES.solids_pct}% / ${MUD_PROPERTIES.lgs_pct}%`],
                ['MBT', `${MUD_PROPERTIES.mbt_ppb} ppb`],
                ['Funnel Viscosity', `${MUD_PROPERTIES.funnel_viscosity_s} s`],
                ['Mud Temp', `${MUD_PROPERTIES.temperature_c} °C`],
                ['Base Oil', MUD_PROPERTIES.base_oil],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3">
                  <div className="text-xs text-slate-500">{k}</div>
                  <div className="font-semibold mt-0.5">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-lg border border-amber-300/50 bg-amber-50 dark:bg-amber-950/30 p-3 text-sm flex gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-amber-800 dark:text-amber-200">Fluid Loss Assessment</div>
                <div className="text-amber-700 dark:text-amber-300 mt-1">
                  {MUD_PROPERTIES.loss_type}. Zone {MUD_PROPERTIES.loss_zone_m} m. LCM standby recommended
                  before entering Ilam/Sarvak.
                </div>
              </div>
            </div>
          </Card.Content>
        </Card>

        <Card padding="md">
          <Card.Header title="Related Operational Variables" />
          <Card.Content>
            <div className="space-y-2">
              {RELATED_VARS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2"
                >
                  <div>
                    <div className="text-sm font-medium">{item.label}</div>
                    <div className="text-[11px] text-slate-500">{item.hint}</div>
                  </div>
                  <div className="text-sm font-semibold">{item.value}</div>
                </div>
              ))}
            </div>
          </Card.Content>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card padding="md">
          <Card.Header
            title={
              <div className="flex items-center gap-2">
                <Mountain className="w-5 h-5 text-cyan-500" />
                Pore / Fracture / Mud Window
              </div>
            }
          />
          <Card.Content>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={pressureWindow}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-300 dark:stroke-slate-700" />
                  <XAxis dataKey="depth" tick={{ fontSize: 11 }} label={{ value: 'Depth (m)', position: 'insideBottom', offset: -2 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={[8, 18]} label={{ value: 'ppg', angle: -90, position: 'insideLeft' }} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="frac" fill="#fca5a5" stroke="#ef4444" fillOpacity={0.25} name="Frac Grad" />
                  <Area type="monotone" dataKey="pore" fill="#93c5fd" stroke="#3b82f6" fillOpacity={0.25} name="Pore Press" />
                  <Line type="monotone" dataKey="mud" stroke="#10b981" strokeWidth={2} name="MW" dot={false} />
                  <Line type="monotone" dataKey="ecd" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 4" name="ECD" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Card.Content>
        </Card>

        <Card padding="md">
          <Card.Header
            title={
              <div className="flex items-center gap-2">
                <Thermometer className="w-5 h-5 text-cyan-500" />
                Loss Probability by Formation
              </div>
            }
          />
          <Card.Content>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={lossProfile}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-300 dark:stroke-slate-700" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip />
                  <Bar dataKey="loss_prob" fill="#f59e0b" name="Loss Prob %" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card.Content>
        </Card>
      </div>

      <Card padding="md">
        <Card.Header
          title={
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-500" />
              Formation Tops / عمق و جنس سازند
            </div>
          }
        />
        <Card.Content>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                  <th className="py-2 pr-3">Top (m)</th>
                  <th className="py-2 pr-3">Bottom (m)</th>
                  <th className="py-2 pr-3">Formation</th>
                  <th className="py-2 pr-3">Lithology / جنس</th>
                  <th className="py-2 pr-3">Pore (ppg)</th>
                  <th className="py-2 pr-3">Frac (ppg)</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                {FORMATIONS.map((f) => (
                  <tr key={f.name} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-2 pr-3 font-mono">{f.top_m}</td>
                    <td className="py-2 pr-3 font-mono">{f.bottom_m}</td>
                    <td className="py-2 pr-3 font-semibold">{f.name}</td>
                    <td className="py-2 pr-3">{f.lithology}</td>
                    <td className="py-2 pr-3">{f.pore_pressure_ppg}</td>
                    <td className="py-2 pr-3">{f.fracture_gradient_ppg}</td>
                    <td className="py-2 text-slate-500">{f.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card.Content>
      </Card>

      <Card padding="md">
        <Card.Header
          title={
            <div className="flex items-center gap-2">
              <Pipette className="w-5 h-5 text-cyan-500" />
              Casing & Cement Program / سایز لوله و نوع سیمان
            </div>
          }
        />
        <Card.Content>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                  <th className="py-2 pr-3">Section</th>
                  <th className="py-2 pr-3">Shoe (m)</th>
                  <th className="py-2 pr-3">OD (in)</th>
                  <th className="py-2 pr-3">ID (in)</th>
                  <th className="py-2 pr-3">Weight (ppf)</th>
                  <th className="py-2 pr-3">Grade</th>
                  <th className="py-2 pr-3">Cement Type</th>
                  <th className="py-2 pr-3">Cement ρ</th>
                  <th className="py-2 pr-3">Excess %</th>
                  <th className="py-2">TOC (m)</th>
                </tr>
              </thead>
              <tbody>
                {CASING_PROGRAM.map((c) => (
                  <tr key={c.section} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-2 pr-3 font-semibold">{c.section}</td>
                    <td className="py-2 pr-3 font-mono">{c.shoe_depth_m}</td>
                    <td className="py-2 pr-3">{c.od_in}</td>
                    <td className="py-2 pr-3">{c.id_in}</td>
                    <td className="py-2 pr-3">{c.weight_ppf}</td>
                    <td className="py-2 pr-3">{c.grade}</td>
                    <td className="py-2 pr-3">{c.cement_type}</td>
                    <td className="py-2 pr-3">{c.cement_density_ppg} ppg</td>
                    <td className="py-2 pr-3">{c.excess_pct}%</td>
                    <td className="py-2 font-mono">{c.toc_m}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card.Content>
      </Card>
    </div>
  )
}
