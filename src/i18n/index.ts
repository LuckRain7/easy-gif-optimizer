import { ref } from 'vue'
import { translate, type Locale, type MessageKey } from './messages'

const STORAGE_KEY = 'ez-gif-locale'

function detectInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'zh') return saved
  } catch {
    // localStorage unavailable
  }
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('zh')) {
    return 'zh'
  }
  return 'en'
}

export const locale = ref<Locale>(detectInitialLocale())

export function setLocale(next: Locale) {
  locale.value = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // ignore persistence failure
  }
}

export function toggleLocale() {
  setLocale(locale.value === 'en' ? 'zh' : 'en')
}

export function t(key: MessageKey): string {
  return translate(locale.value, key)
}
