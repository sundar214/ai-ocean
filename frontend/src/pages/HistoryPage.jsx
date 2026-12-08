import { useEffect, useState } from 'react'
import { oceanApi } from '../services/api'

const TABS = [
  { id: 'detection', label: 'Underwater Detection' },
  { id: 'coral', label: 'Coral Classification' },
  { id: 'damage', label: 'Coral Damage' },
  { id: 'water', label: 'Water Quality' },
]

export default function HistoryPage() {
  const [tab, setTab] = useState('detection')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ items: [], total: 0 })

  useEffect(() => {
    const fetchers = {
      detection: oceanApi.getDetectionHistory,
      coral: oceanApi.getCoralHistory,
      damage: oceanApi.getDamageHistory,
      water: oceanApi.getWaterQualityHistory,
    }
    fetchers[tab](page, 15).then(setData).catch(() => setData({ items: [], total: 0 }))
  }, [tab, page])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Prediction History</h1>
        <p className="text-sm text-slate-500 mt-0.5">Paginated audit trail stored in MySQL across all four AI modules.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id)
              setPage(1)
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-sky-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-3">Summary / Input</th>
                <th className="py-2.5 px-3">Result</th>
                <th className="py-2.5 px-3">Duration</th>
                <th className="py-2.5 px-3">Model</th>
                <th className="py-2.5 px-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">No records found for this module.</td>
                </tr>
              ) : (
                data.items.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2.5 px-3 font-mono text-slate-500">{row.id.slice(0, 8)}</td>
                    <td className="py-2.5 px-3 font-medium text-navy-900">
                      {row.original_filename || `(${row.latitude}, ${row.longitude}) @ ${row.depth}m`}
                    </td>
                    <td className="py-2.5 px-3">
                      {tab === 'detection' && `${row.detection_count} objects (${(row.detected_classes || []).join(', ') || 'none'})`}
                      {tab === 'coral' && `${row.predicted_class} (${(row.confidence * 100).toFixed(1)}%)`}
                      {tab === 'damage' && `${row.predicted_category} (${(row.confidence * 100).toFixed(1)}%)`}
                      {tab === 'water' && `O2=${row.predicted_oxygen}, NO3=${row.predicted_nitrate}, PO4=${row.predicted_phosphate}, pH=${row.predicted_ph}`}
                    </td>
                    <td className="py-2.5 px-3">{row.processing_duration_ms?.toFixed(1)} ms</td>
                    <td className="py-2.5 px-3 text-slate-500">{row.model_version}</td>
                    <td className="py-2.5 px-3 text-slate-400">{row.created_at?.replace('T', ' ').slice(0, 19)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span>Total records: {data.total}</span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 rounded border border-slate-200 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="px-2 py-1">Page {page}</span>
            <button
              disabled={page * 15 >= data.total}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded border border-slate-200 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
