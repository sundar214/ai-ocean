import { useRef } from 'react'

export default function ImageDropzone({ onFileSelect, selectedFile, previewUrl, accept = '.jpg,.jpeg,.png', label }) {
  const inputRef = useRef(null)

  const handleDrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) onFileSelect(file)
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={label || 'Choose an image to upload'}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          inputRef.current?.click()
        }
      }}
      className="cursor-pointer rounded-lg border border-dashed border-slate-300 bg-[#f8faf8] p-5 text-center transition-colors hover:border-teal-700 hover:bg-teal-50/40 focus-visible:outline-teal-800 sm:p-6"
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onClick={(e) => e.stopPropagation()}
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
            <span className="font-medium text-navy-900">{selectedFile?.name}</span>
            <span>({((selectedFile?.size || 0) / 1024).toFixed(1)} KB)</span>
          </div>
          <p className="text-xs font-medium text-teal-800">Click or drag another image to replace</p>
        </div>
      ) : (
        <div className="space-y-2 py-4">
          <p className="text-sm font-semibold text-teal-900">
            {label || 'Drop underwater image here or click to browse'}
          </p>
          <p className="text-xs text-slate-500">JPG, JPEG, or PNG · up to 15 MB</p>
        </div>
      )}
    </div>
  )
}
