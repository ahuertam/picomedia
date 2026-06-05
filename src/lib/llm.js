// Cliente para Pollinations (https://text.pollinations.ai/), servicio gratuito
// y sin API key. Devuelve texto plano.
// Endpoint POST / con body { messages: [...], model, seed }.

import systemPromptRaw from '../prompt/IAconvertMD.md?raw'

const POLLINATIONS_URL = 'https://text.pollinations.ai/'
const DEFAULT_MODEL = 'openai-fast'
const DEFAULT_TIMEOUT_MS = 90_000

/**
 * Genera un banco de preguntas en markdown a partir de texto extraído (OCR
 * o de un PDF). Usa el prompt del sistema copiado verbatim desde
 * picoTester/IAconvertMD.md.
 *
 * @param {string} extractedText  Texto OCR / extraído del PDF.
 * @param {{ seed?: number, model?: string, timeoutMs?: number, signal?: AbortSignal }} [opts]
 * @returns {Promise<string>} markdown listo para descargar.
 */
export async function generateQuestions(extractedText, opts = {}) {
  const { seed = 42, model = DEFAULT_MODEL, timeoutMs = DEFAULT_TIMEOUT_MS, signal } = opts

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(new Error('Timeout al llamar al LLM')), timeoutMs)
  // Encadenar señal externa
  if (signal) signal.addEventListener('abort', () => controller.abort(signal.reason), { once: true })

  let response
  try {
    response = await fetch(POLLINATIONS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        seed,
        messages: [
          { role: 'system', content: systemPromptRaw },
          { role: 'user', content: extractedText },
        ],
      }),
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timeoutId)
  }

  if (!response.ok) {
    throw new Error(`Pollinations respondió con HTTP ${response.status}`)
  }

  // Pollinations devuelve texto plano (no JSON). Algunos modelos podrían envolver
  // en ```markdown ``` a pesar del prompt; stripCodeFence los limpia.
  const raw = await response.text()
  return stripCodeFence(raw)
}

/**
 * Limpia envoltorios ```markdown ... ``` o ``` ... ``` que el LLM a veces añade
 * a pesar de las instrucciones del prompt.
 */
function stripCodeFence(text) {
  let t = text.trim()
  // ```markdown ... ```
  const mdFence = t.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```\s*$/)
  if (mdFence) return mdFence[1].trim()
  // ``` ... ``` (sin etiqueta)
  const plainFence = t.match(/^```\s*\n([\s\S]*?)\n```\s*$/)
  if (plainFence) return plainFence[1].trim()
  return t
}
