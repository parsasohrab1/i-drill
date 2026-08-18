import RTOTab from '../Dashboard/tabs/RTOTab'

export default function RTO() {
  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">
          Intelligent Operator{' '}
          <span className="text-cyan-600 dark:text-cyan-400">(اپراتور هوشمند)</span>
        </h1>
        <p className="text-slate-500 dark:text-slate-300">
          Real-time optimization (RTO) — enable Intelligent Operator to run online optimization load
          and apply recommended WOB / RPM / Flow setpoints
        </p>
      </div>
      <RTOTab />
    </div>
  )
}
