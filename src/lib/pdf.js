// Procesamiento de PDFs con pdfjs-dist: extracción de texto por página, con
// fallback a OCR (Tesseract) cuando la página parece escaneada (poco texto extraíble).

import * as pdfjsLib from 'pdfjs-dist'
// Vite resuelve el worker y lo empaqueta como asset. Lo registramos manualmente.
import workerSrc from 'pdfjs-dist/build/pdf.worker.mjs?url'
import { recognizeCanvas } from './ocr.js'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc

const SCAN_PAGE_TEXT_THRESHOLD = 50 // chars: si el texto extraído es menor, probablemente escaneada
const SCAN_PAGE_WORDS_THRESHOLD = 5 // palabras alfabéticas mínimas para considerar "tiene texto"
const RENDER_SCALE = 2 // 2x DPI → Tesseract lee mejor

/**
 * Extrae texto de cada página de un PDF.
 * Si una página parece escaneada, la renderiza y aplica OCR.
 *
 * @param {File|Blob} file
 * @param {{ onPageProgress?: (i: number, total: number, mode: 'text'|'ocr') => void }} [opts]
 * @returns {Promise<{ pages: Array<{ text: string, scanned: boolean }>, fullText: string }>}
 */
export async function extractTextFromPdf(file, opts = {}) {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const numPages = pdf.numPages
  const pages = []

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()
    const text = textContent.items.map((it) => it.str).join(' ').trim()

    if (!isScannedPage(text)) {
      pages.push({ text, scanned: false })
      opts.onPageProgress?.(i, numPages, 'text')
      continue
    }

    // Página escaneada: render a canvas 2x DPI y OCR.
    const viewport = page.getViewport({ scale: RENDER_SCALE })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext('2d')
    await page.render({ canvasContext: ctx, viewport }).promise
    const ocrText = await recognizeCanvas(canvas)
    pages.push({ text: ocrText, scanned: true })
    opts.onPageProgress?.(i, numPages, 'ocr')
  }

  const fullText = pages.map((p) => p.text).filter(Boolean).join('\n\n---\n\n')
  return { pages, fullText }
}

/**
 * Heurística: ¿la página parece escaneada (sin texto extraíble)?
 *  - Menos de SCAN_PAGE_TEXT_THRESHOLD chars, o
 *  - Menos de SCAN_PAGE_WORDS_THRESHOLD palabras alfabéticas de 3+ letras.
 */
export function isScannedPage(text) {
  if (!text) return true
  if (text.length < SCAN_PAGE_TEXT_THRESHOLD) return true
  const alphaWords = (text.match(/\b[a-záéíóúüñA-ZÁÉÍÓÚÜÑ]{3,}\b/g) || []).length
  return alphaWords < SCAN_PAGE_WORDS_THRESHOLD
}
