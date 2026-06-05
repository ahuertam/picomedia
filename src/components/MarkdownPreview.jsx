// Vista previa del .md generado + botones de descarga / regenerar.
// Muestra el resultado del parser (preguntas válidas, fatales, warnings).

import { useMemo, useState } from 'react'
import { parseMarkdown } from '../lib/markdownParser.js'

export default function MarkdownPreview({ markdown, onRegenerate, onClearAll, isGenerating }) {
  const [showRaw, setShowRaw] = useState(false)

  const validation = useMemo(() => {
    if (!markdown) return null
    return parseMarkdown(markdown)
  }, [markdown])

  if (!markdown) return null

  const { questions = [], errors = [] } = validation || {}
  const fatals = errors.filter((e) => e.severity === 'fatal')
  const warnings = errors.filter((e) => e.severity === 'warning')
  const downloadDisabled = questions.length === 0

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800">
          Banco generado ({questions.length} pregunta{questions.length === 1 ? '' : 's'})
        </h3>
        <div className="flex gap-2 text-xs">
          <button
            onClick={() => setShowRaw((v) => !v)}
            className="font-medium text-slate-500 underline-offset-2 hover:underline"
          >
            {showRaw ? 'Ver resumen' : 'Ver markdown'}
          </button>
          <button
            onClick={onClearAll}
            className="font-medium text-slate-500 underline-offset-2 hover:underline"
          >
            Empezar de cero
          </button>
        </div>
      </div>

      {fatals.length > 0 && (
        <div className="mt-3 rounded border border-red-200 bg-red-50 p-3">
          <p className="text-sm font-semibold text-red-700">
            ❌ {fatals.length} error{fatals.length === 1 ? '' : 'es'} fatal
            {fatals.length === 1 ? '' : 'es'} — la descarga está deshabilitada
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-slate-700">
            {fatals.slice(0, 5).map((e, i) => (
              <li key={i}>{e.message}</li>
            ))}
            {fatals.length > 5 && <li>… y {fatals.length - 5} más</li>}
          </ul>
          <p className="mt-2 text-xs text-slate-600">
            Pulsa <strong>Regenerar</strong> para volver a llamar al LLM con otra semilla.
          </p>
        </div>
      )}

      {fatals.length === 0 && warnings.length > 0 && (
        <details className="mt-3 rounded border border-amber-200 bg-amber-50 p-3">
          <summary className="cursor-pointer text-sm font-semibold text-amber-700">
            ⚠️ {warnings.length} aviso{warnings.length === 1 ? '' : 's'} (no bloqueante)
          </summary>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-slate-700">
            {warnings.map((e, i) => (
              <li key={i}>{e.message}</li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-4 max-h-96 overflow-auto rounded border border-slate-200 bg-slate-50 p-3">
        {showRaw ? (
          <pre className="whitespace-pre-wrap break-words font-mono text-xs text-slate-800">
            {markdown}
          </pre>
        ) : (
          <MarkdownSummary markdown={markdown} />
        )}
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          onClick={onRegenerate}
          disabled={isGenerating}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isGenerating ? 'Regenerando…' : '🔁 Regenerar'}
        </button>
        <button
          onClick={() => downloadMarkdown(markdown)}
          disabled={downloadDisabled}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          ⬇️ Descargar .md
        </button>
      </div>
    </div>
  )
}

function MarkdownSummary({ markdown }) {
  // Preview rápido: extrae título (#) y cuenta preguntas, sin parsear.
  const titleMatch = markdown.match(/^#\s+(.+)$/m)
  const title = titleMatch ? titleMatch[1] : '(sin título)'
  const questionCount = (markdown.match(/^##\s+/gm) || []).length
  const firstQuestions = markdown.split(/^##\s+/m).slice(1, 6)

  return (
    <div className="space-y-2 text-xs text-slate-700">
      <p>
        <strong>Título:</strong> {title}
      </p>
      <p>
        <strong>Preguntas detectadas:</strong> {questionCount}
      </p>
      {firstQuestions.length > 0 && (
        <div>
          <p className="font-semibold">Primeras preguntas:</p>
          <ol className="ml-4 list-decimal space-y-1">
            {firstQuestions.map((q, i) => {
              const head = q.split('\n')[0].trim()
              return <li key={i}>{head.slice(0, 80)}</li>
            })}
            {questionCount > firstQuestions.length && <li>…</li>}
          </ol>
        </div>
      )}
    </div>
  )
}

function downloadMarkdown(md) {
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = suggestedFilename(md)
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function suggestedFilename(md) {
  const titleMatch = md.match(/^#\s+(.+)$/m)
  const base = titleMatch
    ? titleMatch[1]
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .slice(0, 60)
    : 'banco-picotester'
  return `${base}.md`
}
