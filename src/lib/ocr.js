// Wrapper de Tesseract.js para el navegador.
// Carga los modelos de idioma desde /public (rutas /eng.traineddata, /spa.traineddata).
// El worker se crea una sola vez y se reutiliza entre archivos (singleton).

import { createWorker } from 'tesseract.js'

let workerPromise = null

/**
 * Asegura que el worker de Tesseract esté inicializado. Reutiliza la instancia
 * entre llamadas. Idiomas: español + inglés (igual que picoTester/scripts/ocrImages.mjs).
 *
 * @param {{ onProgress?: (fraccion: number) => void }} [opts]
 * @returns {Promise<import('tesseract.js').Worker>}
 */
export async function ensureWorker(opts = {}) {
  if (workerPromise) return workerPromise

  workerPromise = createWorker(['spa', 'eng'], 1, {
    langPath: '/',
    logger: (m) => {
      if (opts.onProgress && m.status === 'recognizing text') {
        opts.onProgress(m.progress)
      }
    },
  })

  return workerPromise
}

/**
 * Reconoce el texto de una imagen (Blob o File).
 *
 * @param {Blob} blob
 * @param {{ onProgress?: (fraccion: number) => void }} [opts]
 * @returns {Promise<string>} texto extraído, normalizado (trim, líneas vacías colapsadas)
 */
export async function recognizeImage(blob, opts = {}) {
  const worker = await ensureWorker(opts)
  const { data } = await worker.recognize(blob)
  return normalizeText(data.text)
}

/**
 * Reconoce el texto de un canvas (usado para PDFs escaneados renderizados).
 *
 * @param {HTMLCanvasElement} canvas
 * @param {{ onProgress?: (fraccion: number) => void }} [opts]
 * @returns {Promise<string>}
 */
export async function recognizeCanvas(canvas, opts = {}) {
  const worker = await ensureWorker(opts)
  const { data } = await worker.recognize(canvas)
  return normalizeText(data.text)
}

/**
 * Libera los recursos del worker. Útil al desmontar la app o tras largos periodos idle.
 */
export async function terminateWorker() {
  if (!workerPromise) return
  const worker = await workerPromise
  await worker.terminate()
  workerPromise = null
}

/**
 * Normaliza el texto OCR: trim por línea, colapsa 3+ saltos de línea a 2.
 * (Misma función que picoTester/scripts/ocrImages.mjs normalizeText.)
 */
function normalizeText(raw) {
  return (raw || '')
    .split('\n')
    .map((l) => l.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
