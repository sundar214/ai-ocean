import { useEffect, useState } from 'react'
import ImageDropzone from '../components/ImageDropzone'
import { oceanApi } from '../services/api'

export default function DetectionPage() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [conf, setConf] = useState(0.25)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])

  const loadHistory = () => {
    oceanApi.getDetectionHistory(1, 10).then((d) => setHistory(d.items || [])).catch(() => {})
  }

  useEffect(() => {
    loadHistory()
  }, [])

  const handleFileSelect = (f) => {
    setFile(f)
    setPreviewUrl(URL.createObjectURL(f))
    setError('')
  }

  const handleDetect = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const data = await oceanApi.predictDetection(file, conf)
      setResult(data)
      loadHistory()
    } catch (err) {
      setError(err.response?.data?.detail || 'Object detection failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-frame space-y-6">
      <header className="page-heading">
        <h1 className="page-title">Underwater Object Detection</h1>
        <p className="page-description">
          Detect marine organisms, ROVs, and underwater debris using YOLOv8 trained on TrashCAN 1.0.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.6fr)]">
        <section className="surface-panel space-y-5">
          <ImageDropzone
            onFileSelect={handleFileSelect}
            selectedFile={file}
            previewUrl={previewUrl}
            label="Upload underwater JPG/PNG image"
          />

          <div>
            <div className="mb-2 flex justify-between text-sm font-medium text-slate-700">
              <span>Confidence Threshold</span>
              <span className="font-semibold tabular-nums text-teal-900">{(conf * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.85"
              step="0.05"
              value={conf}
              onChange={(e) => setConf(parseFloat(e.target.value))}
              aria-label="Confidence threshold"
              className="w-full accent-teal-800"
            />
          </div>

          {error && (
            <div className="notice-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={handleDetect}
            disabled={!file || loading}
            aria-busy={loading}
            className="button-primary w-full"
          >
            {loading ? 'Running YOLOv8...' : 'Detect Underwater Objects'}
          </button>
        </section>

        <section className="surface-panel space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="section-title">Detection results</h2>
            {result && (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="rounded-full bg-teal-50 px-3 py-1 font-semibold text-teal-900">
                  {result.detection_count} Object(s)
                </span>
                <span className="text-slate-500">{result.processing_time_ms} ms</span>
                <a
                  href={result.annotated_image_url}
                  download={`detected_${result.original_filename}`}
                  className="button-secondary"
                >
                  Download annotated image
                </a>
              </div>
            )}
          </div>

          {result ? (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium text-slate-600">Original image</p>
                  <img
                    src={result.original_image_url}
                    alt="Original"
                    className="h-64 w-full rounded-lg border border-slate-200 bg-[#f7f9f7] object-contain"
                  />
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium text-slate-600">Detected objects</p>
                  <img
                    src={result.annotated_image_url}
                    alt="Annotated"
                    className="h-64 w-full rounded-lg border border-slate-200 bg-[#f7f9f7] object-contain"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="py-2 px-3">Class Label</th>
                      <th className="py-2 px-3">Confidence</th>
                      <th className="py-2 px-3">Bounding Box [x1, y1, x2, y2]</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.detections.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-7 text-center text-slate-500">
                          No objects exceeded the {(conf * 100).toFixed(0)}% confidence threshold.
                        </td>
                      </tr>
                    ) : (
                      result.detections.map((d, idx) => (
                        <tr key={idx}>
                          <td className="font-semibold text-slate-800">{d.class_name}</td>
                          <td className="tabular-nums">{(d.confidence * 100).toFixed(1)}%</td>
                          <td className="font-mono text-xs text-slate-500">[{d.bbox.join(', ')}]</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="flex min-h-72 items-center justify-center rounded-lg bg-[#f8faf8] px-6 text-center text-sm text-slate-500">
              Upload an underwater image and run detection to view bounding boxes and class scores.
            </div>
          )}
        </section>
      </div>

      {/* Recent History */}
      <section className="surface-panel">
        <div className="mb-4">
          <h2 className="section-title">Recent detection history</h2>
          <p className="mt-1 text-sm text-slate-500">Your latest image analyses.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="py-2 px-3">File</th>
                <th className="py-2 px-3">Objects</th>
                <th className="py-2 px-3">Classes</th>
                <th className="py-2 px-3">Duration</th>
                <th className="py-2 px-3">Model</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No detection history yet. Your analyzed images will appear here.
                  </td>
                </tr>
              ) : (
                history.map((h) => (
                  <tr key={h.id}>
                    <td className="font-medium text-slate-800">{h.original_filename}</td>
                    <td>{h.detection_count}</td>
                    <td>{(h.detected_classes || []).join(', ') || 'None'}</td>
                    <td>{h.processing_duration_ms?.toFixed(1)} ms</td>
                    <td className="text-slate-500">{h.model_version}</td>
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
