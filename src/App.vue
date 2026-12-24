<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { isTauri, invoke } from '@tauri-apps/api/core'
import { save } from '@tauri-apps/plugin-dialog'
import { openUrl } from '@tauri-apps/plugin-opener'
import { useGifOptimizer } from './composables/useGifOptimizer'
import { t, toggleLocale } from './i18n'

const {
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
} = useGifOptimizer()

type Method = 'gifsicle' | 'gifski'
const activeMethod = ref<Method>('gifsicle')
const lossyLevel = ref(30)
const gifskiQuality = ref(90)
const isDragOver = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

const hasFile = computed(() => originalUrl.value !== null)
const hasResult = computed(() => optimizedUrl.value !== null)
const reduction = computed(() => getReductionPercent())


function handleFileSelect(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.files && input.files[0]) {
    loadFile(input.files[0])
  }
}

function handleDrop(event: DragEvent) {
  isDragOver.value = false
  if (event.dataTransfer?.files[0]) {
    loadFile(event.dataTransfer.files[0])
  }
}

function handleDragOver() {
  isDragOver.value = true
}

function handleDragLeave() {
  isDragOver.value = false
}

async function handleOptimize() {
  if (activeMethod.value === 'gifski') {
    await optimizeWithGifski(gifskiQuality.value)
  } else {
    await optimize(lossyLevel.value)
  }
}

async function handleDownload() {
  const file = optimizedFile.value
  if (!file) return

  if (isTauri()) {
    try {
      const path = await save({
        defaultPath: 'optimized.gif',
        filters: [{ name: t('dialogGifFilter'), extensions: ['gif'] }],
      })
      if (!path) return
      const bytes = new Uint8Array(await file.arrayBuffer())
      await invoke('save_file', bytes, {
        headers: { 'x-save-path': encodeURIComponent(path) },
      })
    } catch (e) {
      error.value = e instanceof Error ? e.message : t('errSaveFailed')
    }
    return
  }

  const link = document.createElement('a')
  link.href = optimizedUrl.value!
  link.download = 'optimized.gif'
  link.click()
}

// WKWebView does not open target="_blank" links in the system browser on its own
async function handleExternalClick(event: MouseEvent) {
  if (!isTauri()) return
  const anchor = (event.target as HTMLElement | null)?.closest('a[target="_blank"]')
  if (!anchor) return
  event.preventDefault()
  const href = anchor.getAttribute('href')
  if (href) {
    try {
      await openUrl(href)
    } catch {
      // Ignore links that the opener scope does not allow
    }
  }
}

function handleReset() {
  reset()
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

// Results from one method must not linger when switching to the other
watch(activeMethod, () => {
  clearResult()
})

let debounceTimer: ReturnType<typeof setTimeout>
watch(lossyLevel, () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    if (hasFile.value && activeMethod.value === 'gifsicle') handleOptimize()
  }, 300)
})

// gifski encoding is heavier, so use a longer debounce
watch(gifskiQuality, () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    if (hasFile.value && activeMethod.value === 'gifski') handleOptimize()
  }, 500)
})
</script>

