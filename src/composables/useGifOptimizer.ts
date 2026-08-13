import { ref, shallowRef } from 'vue'
import gifsicle from 'gifsicle-wasm-browser'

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

  function loadFile(file: File) {
    if (!file.type.includes('gif')) {
      error.value = 'Please upload a GIF file'
      return
    }

    originalFile.value = file
    originalSize.value = file.size
    originalUrl.value = URL.createObjectURL(file)

    optimizedFile.value = null
    optimizedUrl.value = null
    optimizedSize.value = 0
    error.value = null
    progress.value = 0
  }

  async function optimize(lossyLevel: number) {
    if (!originalFile.value) return

    isProcessing.value = true
    error.value = null
    progress.value = 10

    try {
      const arrayBuffer = await originalFile.value.arrayBuffer()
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
        error.value = 'Optimization produced no output. The GIF may be corrupted.'
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Optimization failed'
    } finally {
      isProcessing.value = false
    }
  }

  function reset() {
    if (originalUrl.value) URL.revokeObjectURL(originalUrl.value)
    if (optimizedUrl.value) URL.revokeObjectURL(optimizedUrl.value)

    originalFile.value = null
    originalUrl.value = null
    originalSize.value = 0
    optimizedFile.value = null
    optimizedUrl.value = null
    optimizedSize.value = 0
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
    reset,
    formatSize,
    getReductionPercent,
  }
}
