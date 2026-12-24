export type Locale = 'en' | 'zh'

const en = {
  pageTitle: 'GIF Optimizer',
  pageDesc:
    'Compress GIF animations with lossy LZW compression, or reencode them for maximum quality. Powered by <a href="https://github.com/kohler/gifsicle" target="_blank">gifsicle</a> and <a href="https://gif.ski/" target="_blank">gifski</a>.',
  uploadText: 'Choose, paste, or drag and drop a file here',
  uploadHint: 'Supported: GIF | Max size: 200MB',
  tabLossy: 'Lossy Compression',
  tabGifski: 'Reencode with gifski',
  lossyTitle: 'Lossy GIF Compression',
  lossyDesc:
    'Implements lossy LZW compression. Reduces file size by 30%-50% with some quality loss.',
  compressionLevel: 'Compression Level:',
  lossyMin: '1 (Best quality)',
  lossyMax: '200 (Smallest size)',
  lossyRecommended: '💡 Recommended: <strong>30-60</strong> for best size/quality ratio',
  lossyTip: 'If the compressed size still does not meet your needs, switch to "Reencode with gifski" and try again.',
  gifskiTitle: 'Reencode with gifski',
  gifskiDesc:
    'Decodes all frames and re-encodes the GIF with <a href="https://gif.ski/" target="_blank">gifski</a>, which uses pngquant\'s cross-frame palettes and temporal dithering for the highest quality output. Slower, but can produce great results at lower quality settings.',
  qualityLabel: 'Quality:',
  qualityMin: '1 (Smallest size)',
  qualityMax: '100 (Best quality)',
  gifskiRecommended:
    '💡 Recommended: <strong>70-90</strong>. Encoding may take a while for large GIFs.',
  processing: 'Processing...',
  reencodeGif: 'Reencode GIF',
  optimizeGif: 'Optimize GIF',
  uploadNewFile: 'Upload New File',
  original: 'Original',
  optimized: 'Optimized',
  altOriginal: 'Original GIF',
  altOptimized: 'Optimized GIF',
  download: '⬇️ Download Optimized GIF',
  footer: 'GMJJ GIF Optimizer — Open source GIF compression powered by gifsicle',
  switchLanguage: '中文',
  errNotGif: 'Please upload a GIF file',
  errNoOutput: 'Optimization produced no output. The GIF may be corrupted.',
  errOptimizeFailed: 'Optimization failed',
  errGifskiFailed: 'gifski reencoding failed',
  errGifskiWorkerFailed: 'gifski worker failed',
  errSaveFailed: 'Failed to save file',
  dialogGifFilter: 'GIF Image',
  errNoFrames: 'Could not read animation frames from the GIF.',
  errNeedFrames: 'gifski requires an animated GIF with at least 2 frames.',
  errEncodeFailed: 'gifski encoding failed',
}

export type MessageKey = keyof typeof en

const zh: Record<MessageKey, string> = {
  pageTitle: 'GIF 优化器',
  pageDesc:
    '使用有损 LZW 压缩 GIF 动画，或重新编码以获得最佳画质。由 <a href="https://github.com/kohler/gifsicle" target="_blank">gifsicle</a> 和 <a href="https://gif.ski/" target="_blank">gifski</a> 提供支持。',
  uploadText: '点击选择、粘贴或拖拽文件到此处',
  uploadHint: '支持格式：GIF | 最大 200MB',
  tabLossy: '有损压缩',
  tabGifski: '使用 gifski 重编码',
  lossyTitle: '有损 GIF 压缩',
  lossyDesc: '采用有损 LZW 压缩，可将文件体积减少 30%-50%，但会有一定画质损失。',
  compressionLevel: '压缩级别：',
  lossyMin: '1（画质最佳）',
  lossyMax: '200（体积最小）',
  lossyRecommended: '💡 推荐：<strong>30-60</strong>，体积与画质最均衡',
  lossyTip: '如果压缩后体积仍未达到要求，可以切换到「使用 gifski 重编码」再尝试。',
  gifskiTitle: '使用 gifski 重编码',
  gifskiDesc:
    '解码所有帧并使用 <a href="https://gif.ski/" target="_blank">gifski</a> 重新编码，它利用 pngquant 的跨帧调色板与时间抖动来获得最高质量的输出。速度较慢，但在较低质量设置下也能得到不错的效果。',
  qualityLabel: '质量：',
  qualityMin: '1（体积最小）',
  qualityMax: '100（画质最佳）',
  gifskiRecommended: '💡 推荐：<strong>70-90</strong>。较大的 GIF 编码可能需要一些时间。',
  processing: '处理中...',
  reencodeGif: '重编码 GIF',
  optimizeGif: '优化 GIF',
  uploadNewFile: '上传新文件',
  original: '原图',
  optimized: '优化后',
  altOriginal: '原图 GIF',
  altOptimized: '优化后 GIF',
  download: '⬇️ 下载优化后的 GIF',
  footer: 'GMJJ GIF Optimizer — 基于 gifsicle 的开源 GIF 压缩工具',
  switchLanguage: 'English',
  errNotGif: '请上传 GIF 文件',
  errNoOutput: '优化没有产生输出，GIF 可能已损坏。',
  errOptimizeFailed: '优化失败',
  errGifskiFailed: 'gifski 重编码失败',
  errGifskiWorkerFailed: 'gifski 后台任务异常',
  errSaveFailed: '保存文件失败',
  dialogGifFilter: 'GIF 图片',
  errNoFrames: '无法读取 GIF 的动画帧。',
  errNeedFrames: 'gifski 需要至少包含 2 帧的动图 GIF。',
  errEncodeFailed: 'gifski 编码失败',
}

export const messages: Record<Locale, Record<MessageKey, string>> = { en, zh }

export function translate(locale: Locale, key: MessageKey): string {
  return messages[locale]?.[key] ?? messages.en[key] ?? key
}
