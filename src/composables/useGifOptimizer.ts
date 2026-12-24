import { ref, shallowRef } from 'vue'
import gifsicle from 'gifsicle-wasm-browser'
import type { WorkerMessage } from '../workers/gifski.worker'
import { locale, t } from '../i18n'

export function useGifOptimizer() {
  const originalFile = shallowRef<File | null>(null)
  const originalUrl = ref<string | null>(null)
  const originalSize = ref(0)

  const optimizedFile = shallowRef<File | null>(null)
  const optimizedUrl = ref<string | null>(null)
  const optimizedSize = ref(0)

  const isProcessing = ref(false)
  const error = ref<string | null>(null)
  const progress = ref(0)

  // Cancels the in-flight gifski encode, if any. Encoding can take a long
  // time, so a stale run must never write results for a replaced file.
  let cancelGifski: (() => void) | null = null

  // Incremented to invalidate an in-flight gifsicle run whose promise cannot
  // be aborted; stale results are ignored when the id no longer matches.
  let gifsicleRunId = 0

  function cancelPending() {
    const cancel = cancelGifski
    cancelGifski = null
    cancel?.()
    gifsicleRunId++
    isProcessing.value = false
  }

  function clearOptimized() {
    if (optimizedUrl.value) URL.revokeObjectURL(optimizedUrl.value)
    optimizedFile.value = null
    optimizedUrl.value = null
    optimizedSize.value = 0
  }

  // Clears the optimized result without touching the source file, e.g. when
  // switching compression modes.
  function clearResult() {
    cancelPending()
    clearOptimized()
    error.value = null
    progress.value = 0
  }

  function loadFile(file: File) {
    // Some platforms (e.g. macOS WKWebView drag & drop) leave file.type empty,
    // so fall back to the file extension
    if (!file.type.includes('gif') && !file.name.toLowerCase().endsWith('.gif')) {
      error.value = t('errNotGif')
      return
    }

    cancelPending()

    originalFile.value = file
    originalSize.value = file.size
    originalUrl.value = URL.createObjectURL(file)

    clearOptimized()
    error.value = null
    progress.value = 0
  }

  async function optimize(lossyLevel: number) {
    if (!originalFile.value) return

    const cancel = cancelGifski
    cancelGifski = null
    cancel?.()
    const runId = ++gifsicleRunId

    isProcessing.value = true
    error.value = null
    progress.value = 10

    try {
      const arrayBuffer = await originalFile.value.arrayBuffer()
      if (runId !== gifsicleRunId) return
      progress.value = 30

      const results = await gifsicle.run({
        input: [{
          file: arrayBuffer,
          name: 'input.gif',
        }],
        command: [
          `-O1 --lossy=${lossyLevel} input.gif -o /out/output.gif`
        ],
      })
      if (runId !== gifsicleRunId) return

      progress.value = 90

      if (results && results.length > 0) {
        const resultFile = results[0]
        optimizedFile.value = resultFile
        optimizedSize.value = resultFile.size

        if (optimizedUrl.value) {
          URL.revokeObjectURL(optimizedUrl.value)
        }
        optimizedUrl.value = URL.createObjectURL(resultFile)
        progress.value = 100
      } else {
        error.value = t('errNoOutput')
      }
    } catch (e) {
      if (runId === gifsicleRunId) {
        error.value = e instanceof Error ? e.message : t('errOptimizeFailed')
      }
    } finally {
      if (runId === gifsicleRunId) {
        isProcessing.value = false
      }
    }
  }

  async function optimizeWithGifski(quality: number) {
    if (!originalFile.value) return

    // Cancel any in-flight gifski encode before starting a new one
    cancelGifski?.()
    gifsicleRunId++

    isProcessing.value = true
    error.value = null
    progress.value = 5

    const worker = new Worker(new URL('../workers/gifski.worker.ts', import.meta.url), {
      type: 'module',
    })

    // Register the cancel token before any await, so a new file load, reset,
    // or another encode can always cancel this run — even while the source
    // file is still being read
    let cancelled = false
    let rejectRun: ((e: Error) => void) | null = null
    const thisCancel = () => {
      cancelled = true
      // The cancelled run skips all state writes in its finally block,
      // so processing state must be released here
      isProcessing.value = false
      rejectRun?.(new Error('cancelled'))
    }
    cancelGifski = thisCancel

    try {
      const arrayBuffer = await originalFile.value.arrayBuffer()
      if (cancelled) return

      const data = await new Promise<Uint8Array>((resolve, reject) => {
        rejectRun = reject
        worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
          const msg = event.data
          if (msg.type === 'progress') {
            if (!cancelled) progress.value = msg.value
          } else if (msg.type === 'done') {
            resolve(msg.data)
          } else {
            reject(new Error(msg.message))
          }
        }
        worker.onerror = (event) => {
          reject(new Error(event.message || t('errGifskiWorkerFailed')))
        }
        worker.postMessage({ buffer: arrayBuffer, quality, locale: locale.value }, [arrayBuffer])
      })
      if (cancelled) return

      const resultFile = new File([data as BlobPart], 'output.gif', { type: 'image/gif' })
      optimizedFile.value = resultFile
      optimizedSize.value = resultFile.size

      if (optimizedUrl.value) {
        URL.revokeObjectURL(optimizedUrl.value)
      }
      optimizedUrl.value = URL.createObjectURL(resultFile)
      progress.value = 100
    } catch (e) {
      if (!cancelled) {
        error.value = e instanceof Error ? e.message : t('errGifskiFailed')
      }
    } finally {
      worker.terminate()
      if (!cancelled) {
        isProcessing.value = false
        if (cancelGifski === thisCancel) cancelGifski = null
      }
    }
  }

  function reset() {
    cancelPending()

    if (originalUrl.value) URL.revokeObjectURL(originalUrl.value)

    originalFile.value = null
    originalUrl.value = null
    originalSize.value = 0
    clearOptimized()
    error.value = null
    progress.value = 0
  }

  function formatSize(bytes: number): string {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  function getReductionPercent(): number {
    if (originalSize.value === 0 || optimizedSize.value === 0) return 0
    return Math.round((1 - optimizedSize.value / originalSize.value) * 100)
  }

  return {
    originalFile,
    originalUrl,
    originalSize,
    optimizedFile,
    optimizedUrl,
    optimizedSize,
    isProcessing,
    error,
    progress,
    loadFile,
    optimize,
    optimizeWithGifski,
    clearResult,
    reset,
    formatSize,
    getReductionPercent,
  }
}
