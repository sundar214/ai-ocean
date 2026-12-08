import { useEffect, useState } from 'react'
import { Droplets, Loader2, AlertTriangle, Info, AlertCircle } from 'lucide-react'
import { oceanApi } from '../services/api'

const INITIAL_FORM = {
  temperature: '26.5',
  salinity: '34.8',
  depth: '25.0',
  latitude: '10.5',
  longitude: '72.5',
}

export default function WaterQualityPage() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])

  const loadHistory = () => {
    oceanApi.getWaterQualityHistory(1, 10).then((d) => setHistory(d.items || [])).catch(() => {})
  }

  useEffect(() => {
    loadHistory()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const payload = {
        temperature: parseFloat(form.temperature),
        salinity: parseFloat(form.salinity),
        depth: parseFloat(form.depth),
        latitude: parseFloat(form.latitude),
        longitude: parseFloat(form.longitude),
      }
      const data = await oceanApi.predictWaterQuality(payload)
      setResult(data)
      loadHistory()
    } catch (err) {
      setError(err.response?.data?.detail?.[0]?.msg || err.response?.data?.detail || 'Prediction failed.')
    } finally {
      setLoading(false)
    }
  }

  const cards = result ? Object.values(result.predictions) : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Water Quality Prediction</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Predict Dissolved Oxygen, Nitrate, Phosphate, and pH using cruise-grouped Random Forest models trained on GLODAPv2.2023 Indian Ocean data.
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <span>
          <strong>Scientific Context:</strong> These predictions are statistical estimates derived from historical GLODAPv2.2023 Indian Ocean cruise observations, not direct live sensor readings. Uncertainty bands reflect the 95% Random Forest tree-ensemble spread across 120 decision trees.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <h2 className="text-sm font-bold text-navy-900">Environmental Measurements</h2>

          {[
            { key: 'temperature', label: 'Temperature (°C)', step: '0.1', hint: 'e.g., 1.0 – 32.0 °C' },
            { key: 'salinity', label: 'Salinity (PSS-78)', step: '0.01', hint: 'e.g., 32.0 – 37.0' },
            { key: 'depth', label: 'Depth (m)', step: '1', hint: 'e.g., 0 – 5500 m' },
            { key: 'latitude', label: 'Latitude (°N/S)', step: '0.01', hint: 'Indian Ocean: -65 to 25' },
            { key: 'longitude', label: 'Longitude (°E)', step: '0.01', hint: 'Indian Ocean: 20 to 120' },
          ].map((f) => (
            <div key={f.key}>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-semibold text-slate-700">{f.label}</label>
                <span className="text-slate-400">{f.hint}</span>
              </div>
              <input
                type="number"
                step={f.step}
                required
                value={form[f.key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
              />
            </div>
          ))}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Droplets className="w-4 h-4" />}
            {loading ? 'Predicting...' : 'Predict Water Quality'}
          </button>
        </form>

        <div className="lg:col-span-2 space-y-4">
          {result && !result.in_training_distribution && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Input Outside Typical Training Distribution</p>
                <ul className="list-disc list-inside mt-1 space-y-0.5">
                  {result.distribution_warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {result ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {cards.map((c) => (
                <div key={c.target} className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{c.name}</p>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-navy-900">{c.predicted_value}</span>
                    <span className="text-xs font-medium text-teal-700">{c.unit}</span>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">
                    95% Ensemble Interval: <span className="font-medium text-slate-700">[{c.interval_95_low}, {c.interval_95_high}]</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Ensemble Std: ±{c.ensemble_std}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-10 h-full flex items-center justify-center text-sm text-slate-400">
              Enter ocean temperature, salinity, depth, and coordinates to predict four water-quality indicators.
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
        <h2 className="text-sm font-bold text-navy-900 mb-3">Recent Water Quality Predictions</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="py-2 px-3">Lat / Lon</th>
                <th className="py-2 px-3">Temp (°C)</th>
                <th className="py-2 px-3">Salinity</th>
                <th className="py-2 px-3">Depth (m)</th>
                <th className="py-2 px-3">O₂ (µmol/kg)</th>
                <th className="py-2 px-3">Nitrate</th>
                <th className="py-2 px-3">Phosphate</th>
                <th className="py-2 px-3">pH</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.map((h) => (
                <tr key={h.id}>
                  <td className="py-2 px-3 font-medium text-navy-900">
                    {h.latitude.toFixed(2)}, {h.longitude.toFixed(2)}
                  </td>
                  <td className="py-2 px-3">{h.temperature}</td>
                  <td className="py-2 px-3">{h.salinity}</td>
                  <td className="py-2 px-3">{h.depth}</td>
                  <td className="py-2 px-3 font-semibold text-sky-700">{h.predicted_oxygen}</td>
                  <td className="py-2 px-3">{h.predicted_nitrate}</td>
                  <td className="py-2 px-3">{h.predicted_phosphate}</td>
                  <td className="py-2 px-3 font-semibold text-teal-700">{h.predicted_ph}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
