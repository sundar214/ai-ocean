import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Database, Cpu } from 'lucide-react'
import { oceanApi } from '../services/api'

export default function SettingsPage() {
  const [health, setHealth] = useState(null)
  const [models, setModels] = useState(null)

  useEffect(() => {
    oceanApi.getHealth().then(setHealth).catch(() => {})
    oceanApi.getModelsStatus().then(setModels).catch(() => {})
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">System Settings & Diagnostics</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Runtime health, MySQL persistence status, and loaded AI model weights.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-sky-600" />
            <h2 className="text-sm font-bold text-navy-900">Backend & Database Health</h2>
          </div>
          <div className="text-xs space-y-2">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">API Status</span>
              <span className="font-semibold text-navy-900 uppercase">{health?.status || 'Checking...'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">MySQL Connection</span>
              <span className="inline-flex items-center gap-1 font-semibold">
                {health?.database_connected ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-teal-600" /> Connected
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-red-500" /> Disconnected
                  </>
                )}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Models Loaded</span>
              <span className="font-semibold">{health ? `${health.models_loaded} / ${health.total_models}` : '—'}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-teal-600" />
            <h2 className="text-sm font-bold text-navy-900">AI Model Registry</h2>
          </div>
          <div className="space-y-2 text-xs">
            {models &&
              Object.entries(models).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                  <span className="font-medium capitalize text-navy-900">{k.replace('_', ' ')}</span>
                  <span className={v.loaded ? 'text-teal-700 font-semibold' : 'text-amber-600 font-semibold'}>
                    {v.loaded ? v.metadata?.model_version || 'Loaded' : 'Not Loaded'}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}
