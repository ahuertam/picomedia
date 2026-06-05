// Dropzone para imágenes y PDFs. Patrón basado en
// picoTester/src/components/FileDropzone.jsx, extendido para aceptar PDFs.

import { useRef, useState, useCallback } from 'react'

const MAX_BYTES = 10 * 1024 * 1024 // 10 MB (más generoso que picoTester; los PDFs pesan)
const IMAGE_RE = /\.(jpe?g|png|webp)$/i
const PDF_RE = /\.pdf$/i

export default function FileDropzone({ onFiles, disabled = false }) {
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState(null)
  const inputRef = useRef(null)

  const handleFiles = useCallback(
    (fileList) => {
      setError(null)
      const files = Array.from(fileList)
      if (files.length === 0) return

      const accepted = []
      const rejected = []
      for (const f of files) {
        if (f.size > MAX_BYTES) {
          rejected.push(`${f.name} (supera 10 MB)`)
          continue
        }
        if (!IMAGE_RE.test(f.name) && !PDF_RE.test(f.name)) {
          rejected.push(`${f.name} (formato no soportado)`)
          continue
        }
        accepted.push(f)
      }

      if (rejected.length) {
        setError(`Se ignoraron: ${rejected.join(', ')}`)
      }
      if (accepted.length) onFiles(accepted)
    },
    [onFiles],
  )

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          if (!disabled && e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files)
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Subir imágenes o PDFs"
        aria-disabled={disabled}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed p-10 text-center transition-colors ${
          disabled
            ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
            : isDragging
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
        }`}
      >
        <span className="text-4xl">📄 🖼️</span>
        <p className="mt-2 text-sm font-medium text-slate-700">
          Arrastra aquí tus <strong>imágenes</strong> (.jpg, .png, .webp) o <strong>PDFs</strong>,
          o haz clic para seleccionar
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Varios archivos a la vez · tamaño máx. 10 MB por archivo
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
          multiple
          onChange={(e) => {
            if (e.target.files?.length) handleFiles(e.target.files)
            e.target.value = '' // permite re-seleccionar el mismo archivo
          }}
          className="hidden"
          disabled={disabled}
        />
      </div>
      {error && <p className="text-xs text-amber-700">{error}</p>}
    </div>
  )
}
