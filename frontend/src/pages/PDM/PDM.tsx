import { useState } from 'react'
import { Package, Wrench } from 'lucide-react'
import PreventiveMaintenance from './PreventiveMaintenance'
import PDMTab from '../Dashboard/tabs/PDMTab'

type PdmView = 'preventive' | 'recommendations'

export default function PDM() {
  const [view, setView] = useState<PdmView>('preventive')

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">
          PDM — Preventive Maintenance
          <span className="block text-lg font-normal text-slate-500 dark:text-slate-400 mt-1" dir="rtl">
            نگهداری پیشگیرانه
          </span>
        </h1>
        <p className="text-slate-500 dark:text-slate-300">
          Useful life and remaining life (RUL) for equipment parts and consumables, plus predictive recommendations
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-700 pb-3">
        <button
          type="button"
          onClick={() => setView('preventive')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            view === 'preventive'
              ? 'bg-cyan-500 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-400'
          }`}
        >
          <Package className="h-4 w-4" />
          Preventive Maintenance
          <span className="opacity-80 text-xs font-normal" dir="rtl">
            نگهداری پیشگیرانه
          </span>
        </button>
        <button
          type="button"
          onClick={() => setView('recommendations')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            view === 'recommendations'
              ? 'bg-cyan-500 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-400'
          }`}
        >
          <Wrench className="h-4 w-4" />
          Recommendations
        </button>
      </div>

      {view === 'preventive' ? <PreventiveMaintenance /> : <PDMTab />}
    </div>
  )
}
