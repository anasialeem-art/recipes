import { useEffect, useState } from 'react'

export type Theme = 'system' | 'light' | 'dark'
const KEY = 'recipes-theme'
const query = matchMedia('(prefers-color-scheme: dark)')

export function storedTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY)
    return t === 'light' || t === 'dark' ? t : 'system'
  } catch {
    return 'system'
  }
}

export function applyTheme(theme: Theme = storedTheme()) {
  const dark = theme === 'dark' || (theme === 'system' && query.matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f1411' : '#f3f5f1')
}
query.addEventListener('change', () => applyTheme())

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState(storedTheme)
  useEffect(() => {
    try { localStorage.setItem(KEY, theme) } catch { /* storage blocked: applies until restart */ }
    applyTheme(theme)
  }, [theme])
  return [theme, setTheme]
}
