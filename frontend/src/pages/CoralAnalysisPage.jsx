import { useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import ImageDropzone from '../components/ImageDropzone'
import { oceanApi } from '../services/api'

export default function CoralAnalysisPage() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState(null)

  const handleAnalyze = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const [classification, condition] = await Promise.all([
        oceanApi.classifyCoral(file),
        oceanApi.predictDamage(file),
      ])
      setResults({ classification, condition })
    } catch (err) {
      setError(err.response?.data?.detail || 'Coral image analysis failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const probabilityData = (probabilities = {}) =>
    Object.entries(probabilities).map(([name, probability]) => ({
      name,
      probability: +(probability * 100).toFixed(2),
    }))

  return (
    <div className="page-frame space-y-6">
      <header className="page-heading">
        <h1 className="page-title">Coral Reef Analysis</h1>
        <p className="page-description">
          One image produces a coral class (CORAL or CORAL_BL) and a condition assessment (HEALTHY, BLEACHED, UNHEALTHY, or NON_CORAL).
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.6fr)]">
        <section className="surface-panel space-y-5">
          <ImageDropzone
            onFileSelect={(f) => {
              setFile(f)
              setPreviewUrl(URL.createObjectURL(f))
              setError('')
              setResults(null)
            }}
            selectedFile={file}
            previewUrl={previewUrl}
            label="Upload coral reef image for analysis"
          />

          {error && (
            <div className="notice-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={handleAnalyze}
            disabled={!file || loading}
            aria-busy={loading}
            className="button-primary w-full"
          >
            {loading ? 'Analyzing...' : 'Analyze Coral Image'}
          </button>
        </section>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <ResultCard
            title="Coral Classification"
            predictedLabel="Predicted coral class"
            predictedValue={results?.classification.predicted_class}
            confidence={results?.classification.confidence}
            modelVersion={results?.classification.model_version}
            processingTime={results?.classification.processing_time_ms}
            probabilities={probabilityData(results?.classification.probabilities)}
            color="#176a63"
          />
          <ResultCard
            title="Health & Damage Assessment"
            predictedLabel="Predicted reef condition"
            predictedValue={results?.condition.predicted_category}
            confidence={results?.condition.confidence}
            modelVersion={results?.condition.model_version}
            processingTime={results?.condition.processing_time_ms}
            probabilities={probabilityData(results?.condition.probabilities)}
            limitationNote={results?.condition.limitation_note}
            color="#a75e49"
          />
        </div>
      </div>
    </div>
  )
}

function ResultCard({
  title,
  predictedLabel,
  predictedValue,
  confidence,
  modelVersion,
  processingTime,
  probabilities,
  limitationNote,
  color,
}) {
  return (
    <section className="surface-panel space-y-4">
      <div>
      <h2 className="section-title">{title}</h2>
      </div>
      {predictedValue ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-[#f8faf8] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{predictedLabel}</p>
            <p className="mt-1 text-xl font-semibold text-slate-800">{predictedValue}</p>
            <p className="mt-1 text-sm font-semibold text-teal-900">
              Confidence: {(confidence * 100).toFixed(2)}%
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {processingTime} ms · {modelVersion}
            </p>
          </div>

          {limitationNote && (
            <p className="rounded-md border-l-2 border-amber-400 bg-amber-50/70 px-3 py-2 text-xs leading-5 text-slate-700">{limitationNote}</p>
          )}

          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Class probabilities (%)</p>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={probabilities} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7ece9" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#657473' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11, fill: '#526260' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#dce5e1', fontSize: 12 }} />
                  <Bar dataKey="probability" fill={color} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex h-56 items-center justify-center rounded-lg bg-[#f8faf8] px-4 text-center text-sm text-slate-500">
          Upload an image and run the analysis to see this result.
        </div>
      )}
    </section>
  )
}