<template>
  <div class="app" @click="handleExternalClick">
    <!-- Header -->
    <header class="header">
      <div class="header-inner">
        <div class="logo">
          <img src="/logo.svg" alt="Logo" class="logo-img" />
          <span class="logo-text">GMJJ GIF Optimizer</span>
        </div>
        <button class="lang-toggle" type="button" @click="toggleLocale">
          🌐 {{ t('switchLanguage') }}
        </button>
      </div>
    </header>

    <!-- Main Content -->
    <main class="main">
      <div class="container">
        <h1 class="page-title">{{ t('pageTitle') }}</h1>
        <p class="page-desc" v-html="t('pageDesc')"></p>

        <!-- Upload Section -->
        <div v-if="!hasFile" class="upload-section">
          <div
            class="upload-area"
            :class="{ 'drag-over': isDragOver }"
            @drop.prevent="handleDrop"
            @dragover.prevent="handleDragOver"
            @dragleave="handleDragLeave"
            @click="fileInput?.click()"
          >
            <div class="upload-icon">📁</div>
            <p class="upload-text">{{ t('uploadText') }}</p>
            <p class="upload-hint">{{ t('uploadHint') }}</p>
            <input
              ref="fileInput"
              type="file"
              accept=".gif,image/gif"
              class="file-input"
              @change="handleFileSelect"
            />
          </div>
        </div>

        <!-- Settings & Preview Section -->
        <div v-if="hasFile" class="workspace">
          <!-- Controls -->
          <div class="controls-panel">
            <!-- Method Tabs -->
            <div class="method-tabs">
              <button
                class="method-tab"
                :class="{ active: activeMethod === 'gifsicle' }"
                @click="activeMethod = 'gifsicle'"
              >
                {{ t('tabLossy') }}
              </button>
              <button
                class="method-tab"
                :class="{ active: activeMethod === 'gifski' }"
                @click="activeMethod = 'gifski'"
              >
                {{ t('tabGifski') }}
              </button>
            </div>

            <div v-if="activeMethod === 'gifsicle'" class="control-group">
              <h3 class="control-title">{{ t('lossyTitle') }}</h3>
              <p class="control-desc">
                {{ t('lossyDesc') }}
              </p>

              <div class="slider-container">
                <label class="slider-label">
                  {{ t('compressionLevel') }} <strong>{{ lossyLevel }}</strong>
                </label>
                <input
                  v-model.number="lossyLevel"
                  type="range"
                  min="1"
                  max="200"
                  class="slider"
                />
                <div class="slider-marks">
                  <span>{{ t('lossyMin') }}</span>
                  <span>100</span>
                  <span>{{ t('lossyMax') }}</span>
                </div>
              </div>

              <div class="recommended" v-html="t('lossyRecommended')"></div>
              <p class="recommended-tip">{{ t('lossyTip') }}</p>
            </div>

            <div v-else class="control-group">
              <h3 class="control-title">{{ t('gifskiTitle') }}</h3>
              <p class="control-desc" v-html="t('gifskiDesc')"></p>

              <div class="slider-container">
                <label class="slider-label">
                  {{ t('qualityLabel') }} <strong>{{ gifskiQuality }}</strong>
                </label>
                <input
                  v-model.number="gifskiQuality"
                  type="range"
                  min="1"
                  max="100"
                  class="slider"
                />
                <div class="slider-marks">
                  <span>{{ t('qualityMin') }}</span>
                  <span>50</span>
                  <span>{{ t('qualityMax') }}</span>
                </div>
              </div>

              <div class="recommended" v-html="t('gifskiRecommended')"></div>
            </div>

            <!-- Action Buttons -->
            <div class="actions">
              <button
                class="btn btn-primary"
                :disabled="isProcessing"
                @click="handleOptimize"
              >
                <span v-if="isProcessing">{{ t('processing') }}</span>
                <span v-else>{{ activeMethod === 'gifski' ? t('reencodeGif') : t('optimizeGif') }}</span>
              </button>
              <button class="btn btn-secondary" @click="handleReset">
                {{ t('uploadNewFile') }}
              </button>
            </div>

            <!-- Error -->
            <div v-if="error" class="error-msg">
              ❌ {{ error }}
            </div>
          </div>

          <!-- Preview Section -->
          <div class="preview-section">
            <div class="preview-grid">
              <!-- Original -->
              <div class="preview-card">
                <h4 class="preview-title">{{ t('original') }}</h4>
                <div class="preview-image-wrapper">
                  <img v-if="originalUrl" :src="originalUrl" :alt="t('altOriginal')" class="preview-image" />
                </div>
                <div class="preview-info">
                  <span class="size-badge">{{ formatSize(originalSize) }}</span>
                </div>
              </div>

              <!-- Loading placeholder takes the optimized slot while processing -->
              <div class="preview-card" v-if="isProcessing">
                <h4 class="preview-title">{{ t('optimized') }}</h4>
                <div class="preview-image-wrapper loading-wrapper">
                  <div class="loading">
                    <div class="spinner"></div>
                    <p class="loading-text">{{ t('processing') }}</p>
                    <div class="loading-progress">
                      <div class="loading-progress-fill" :style="{ width: progress + '%' }"></div>
                    </div>
                    <span class="loading-percent">{{ progress }}%</span>
                  </div>
                </div>
              </div>

              <!-- Optimized -->
              <div class="preview-card" v-else-if="hasResult">
                <h4 class="preview-title">{{ t('optimized') }}</h4>
                <div class="preview-image-wrapper">
                  <img :src="optimizedUrl!" :alt="t('altOptimized')" class="preview-image" />
                </div>
                <div class="preview-info">
                  <span class="size-badge size-badge-green">{{ formatSize(optimizedSize) }}</span>
                  <span class="reduction-badge" v-if="reduction > 0">
                    -{{ reduction }}%
                  </span>
                </div>
              </div>
            </div>

            <!-- Download -->
            <div v-if="hasResult && !isProcessing" class="download-section">
              <button class="btn btn-download" @click="handleDownload">
                {{ t('download') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Footer -->
    <footer class="footer">
      <div class="container">
        <p>{{ t('footer') }}</p>
      </div>
    </footer>
  </div>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background: #f5f5f5;
  color: #333;
  line-height: 1.6;
}

.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
</style>

<style scoped>
/* Header */
.header {
  background: #2c3e50;
  color: white;
  padding: 0;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.header-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.lang-toggle {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 6px;
  padding: 5px 12px;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.2s;
}

.lang-toggle:hover {
  background: rgba(255, 255, 255, 0.22);
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 0;
  font-size: 20px;
  font-weight: bold;
}

.logo-img {
  width: 36px;
  height: 36px;
}

/* Main */
.main {
  flex: 1;
  padding: 30px 0;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.page-title {
  font-size: 28px;
  color: #2c3e50;
  margin-bottom: 8px;
}

.page-desc {
  color: #666;
  margin-bottom: 24px;
  font-size: 14px;
}

.page-desc :deep(a) {
  color: #3498db;
  text-decoration: none;
}

.page-desc :deep(a:hover) {
  text-decoration: underline;
}

/* Upload */
.upload-section {
  margin-top: 20px;
}

.upload-area {
  border: 3px dashed #ccc;
  border-radius: 12px;
  padding: 60px 40px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  background: white;
}

.upload-area:hover,
.upload-area.drag-over {
  border-color: #3498db;
  background: #f0f7ff;
}

.upload-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.upload-text {
  font-size: 18px;
  color: #555;
  margin-bottom: 8px;
}

.upload-hint {
  font-size: 13px;
  color: #999;
}

.file-input {
  display: none;
}

/* Workspace */
.workspace {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 24px;
  margin-top: 20px;
}

@media (max-width: 900px) {
  .workspace {
    grid-template-columns: 1fr;
  }
}

/* Controls */
.controls-panel {
  background: white;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  height: fit-content;
}

/* Method Tabs */
.method-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 20px;
  background: #ecf0f1;
  border-radius: 8px;
  padding: 4px;
}

.method-tab {
  flex: 1;
  padding: 8px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  font-size: 13px;
  font-weight: 600;
  color: #666;
  cursor: pointer;
  transition: all 0.2s;
}

.method-tab:hover {
  color: #2c3e50;
}

.method-tab.active {
  background: white;
  color: #2c3e50;
  box-shadow: 0 1px 3px rgba(0,0,0,0.15);
}

.control-group {
  margin-bottom: 20px;
}

.control-desc :deep(a) {
  color: #3498db;
  text-decoration: none;
}

.control-desc :deep(a:hover) {
  text-decoration: underline;
}

.control-title {
  font-size: 16px;
  color: #2c3e50;
  margin-bottom: 8px;
}

.control-desc {
  font-size: 13px;
  color: #666;
  margin-bottom: 16px;
}

.slider-container {
  margin-bottom: 16px;
}

.slider-label {
  display: block;
  font-size: 14px;
  margin-bottom: 8px;
  color: #444;
}

.slider {
  width: 100%;
  height: 6px;
  -webkit-appearance: none;
  appearance: none;
  background: #e0e0e0;
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #3498db;
  cursor: pointer;
  box-shadow: 0 1px 3px rgba(0,0,0,0.2);
}

.slider::-moz-range-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #3498db;
  cursor: pointer;
  border: none;
}

.slider-marks {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}

.recommended {
  background: #fff3cd;
  border: 1px solid #ffc107;
  border-radius: 6px;
  padding: 10px 12px;
  font-size: 13px;
  color: #856404;
}

.recommended-tip {
  margin-top: 8px;
  font-size: 12px;
  color: #666;
}

/* Actions */
.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 20px;
}

