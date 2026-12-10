import { useEffect, useState } from 'react'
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
    <div className="page-frame space-y-6">
      <header className="page-heading">
        <h1 className="page-title">Water Quality Prediction</h1>
        <p className="page-description">
          Predict Dissolved Oxygen, Nitrate, Phosphate, and pH using cruise-grouped Random Forest models trained on GLODAPv2.2023 Indian Ocean data.
        </p>
      </header>

      <div className="notice-info">
        <span>
          <strong>Scientific Context:</strong> These predictions are statistical estimates derived from historical GLODAPv2.2023 Indian Ocean cruise observations, not direct live sensor readings. Uncertainty bands reflect the 95% Random Forest tree-ensemble spread across 120 decision trees.
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(320px,0.95fr)_minmax(0,1.5fr)]">
        <form onSubmit={handleSubmit} className="surface-panel space-y-5">
          <div>
            <h2 className="section-title">Environmental measurements</h2>
            <p className="mt-1 text-xs text-slate-500">Enter values for the location you want to assess.</p>
          </div>

          {[
            { key: 'temperature', label: 'Temperature (°C)', step: '0.1', hint: 'e.g., 1.0 – 32.0 °C' },
            { key: 'salinity', label: 'Salinity (PSS-78)', step: '0.01', hint: 'e.g., 32.0 – 37.0' },
            { key: 'depth', label: 'Depth (m)', step: '1', hint: 'e.g., 0 – 5500 m' },
            { key: 'latitude', label: 'Latitude (°N/S)', step: '0.01', hint: 'Indian Ocean: -65 to 25' },
            { key: 'longitude', label: 'Longitude (°E)', step: '0.01', hint: 'Indian Ocean: 20 to 120' },
          ].map((f) => (
            <div key={f.key}>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                <label htmlFor={`water-${f.key}`} className="field-label">{f.label}</label>
                <span className="text-xs text-slate-500">{f.hint}</span>
              </div>
              <input
                id={`water-${f.key}`}
                type="number"
                step={f.step}
                required
                value={form[f.key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                className="field-input"
              />
            </div>
          ))}

          {error && (
            <div className="notice-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="button-primary w-full"
          >
            {loading ? 'Predicting...' : 'Predict Water Quality'}
          </button>
        </form>

        <div className="space-y-4">
          {result && !result.in_training_distribution && (
            <div className="notice-warning flex items-start gap-3">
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {cards.map((c) => (
                <div key={c.target} className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{c.name}</p>
                  <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                    <span className="text-3xl font-semibold tracking-tight text-slate-800">{c.predicted_value}</span>
                    <span className="text-sm font-medium text-teal-900">{c.unit}</span>
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
                    95% ensemble interval: <span className="font-medium text-slate-700">[{c.interval_95_low}, {c.interval_95_high}]</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Ensemble Std: ±{c.ensemble_std}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="surface-panel flex min-h-64 items-center justify-center text-center text-sm text-slate-500">
              Enter ocean temperature, salinity, depth, and coordinates to predict four water-quality indicators.
            </div>
          )}
        </div>
      </div>

      <section className="surface-panel">
        <div className="mb-4">
          <h2 className="section-title">Recent water quality predictions</h2>
          <p className="mt-1 text-sm text-slate-500">A record of your latest estimates.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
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
              {history.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No predictions yet. Your estimates will appear here.
                  </td>
                </tr>
              ) : (
                history.map((h) => (
                  <tr key={h.id}>
                    <td className="font-medium text-slate-800">
                      {h.latitude.toFixed(2)}, {h.longitude.toFixed(2)}
                    </td>
                    <td>{h.temperature}</td>
                    <td>{h.salinity}</td>
                    <td>{h.depth}</td>
                    <td className="font-medium text-teal-900">{h.predicted_oxygen}</td>
                    <td>{h.predicted_nitrate}</td>
                    <td>{h.predicted_phosphate}</td>
                    <td className="font-medium text-teal-900">{h.predicted_ph}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        </section>
      </div>
  )
}
