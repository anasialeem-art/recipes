import { useEffect, useLayoutEffect, useState } from 'react'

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
  colorStatusBar()
}

/** The status bar of the phone takes the color at the top of the page. */
function colorStatusBar() {
  const wash = getComputedStyle(document.documentElement).getPropertyValue('--wash').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', wash)
}

/** Gives the page, and the sheets on top of it, the color of a group. */
export function useGroupColor(group: string | undefined) {
  useLayoutEffect(() => {
    if (group) document.documentElement.dataset.group = group
    else delete document.documentElement.dataset.group
    colorStatusBar()
  }, [group])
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