.btn {
  padding: 12px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2980b9;
}

.btn-secondary {
  background: #ecf0f1;
  color: #555;
}

.btn-secondary:hover {
  background: #dfe6e9;
}

.btn-download {
  background: #27ae60;
  color: white;
  font-size: 16px;
  padding: 14px 28px;
}

.btn-download:hover {
  background: #219a52;
}

/* Loading */
.loading-wrapper {
  background: #fafbfc;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 20px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #e0e0e0;
  border-top-color: #3498db;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-text {
  font-size: 14px;
  color: #555;
}

.loading-progress {
  width: 80%;
  max-width: 240px;
  height: 6px;
  background: #e0e0e0;
  border-radius: 3px;
  overflow: hidden;
}

.loading-progress-fill {
  height: 100%;
  background: #3498db;
  border-radius: 3px;
  transition: width 0.3s;
}

.loading-percent {
  font-size: 13px;
  font-weight: 600;
  color: #3498db;
}

/* Error */
.error-msg {
  background: #fee;
  border: 1px solid #fcc;
  border-radius: 6px;
  padding: 12px;
  margin-top: 16px;
  font-size: 13px;
  color: #c33;
}

/* Preview */
.preview-section {
  min-width: 0;
}

.preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
}

.preview-card {
  background: white;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.preview-title {
  font-size: 14px;
  color: #666;
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.preview-image-wrapper {
  background: repeating-conic-gradient(#f0f0f0 0% 25%, white 0% 50%) 50% / 16px 16px;
  border-radius: 6px;
  padding: 8px;
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.preview-image {
  max-width: 100%;
  max-height: 400px;
  object-fit: contain;
}

.preview-info {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
}

.size-badge {
  background: #ecf0f1;
  color: #555;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
}

.size-badge-green {
  background: #d4edda;
  color: #155724;
}

.reduction-badge {
  background: #27ae60;
  color: white;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 700;
}

/* Download */
.download-section {
  margin-top: 24px;
  text-align: center;
}

/* Footer */
.footer {
  background: #2c3e50;
  color: rgba(255,255,255,0.7);
  padding: 20px 0;
  text-align: center;
  font-size: 13px;
  margin-top: auto;
}
</style>
