/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}

// Minimal WebCodecs ImageDecoder declarations (not yet in TypeScript's standard libs)
interface ImageDecodeResult {
  image: VideoFrame
  complete: boolean
}

interface ImageTrack {
  readonly animated: boolean
  readonly frameCount: number
  readonly repetitionCount: number
  selected: boolean
}

interface ImageTrackList {
  readonly ready: Promise<void>
  readonly length: number
  readonly selectedIndex: number
  readonly selectedTrack: ImageTrack | null
}

declare class ImageDecoder {
  constructor(init: { data: BufferSource | ReadableStream; type: string })
  readonly complete: boolean
  readonly completed: Promise<void>
  readonly tracks: ImageTrackList
  decode(options?: { frameIndex?: number; completeFramesOnly?: boolean }): Promise<ImageDecodeResult>
  close(): void
  static isTypeSupported(type: string): Promise<boolean>
}

declare module 'gifsicle-wasm-browser' {
  interface GifsicleInput {
    file: string | File | Blob | ArrayBuffer
    name: string
  }

  interface GifsicleOptions {
    input: GifsicleInput[]
    command: string[]
    folder?: string[]
    isStrict?: boolean
  }

  const gifsicle: {
    run(options: GifsicleOptions): Promise<File[]>
  }

  export default gifsicle
}
