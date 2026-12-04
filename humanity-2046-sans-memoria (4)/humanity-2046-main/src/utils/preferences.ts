/**
 * Préférences visiteur (thème, taille du texte, mouvement réduit).
 *
 * Auparavant, la taille du texte et le mouvement réduit n'étaient appliqués
 * qu'en ouvrant la page Accessibilité : après un rechargement, ils étaient
 * perdus visuellement. On les applique désormais dès le démarrage (main.tsx).
 * Les clés localStorage sont inchangées pour conserver les réglages existants.
 */
export type Theme = 'dark' | 'light'

const KEYS = {
  theme: 'h2046.theme',
  fontScale: 'h2046.fontScale',
  reduceMotion: 'h2046.reduceMotion',
} as const

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* stockage indisponible (navigation privée) : on ignore */
  }
}

export const getTheme = (): Theme => (read(KEYS.theme) === 'light' ? 'light' : 'dark')
export const getFontScale = (): number => Number(read(KEYS.fontScale) || 1) || 1
export const getReduceMotion = (): boolean => read(KEYS.reduceMotion) === '1'

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#120a0b' : '#f3ebde')
  write(KEYS.theme, theme)
}

export function applyFontScale(scale: number) {
  document.documentElement.style.fontSize = `${scale * 100}%`
  write(KEYS.fontScale, String(scale))
}

export function applyReduceMotion(on: boolean) {
  document.documentElement.dataset.reducedMotion = on ? '1' : '0'
  write(KEYS.reduceMotion, on ? '1' : '0')
}

/** Appelé une fois au démarrage, avant le premier rendu (évite le flash). */
export function bootPreferences() {
  applyTheme(getTheme())
  applyFontScale(getFontScale())
  applyReduceMotion(getReduceMotion())
}
