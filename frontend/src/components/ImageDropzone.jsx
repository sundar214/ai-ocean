import { useRef } from 'react'
import { UploadCloud, Image as ImageIcon } from 'lucide-react'

export default function ImageDropzone({ onFileSelect, selectedFile, previewUrl, accept = '.jpg,.jpeg,.png', label }) {
  const inputRef = useRef(null)

  const handleDrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) onFileSelect(file)
  }

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className="border-2 border-dashed border-slate-300 hover:border-sky-500 bg-slate-50/70 hover:bg-sky-50/40 transition-colors rounded-xl p-6 text-center cursor-pointer"
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onFileSelect(f)
        }}
      />
      {previewUrl ? (
        <div className="space-y-3">
          <img
            src={previewUrl}
            alt="Preview"
            className="mx-auto max-h-56 rounded-lg border border-slate-200 object-contain bg-white"
          />
          <div className="flex items-center justify-center gap-2 text-xs text-slate-600">
            <ImageIcon className="w-4 h-4 text-sky-600" />
            <span className="font-medium text-navy-900">{selectedFile?.name}</span>
            <span>({((selectedFile?.size || 0) / 1024).toFixed(1)} KB)</span>
          </div>
          <p className="text-xs text-sky-600 font-medium">Click or drag another image to replace</p>
        </div>
      ) : (
        <div className="space-y-2 py-4">
          <UploadCloud className="w-10 h-10 mx-auto text-sky-600" />
          <p className="text-sm font-semibold text-navy-900">
            {label || 'Drop underwater image here or click to browse'}
          </p>
          <p className="text-xs text-slate-500">Supports JPG, JPEG, PNG up to 15 MB</p>
        </div>
      )}
    </div>
  )
}
