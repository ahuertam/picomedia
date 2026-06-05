// Muestra el estado de cada archivo en la cola de procesamiento.
// Estados posibles: 'pending' | 'extracting' | 'extracted' | 'error'
// Para PDFs se muestra progreso por página (texto u OCR).

const STATUS_LABEL = {
  pending: '⏳ en cola',
  extracting: '⚙️ extrayendo…',
  extracted: '✅ texto extraído',
  error: '❌ error',
}

const STATUS_COLOR = {
  pending: 'text-slate-500',
  extracting: 'text-indigo-700',
  extracted: 'text-emerald-700',
  error: 'text-red-700',
}

export default function ProcessingStatus({ files }) {
  if (files.length === 0) return null
  return (
    <ul className="space-y-1.5 text-sm">
      {files.map((f) => {
        const detail = describeDetail(f)
        return (
          <li
            key={f.id}
            className="flex items-center justify-between gap-3 rounded border border-slate-200 bg-slate-50 px-3 py-1.5"
          >
            <div className="min-w-0">
              <p className="truncate font-mono text-xs text-slate-700">{f.name}</p>
              {detail && <p className="text-[10px] text-slate-500">{detail}</p>}
            </div>
            <span className={`shrink-0 text-xs ${STATUS_COLOR[f.status] || 'text-slate-500'}`}>
              {STATUS_LABEL[f.status] || f.status}
              {f.status === 'extracting' && f.pageProgress
                ? ` (pág. ${f.pageProgress.i}/${f.pageProgress.total}, ${f.pageProgress.mode})`
                : ''}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function describeDetail(f) {
  if (f.kind === 'image') return 'imagen → OCR'
  if (f.kind === 'pdf') {
    const parts = [`PDF, ${f.pages || '?'} pág.`]
    if (f.scannedPages != null && f.totalPages != null && f.scannedPages > 0) {
      parts.push(`${f.scannedPages} escaneada${f.scannedPages === 1 ? '' : 's'} (OCR)`)
    }
    return parts.join(' · ')
  }
  if (f.error) return f.error
  return null
}
