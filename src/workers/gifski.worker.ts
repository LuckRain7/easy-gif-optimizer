import encode from 'gifski-wasm'
import { parseGIF, decompressFrames } from 'gifuct-js'
import { translate, type Locale, type MessageKey } from '../i18n/messages'

interface EncodeRequest {
  buffer: ArrayBuffer
  quality: number
  locale?: Locale
}

interface ProgressMessage {
  type: 'progress'
  value: number
}

interface DoneMessage {
  type: 'done'
  data: Uint8Array
}

interface ErrorMessage {
  type: 'error'
  message: string
}

export type WorkerMessage = ProgressMessage | DoneMessage | ErrorMessage

function post(message: WorkerMessage, transfer: Transferable[] = []) {
  self.postMessage(message, { transfer })
}

// Pure-JS GIF decoding: WebCodecs' ImageDecoder is not available in Safari /
// WKWebView, so frames are decoded and composited here instead of via canvas,
// keeping behavior identical across browsers and the Tauri desktop app.
function decodeGif(buffer: ArrayBuffer, msg: (key: MessageKey) => string) {
  const gif = parseGIF(buffer)
  const rawFrames = decompressFrames(gif, true)
  if (rawFrames.length === 0) {
    throw new Error(msg('errNoFrames'))
  }

  const width = gif.lsd.width
  const height = gif.lsd.height
  const frames: Uint8Array[] = []
  const frameDurations: number[] = []

  // Fully composited canvas state, initialized to transparent black
  let canvas = new Uint8Array(width * height * 4)
  let previousState: Uint8Array | null = null

  for (let index = 0; index < rawFrames.length; index++) {
    const frame = rawFrames[index]
    const disposal = frame.disposalType ?? 0
    if (disposal === 3) {
      previousState = canvas.slice()
    }

    const { top, left, width: fw, height: fh } = frame.dims
    const patch = frame.patch

    // Draw the frame patch onto the canvas, skipping transparent pixels so
    // previous frames show through transparent regions
    for (let y = 0; y < fh; y++) {
      const cy = top + y
      if (cy < 0 || cy >= height) continue
      for (let x = 0; x < fw; x++) {
        const cx = left + x
        if (cx < 0 || cx >= width) continue
        const si = (y * fw + x) * 4
        const alpha = patch[si + 3]
        if (alpha === 0) continue
        const di = (cy * width + cx) * 4
        if (alpha === 255) {
          canvas[di] = patch[si]
          canvas[di + 1] = patch[si + 1]
          canvas[di + 2] = patch[si + 2]
          canvas[di + 3] = 255
        } else {
          // Source-over blend for partially transparent pixels
          const sa = alpha / 255
          const da = canvas[di + 3] / 255
          const outA = sa + da * (1 - sa)
          canvas[di] = (patch[si] * sa + canvas[di] * da * (1 - sa)) / outA
          canvas[di + 1] = (patch[si + 1] * sa + canvas[di + 1] * da * (1 - sa)) / outA
          canvas[di + 2] = (patch[si + 2] * sa + canvas[di + 2] * da * (1 - sa)) / outA
          canvas[di + 3] = outA * 255
        }
      }
    }

    frames.push(canvas.slice())

    // gifuct-js reports delay in milliseconds
    frameDurations.push(Math.max(10, Math.round(frame.delay ?? 100)))

    // Apply the frame's disposal method before the next frame is drawn
    if (disposal === 2) {
      // Restore to background color (transparent) in the frame's area
      for (let y = 0; y < fh; y++) {
        const cy = top + y
        if (cy < 0 || cy >= height) continue
        for (let x = 0; x < fw; x++) {
          const cx = left + x
          if (cx < 0 || cx >= width) continue
          const di = (cy * width + cx) * 4
          canvas[di] = 0
          canvas[di + 1] = 0
          canvas[di + 2] = 0
          canvas[di + 3] = 0
        }
      }
    } else if (disposal === 3 && previousState) {
      canvas = previousState
    }
    previousState = null

    // Decoding takes the first ~40% of the progress bar
    post({ type: 'progress', value: 5 + Math.round(((index + 1) / rawFrames.length) * 35) })
  }

  return { frames, frameDurations, width, height }
}

self.onmessage = async (event: MessageEvent<EncodeRequest>) => {
  const { buffer, quality, locale = 'en' } = event.data
  const msg = (key: MessageKey) => translate(locale, key)

  try {
    const { frames, frameDurations, width, height } = decodeGif(buffer, msg)

    if (frames.length < 2) {
      throw new Error(msg('errNeedFrames'))
    }

    post({ type: 'progress', value: 45 })

    const gif = await encode({
      frames,
      frameDurations,
      width,
      height,
      quality,
    })

    post({ type: 'progress', value: 100 })
    post({ type: 'done', data: gif }, [gif.buffer])
  } catch (e) {
    post({ type: 'error', message: e instanceof Error ? e.message : msg('errEncodeFailed') })
  }
}