<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useGifOptimizer } from './composables/useGifOptimizer'

const {
  originalUrl,
  originalSize,
  optimizedUrl,
  optimizedSize,
  isProcessing,
  error,
  progress,
  loadFile,
  optimize,
  optimizeWithGifski,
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

function handleDownload() {
  const link = document.createElement('a')
  link.href = optimizedUrl.value!
  link.download = 'optimized.gif'
  link.click()
}

function handleReset() {
  reset()
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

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
  <div class="app">
    <!-- Header -->
    <header class="header">
      <div class="header-inner">
        <div class="logo">
          <img src="/logo.svg" alt="Logo" class="logo-img" />
          <span class="logo-text">EASY GIF Optimizer</span>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="main">
      <div class="container">
        <h1 class="page-title">GIF Optimizer</h1>
        <p class="page-desc">
          Compress GIF animations with lossy LZW compression, or reencode them for maximum quality.
          Powered by <a href="https://github.com/kohler/gifsicle" target="_blank">gifsicle</a>
          and <a href="https://gif.ski/" target="_blank">gifski</a>.
        </p>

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
            <p class="upload-text">Choose, paste, or drag and drop a file here</p>
            <p class="upload-hint">Supported: GIF | Max size: 200MB</p>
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
                Lossy Compression
              </button>
              <button
                class="method-tab"
                :class="{ active: activeMethod === 'gifski' }"
                @click="activeMethod = 'gifski'"
              >
                Reencode with gifski
              </button>
            </div>

            <div v-if="activeMethod === 'gifsicle'" class="control-group">
              <h3 class="control-title">Lossy GIF Compression</h3>
              <p class="control-desc">
                Implements lossy LZW compression. Reduces file size by 30%-50% with some quality loss.
              </p>

              <div class="slider-container">
                <label class="slider-label">
                  Compression Level: <strong>{{ lossyLevel }}</strong>
                </label>
                <input
                  v-model.number="lossyLevel"
                  type="range"
                  min="1"
                  max="200"
                  class="slider"
                />
                <div class="slider-marks">
                  <span>1 (Best quality)</span>
                  <span>100</span>
                  <span>200 (Smallest size)</span>
                </div>
              </div>

              <div class="recommended">
                💡 Recommended: <strong>30-60</strong> for best size/quality ratio
              </div>
            </div>

            <div v-else class="control-group">
              <h3 class="control-title">Reencode with gifski</h3>
              <p class="control-desc">
                Decodes all frames and re-encodes the GIF with
                <a href="https://gif.ski/" target="_blank">gifski</a>, which uses pngquant's
                cross-frame palettes and temporal dithering for the highest quality output.
                Slower, but can produce great results at lower quality settings.
              </p>

              <div class="slider-container">
                <label class="slider-label">
                  Quality: <strong>{{ gifskiQuality }}</strong>
                </label>
                <input
                  v-model.number="gifskiQuality"
                  type="range"
                  min="1"
                  max="100"
                  class="slider"
                />
                <div class="slider-marks">
                  <span>1 (Smallest size)</span>
                  <span>50</span>
                  <span>100 (Best quality)</span>
                </div>
              </div>

              <div class="recommended">
                💡 Recommended: <strong>70-90</strong>. Encoding may take a while for large GIFs.
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="actions">
              <button
                class="btn btn-primary"
                :disabled="isProcessing"
                @click="handleOptimize"
              >
                <span v-if="isProcessing">Processing...</span>
                <span v-else>{{ activeMethod === 'gifski' ? 'Reencode GIF' : 'Optimize GIF' }}</span>
              </button>
              <button class="btn btn-secondary" @click="handleReset">
                Upload New File
              </button>
            </div>

            <!-- Progress -->
            <div v-if="isProcessing" class="progress-bar">
              <div class="progress-fill" :style="{ width: progress + '%' }"></div>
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
                <h4 class="preview-title">Original</h4>
                <div class="preview-image-wrapper">
                  <img v-if="originalUrl" :src="originalUrl" alt="Original GIF" class="preview-image" />
                </div>
                <div class="preview-info">
                  <span class="size-badge">{{ formatSize(originalSize) }}</span>
                </div>
              </div>

              <!-- Optimized -->
              <div class="preview-card" v-if="hasResult">
                <h4 class="preview-title">Optimized</h4>
                <div class="preview-image-wrapper">
                  <img :src="optimizedUrl!" alt="Optimized GIF" class="preview-image" />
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
            <div v-if="hasResult" class="download-section">
              <button class="btn btn-download" @click="handleDownload">
                ⬇️ Download Optimized GIF
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Footer -->
    <footer class="footer">
      <div class="container">
        <p>EASY GIF Optimizer — Open source GIF compression powered by gifsicle</p>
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

.page-desc a {
  color: #3498db;
  text-decoration: none;
}

.page-desc a:hover {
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

.control-desc a {
  color: #3498db;
  text-decoration: none;
}

.control-desc a:hover {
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

/* Progress */
.progress-bar {
  height: 4px;
  background: #e0e0e0;
  border-radius: 2px;
  margin-top: 16px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #3498db;
  transition: width 0.3s;
  border-radius: 2px;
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
