import encode from 'gifski-wasm'

interface EncodeRequest {
  buffer: ArrayBuffer
  quality: number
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

async function decodeGif(buffer: ArrayBuffer) {
  if (typeof ImageDecoder === 'undefined') {
    throw new Error('Your browser does not support the ImageDecoder API required for gifski reencoding. Please use a recent version of Chrome, Edge, Firefox or Safari.')
  }

  const decoder = new ImageDecoder({ data: buffer, type: 'image/gif' })
  await decoder.tracks.ready
  await decoder.completed

  const track = decoder.tracks.selectedTrack
  if (!track) {
    throw new Error('Could not read animation frames from the GIF.')
  }

  const frameCount = track.frameCount
  const frames: ImageData[] = []
  const frameDurations: number[] = []
  let width = 0
  let height = 0
  let canvas: OffscreenCanvas | null = null
  let ctx: OffscreenCanvasRenderingContext2D | null = null

  for (let i = 0; i < frameCount; i++) {
    const { image } = await decoder.decode({ frameIndex: i })

    if (!canvas) {
      width = image.displayWidth
      height = image.displayHeight
      canvas = new OffscreenCanvas(width, height)
      ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw new Error('Failed to create canvas context for frame extraction.')
    }

    // Each decoded frame is already fully composited per GIF disposal rules,
    // so the canvas must be cleared — otherwise previous frames bleed through
    // transparent regions and get baked into the output
    ctx!.clearRect(0, 0, width, height)
    ctx!.drawImage(image, 0, 0)
    frames.push(ctx!.getImageData(0, 0, width, height))

    // VideoFrame duration is in microseconds; gifski expects milliseconds
    frameDurations.push(Math.max(10, Math.round((image.duration ?? 100000) / 1000)))
    image.close()

    // Decoding takes the first ~40% of the progress bar
    post({ type: 'progress', value: 5 + Math.round(((i + 1) / frameCount) * 35) })
  }

  decoder.close()
  return { frames, frameDurations, width, height }
}

self.onmessage = async (event: MessageEvent<EncodeRequest>) => {
  const { buffer, quality } = event.data

  try {
    const { frames, frameDurations, width, height } = await decodeGif(buffer)

    if (frames.length < 2) {
      throw new Error('gifski requires an animated GIF with at least 2 frames.')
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
    post({ type: 'error', message: e instanceof Error ? e.message : 'gifski encoding failed' })
  }
}
