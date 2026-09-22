import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: "/easy-gif-optimizer/",
  plugins: [vue()],
  optimizeDeps: {
    // Pre-bundling would relocate gifski-wasm's JS into .vite/deps,
    // breaking its relative `new URL('gifski_wasm_bg.wasm', import.meta.url)` reference in dev
    exclude: ['gifski-wasm'],
  },
})
