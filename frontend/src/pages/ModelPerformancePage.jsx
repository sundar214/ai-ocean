import { useEffect, useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ScatterChart,
  Scatter,
} from 'recharts'
import { oceanApi } from '../services/api'

export default function ModelPerformancePage() {
  const [modelsStatus, setModelsStatus] = useState(null)
  const [wqMetrics, setWqMetrics] = useState(null)

  useEffect(() => {
    oceanApi.getModelsStatus().then(setModelsStatus).catch(() => {})
    oceanApi.getWaterQualityMetrics().then(setWqMetrics).catch(() => {})
  }, [])

  const targets = wqMetrics?.metrics ? Object.values(wqMetrics.metrics) : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Model Performance & Evaluation</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Actual validation and held-out test metrics recorded from trained YOLOv8, CNN, and Random Forest artifacts.
        </p>
      </div>

      {/* Vision Models Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {['object_detection', 'coral_classification', 'coral_damage'].map((key) => {
          const info = modelsStatus?.[key]
          const meta = info?.metadata
          return (
            <div key={key} className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-navy-900 capitalize">{key.replace('_', ' ')}</h2>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    info?.loaded ? 'bg-teal-50 text-teal-700' : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {info?.loaded ? 'Loaded' : 'Unavailable'}
                </span>
              </div>
              {meta ? (
                <div className="text-xs text-slate-600 space-y-1">
                  <p>Architecture: <span className="font-medium text-navy-900">{meta.architecture}</span></p>
                  <p>Dataset: {meta.dataset}</p>
                  {meta.metrics && (
                    <p>
                      mAP@50: <span className="font-semibold text-sky-700">{meta.metrics.map50}</span> | Precision:{' '}
                      {meta.metrics.precision} | Recall: {meta.metrics.recall}
                    </p>
                  )}
                  {meta.test_accuracy != null && (
                    <p>
                      Test Accuracy: <span className="font-semibold text-teal-700">{(meta.test_accuracy * 100).toFixed(2)}%</span> | F1:{' '}
                      {(meta.test_weighted_f1 * 100).toFixed(2)}%
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">{info?.error || 'Loading metadata...'}</p>
              )}
            </div>
          )
        })}
      </div>

      {/* Water Quality Regression Metrics */}
      {targets.length > 0 && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
            <h2 className="text-sm font-bold text-navy-900 mb-3">
              Water Quality Random Forest Metrics (Cruise-Grouped Held-Out Test)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="py-2 px-3">Target</th>
                    <th className="py-2 px-3">Train / Test Rows</th>
                    <th className="py-2 px-3">Train / Test Cruises</th>
                    <th className="py-2 px-3">MAE</th>
                    <th className="py-2 px-3">RMSE</th>
                    <th className="py-2 px-3">R² Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {targets.map((t) => (
                    <tr key={t.target}>
                      <td className="py-2 px-3 font-semibold text-navy-900">{t.name} ({t.unit})</td>
                      <td className="py-2 px-3">{t.train_records.toLocaleString()} / {t.test_records.toLocaleString()}</td>
                      <td className="py-2 px-3">{t.train_cruises} / {t.test_cruises}</td>
                      <td className="py-2 px-3">{t.mae}</td>
                      <td className="py-2 px-3">{t.rmse}</td>
                      <td className="py-2 px-3 font-bold text-teal-700">{t.r2}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {targets.map((t) => {
              const impData = Object.entries(t.feature_importance).map(([feat, val]) => ({
                feature: feat.replace('G2', ''),
                importance: +(val * 100).toFixed(2),
              }))
              return (
                <div key={t.target} className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4">
                  <h3 className="text-sm font-bold text-navy-900">{t.name} — Actual vs. Predicted & Feature Importance</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis type="number" dataKey="actual" name="Actual" tick={{ fontSize: 10 }} />
                          <YAxis type="number" dataKey="predicted" name="Predicted" tick={{ fontSize: 10 }} />
                          <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                          <Scatter data={t.actual_vs_predicted_sample} fill="#0284c7" />
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={impData} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis type="number" tick={{ fontSize: 10 }} />
                          <YAxis type="category" dataKey="feature" width={75} tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Bar dataKey="importance" fill="#0d9488" radius={[0, 3, 3, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
