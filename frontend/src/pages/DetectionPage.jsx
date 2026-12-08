import { useEffect, useState } from 'react'
import { Download, Loader2, ScanSearch, AlertCircle } from 'lucide-react'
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Underwater Object Detection</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Detect marine organisms, ROVs, and underwater debris using YOLOv8 trained on TrashCAN 1.0.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <ImageDropzone
            onFileSelect={handleFileSelect}
            selectedFile={file}
            previewUrl={previewUrl}
            label="Upload underwater JPG/PNG image"
          />

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
              <span>Confidence Threshold</span>
              <span>{(conf * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.85"
              step="0.05"
              value={conf}
              onChange={(e) => setConf(parseFloat(e.target.value))}
              className="w-full accent-sky-600"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={handleDetect}
            disabled={!file || loading}
            className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />}
            {loading ? 'Running YOLOv8...' : 'Detect Underwater Objects'}
          </button>
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-navy-900">Detection Output</h2>
            {result && (
              <div className="flex items-center gap-3 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 font-semibold">
                  {result.detection_count} Object(s)
                </span>
                <span className="text-slate-500">{result.processing_time_ms} ms</span>
                <a
                  href={result.annotated_image_url}
                  download={`detected_${result.original_filename}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700"
                >
                  <Download className="w-3.5 h-3.5" /> Download Annotated
                </a>
              </div>
            )}
          </div>

          {result ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-1.5">Original Image</p>
                  <img
                    src={result.original_image_url}
                    alt="Original"
                    className="w-full h-64 object-contain rounded-lg border border-slate-200 bg-slate-50"
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-1.5">Annotated Detections</p>
                  <img
                    src={result.annotated_image_url}
                    alt="Annotated"
                    className="w-full h-64 object-contain rounded-lg border border-slate-200 bg-slate-50"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-t border-slate-200 mt-2">
                  <thead className="text-slate-500 bg-slate-50">
                    <tr>
                      <th className="py-2 px-3">Class Label</th>
                      <th className="py-2 px-3">Confidence</th>
                      <th className="py-2 px-3">Bounding Box [x1, y1, x2, y2]</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.detections.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-4 text-center text-slate-400">
                          No objects exceeded the {(conf * 100).toFixed(0)}% confidence threshold.
                        </td>
                      </tr>
                    ) : (
                      result.detections.map((d, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-semibold text-navy-900">{d.class_name}</td>
                          <td className="py-2 px-3">{(d.confidence * 100).toFixed(1)}%</td>
                          <td className="py-2 px-3 font-mono text-slate-500">[{d.bbox.join(', ')}]</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="h-72 flex items-center justify-center text-sm text-slate-400">
              Upload an underwater image and run detection to view bounding boxes and class scores.
            </div>
          )}
        </div>
      </div>

      {/* Recent History */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
        <h2 className="text-sm font-bold text-navy-900 mb-3">Recent Detection History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="py-2 px-3">File</th>
                <th className="py-2 px-3">Objects</th>
                <th className="py-2 px-3">Classes</th>
                <th className="py-2 px-3">Duration</th>
                <th className="py-2 px-3">Model</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.map((h) => (
                <tr key={h.id}>
                  <td className="py-2 px-3 font-medium text-navy-900">{h.original_filename}</td>
                  <td className="py-2 px-3">{h.detection_count}</td>
                  <td className="py-2 px-3">{(h.detected_classes || []).join(', ') || 'None'}</td>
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
