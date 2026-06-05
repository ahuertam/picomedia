# picoMedia

Convierte imágenes y PDFs en bancos de preguntas markdown listos para **picoTester**. Todo se ejecuta en el navegador — sin cuenta, sin API key, sin backend.

```
[Foto/PDF] → [OCR / extracción de texto] → [LLM (Pollinations)] → [Banco .md para picoTester]
```

## Uso

1. `npm install`
2. `npm run dev` → abre `http://localhost:5173/picomedia/`
3. Arrastra apuntes en fotos, capturas, o PDFs (digitales o escaneados).
4. Pulsa **Generar banco**. La app extrae el texto y lo envía a un LLM gratuito (Pollinations).
5. Cuando el output pase la validación del parser de picoTester, pulsa **Descargar .md** y súbelo a [picoTester](https://ahuertam.github.io/picoTester/).

## Stack

| Capa | Tecnología |
|---|---|
| Build | Vite 5 |
| UI | React 18 (JavaScript vanilla) |
| Estilos | Tailwind CSS 3 |
| OCR | Tesseract.js v5 (modelos `spa` + `eng` servidos desde `public/`) |
| PDF | pdfjs-dist v4 (texto nativo + fallback a OCR por canvas) |
| LLM | [text.pollinations.ai](https://text.pollinations.ai/) (`openai-fast`, keyless) |
| Tests | Vitest (16 tests del parser) |

## Reutilización desde `picoTester`

- `IAconvertMD.md` (prompt del sistema) — copiado a `src/prompt/IAconvertMD.md`.
- `markdownParser.js` + sus 16 tests — copiados a `src/lib/`. Validan el output del LLM antes de permitir la descarga.
- `spa.traineddata` y `eng.traineddata` — copiados a `public/` (Tesseract los sirve desde ahí).
- `public/plantilla-ejemplo.md` — copia del original, enlazada desde el footer.

## Privacidad

- OCR y extracción de PDF corren en el navegador (Tesseract.js + pdfjs-dist).
- Solo el **texto extraído** se envía a `text.pollinations.ai` (servicio público, gratuito, sin auth) para generar las preguntas. No subas apuntes con datos personales sensibles.

## Scripts

```bash
npm run dev        # Vite dev server
npm run build      # build de producción
npm run preview    # preview del build
npm test           # Vitest (corre los 16 tests del parser)
```

## Estructura

```
src/
├── App.jsx                         orquestador del flujo
├── components/
│   ├── FileDropzone.jsx            drag&drop para imágenes y PDFs
│   ├── ProcessingStatus.jsx        estado por archivo (pending/extract/ok/error)
│   └── MarkdownPreview.jsx         preview + descarga + regenerar
├── lib/
│   ├── ocr.js                      wrapper Tesseract.js
│   ├── pdf.js                      extracción PDF híbrida (texto u OCR)
│   ├── llm.js                      cliente Pollinations
│   └── markdownParser.js           (copia de picoTester)
└── prompt/
    └── IAconvertMD.md              (copia de picoTester)
```

## Limitaciones conocidas

- Pollinations es un servicio público sin SLA: puede ir lento o devolver markdown malformado. La app expone un botón **Regenerar** que reintenta con otra semilla aleatoria.
- El parser exige ≥ 2 opciones y ≥ 1 correcta por pregunta; si el LLM no lo cumple, la descarga se bloquea y se muestra el error.
- No se procesan PDFs de más de ~10 MB para no saturar el navegador.
