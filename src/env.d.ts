/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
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
