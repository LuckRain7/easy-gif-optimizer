import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Tauri injects TAURI_ENV_PLATFORM for both `tauri dev` and `tauri build`.
// The desktop app serves assets from the root, while GitHub Pages hosts the
// web build under a sub-path.
const isTauri = Boolean(process.env.TAURI_ENV_PLATFORM)

export default defineConfig({
  base: isTauri ? '/' : '/easy-gif-optimizer/',
  plugins: [vue()],
  optimizeDeps: {
    // Pre-bundling would relocate gifski-wasm's JS into .vite/deps,
    // breaking its relative `new URL('gifski_wasm_bg.wasm', import.meta.url)` reference in dev
    exclude: ['gifski-wasm'],
  },
})
