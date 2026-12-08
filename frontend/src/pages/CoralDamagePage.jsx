import { useEffect, useState } from 'react'
import { ShieldAlert, Loader2, AlertCircle, Info } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import ImageDropzone from '../components/ImageDropzone'
import { oceanApi } from '../services/api'

export default function CoralDamagePage() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])

  const loadHistory = () => {
    oceanApi.getDamageHistory(1, 10).then((d) => setHistory(d.items || [])).catch(() => {})
  }

  useEffect(() => {
    loadHistory()
  }, [])

  const handleAnalyze = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const data = await oceanApi.predictDamage(file)
      setResult(data)
      loadHistory()
    } catch (err) {
      setError(err.response?.data?.detail || 'Coral damage analysis failed.')
    } finally {
      setLoading(false)
    }
  }

  const probData = result
    ? Object.entries(result.probabilities).map(([name, prob]) => ({
        name,
        probability: +(prob * 100).toFixed(2),
      }))
    : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Coral Reef Damage Detection</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Image-level coral health & damage classification trained on Reef Support datasets (HEALTHY, BLEACHED, UNHEALTHY, NON_CORAL).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <ImageDropzone
            onFileSelect={(f) => {
              setFile(f)
              setPreviewUrl(URL.createObjectURL(f))
              setError('')
            }}
            selectedFile={file}
            previewUrl={previewUrl}
            label="Upload coral reef image for damage analysis"
          />

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={handleAnalyze}
            disabled={!file || loading}
            className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldAlert className="w-4 h-4" />}
            {loading ? 'Analyzing Condition...' : 'Analyze Coral Damage'}
          </button>
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <h2 className="text-sm font-bold text-navy-900">Damage Assessment Result</h2>
          {result ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs uppercase font-semibold text-slate-500">Predicted Condition</p>
                  <p className="text-xl font-bold text-navy-900 mt-0.5">{result.predicted_category}</p>
                </div>
                <div>
                  <p className="text-xs uppercase font-semibold text-slate-500">Confidence</p>
                  <p className="text-xl font-bold text-sky-600 mt-0.5">
                    {(result.confidence * 100).toFixed(2)}%
                  </p>
                </div>
                <div className="text-xs text-slate-500">
                  <p>Time: {result.processing_time_ms} ms</p>
                  <p>Model: {result.model_version}</p>
                </div>
              </div>

              {result.limitation_note && (
                <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900 flex items-start gap-2">
                  <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <span>{result.limitation_note}</span>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-slate-600 mb-2">Damage Category Probabilities (%)</p>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={probData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="probability" fill="#0284c7" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              Upload a coral image to evaluate health, bleaching, or structural damage condition.
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
        <h2 className="text-sm font-bold text-navy-900 mb-3">Damage Analysis History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="py-2 px-3">File</th>
                <th className="py-2 px-3">Condition</th>
                <th className="py-2 px-3">Confidence</th>
                <th className="py-2 px-3">Duration</th>
                <th className="py-2 px-3">Model</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.map((h) => (
                <tr key={h.id}>
                  <td className="py-2 px-3 font-medium text-navy-900">{h.original_filename}</td>
                  <td className="py-2 px-3 font-semibold text-sky-700">{h.predicted_category}</td>
                  <td className="py-2 px-3">{(h.confidence * 100).toFixed(1)}%</td>
                  <td className="py-2 px-3">{h.processing_duration_ms?.toFixed(1)} ms</td>
                  <td className="py-2 px-3 text-slate-500">{h.model_version}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
