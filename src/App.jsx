// Orquestador: upload → extracción de texto (OCR o PDF) → LLM (Pollinations)
// → validación con el parser de picoTester → preview + descarga del .md

import { useState, useCallback, useRef } from 'react'
import FileDropzone from './components/FileDropzone.jsx'
import ProcessingStatus from './components/ProcessingStatus.jsx'
import MarkdownPreview from './components/MarkdownPreview.jsx'
import { recognizeImage } from './lib/ocr.js'
import { extractTextFromPdf } from './lib/pdf.js'
import { generateQuestions } from './lib/llm.js'

const IMAGE_RE = /\.(jpe?g|png|webp)$/i
const PDF_RE = /\.pdf$/i

let nextId = 1
const newId = () => `f-${nextId++}`

export default function App() {
  const [files, setFiles] = useState([])
  const [markdown, setMarkdown] = useState(null)
  const [stage, setStage] = useState('idle') // 'idle' | 'extracting' | 'llm'
  const [error, setError] = useState(null)
  const seedRef = useRef(42)

  const handleFiles = useCallback((newFiles) => {
    setError(null)
    setMarkdown(null)
    const items = newFiles.map((f) => ({
      id: newId(),
      name: f.name,
      kind: PDF_RE.test(f.name) ? 'pdf' : 'image',
      file: f,
      status: 'pending',
    }))
    setFiles((prev) => [...prev, ...items])
  }, [])

  const updateFile = useCallback((id, patch) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  }, [])

  const clearAll = useCallback(() => {
    setFiles([])
    setMarkdown(null)
    setError(null)
    setStage('idle')
  }, [])

  const runPipeline = useCallback(async () => {
    if (files.length === 0) return
    setError(null)
    setMarkdown(null)
    setStage('extracting')

    const textParts = []
    for (const f of files) {
      if (f.status === 'extracted') {
        // Re-generación: reusar el texto cacheado en la propia entrada.
        if (f.cachedText) textParts.push(f.cachedText)
        continue
      }
      updateFile(f.id, { status: 'extracting' })
      try {
        if (f.kind === 'image') {
          const text = await recognizeImage(f.file)
          f.cachedText = text
          updateFile(f.id, { status: 'extracted' })
          textParts.push(text)
        } else {
          const { fullText, pages } = await extractTextFromPdf(f.file, {
            onPageProgress: (i, total, mode) => {
              updateFile(f.id, { pageProgress: { i, total, mode } })
            },
          })
          f.cachedText = fullText
          const scannedPages = pages.filter((p) => p.scanned).length
          updateFile(f.id, {
            status: 'extracted',
            pages: pages.length,
            scannedPages,
            pageProgress: null,
          })
          textParts.push(fullText)
        }
      } catch (e) {
        updateFile(f.id, { status: 'error', error: e.message })
        setError(`Falló ${f.name}: ${e.message}`)
      }
    }

    const combined = textParts.filter(Boolean).join('\n\n---\n\n')
    if (!combined.trim()) {
      setStage('idle')
      setError('No se pudo extraer texto de los archivos.')
      return
    }

    setStage('llm')
    try {
      const md = await generateQuestions(combined, { seed: seedRef.current })
      setMarkdown(md)
    } catch (e) {
      setError(`LLM falló: ${e.message}`)
    } finally {
      setStage('idle')
    }
  }, [files, updateFile])

  const regenerate = useCallback(() => {
    seedRef.current = Math.floor(Math.random() * 1_000_000)
    runPipeline()
  }, [runPipeline])

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <Header />

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800">1. Sube apuntes</h2>
        <p className="mt-1 text-sm text-slate-500">
          Fotos de apuntes, capturas, manuales escaneados o PDFs (digitales o escaneados).
          Todo se procesa en tu navegador, nada se sube hasta el último paso.
        </p>
        <div className="mt-4">
          <FileDropzone onFiles={handleFiles} disabled={stage !== 'idle'} />
        </div>
      </section>

      {files.length > 0 && (
        <section className="mt-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              2. Archivos en cola ({files.length})
            </h2>
            <button
              onClick={clearAll}
              disabled={stage !== 'idle'}
              className="text-xs font-medium text-slate-500 underline-offset-2 hover:underline disabled:opacity-50"
            >
              Limpiar
            </button>
          </div>
          <div className="mt-3">
            <ProcessingStatus files={files} />
          </div>
          <div className="mt-5 flex justify-end">
            <button
              onClick={runPipeline}
              disabled={stage !== 'idle'}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {stage === 'extracting' && 'Extrayendo texto…'}
              {stage === 'llm' && 'Generando preguntas…'}
              {stage === 'idle' && (markdown ? '🔁 Regenerar' : '✨ Generar banco')}
            </button>
          </div>
        </section>
      )}

      {error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {markdown && (
        <section className="mt-4">
          <h2 className="sr-only">3. Banco generado</h2>
          <MarkdownPreview
            markdown={markdown}
            onRegenerate={regenerate}
            onClearAll={clearAll}
            isGenerating={stage !== 'idle'}
          />
        </section>
      )}

      <Footer />
    </div>
  )
}

function Header() {
  return (
    <header className="text-center">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        pico<span className="text-indigo-600">Media</span>
      </h1>
      <p className="mt-2 text-sm text-slate-600 sm:text-base">
        Convierte imágenes y PDFs en bancos de preguntas markdown para{' '}
        <a
          href="https://github.com/ahuertam/picoTester"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-indigo-600 underline-offset-2 hover:underline"
        >
          picoTester
        </a>
        .
      </p>
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-10 space-y-2 text-center text-xs text-slate-500">
      <p>
        🔒 Tus archivos se procesan en tu navegador. El texto extraído se envía a{' '}
        <a
          href="https://text.pollinations.ai/"
          target="_blank"
          rel="noreferrer"
          className="underline-offset-2 hover:underline"
        >
          text.pollinations.ai
        </a>{' '}
        (servicio público gratuito) para generar las preguntas. No subas apuntes con datos
        sensibles.
      </p>
      <p>
        ¿Formato de salida?{' '}
        <a
          href="/plantilla-ejemplo.md"
          download
          className="underline-offset-2 hover:underline"
        >
          Descargar plantilla de ejemplo
        </a>
        .
      </p>
    </footer>
  )
}
