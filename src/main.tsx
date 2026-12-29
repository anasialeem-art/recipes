import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css'
import '@fontsource/ibm-plex-sans-arabic/latin-400.css'
import '@fontsource/ibm-plex-sans-arabic/latin-600.css'
import '@fontsource/ibm-plex-sans-arabic/latin-700.css'
import '@fontsource/ibm-plex-sans-arabic/latin-ext-400.css'
import '@fontsource/ibm-plex-sans-arabic/latin-ext-600.css'
import '@fontsource/ibm-plex-sans-arabic/latin-ext-700.css'
import './index.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { initDb, requestPersistence } from './lib/db'
import { removeUnusedPhotos } from './lib/photos'

const root = createRoot(document.getElementById('root')!)
initDb().then(
  () => {
    root.render(<App />)
    removeUnusedPhotos().catch(console.error)
    requestPersistence().catch(() => {})
  },
  (e) =>
    root.render(
      <main className="p-6">
        <h1 className="text-xl font-bold">The app could not open its data</h1>
        <p className="mt-2 text-muted">{String(e?.message ?? e)}</p>
        <p className="mt-2 text-muted">Nothing was deleted. Close the app fully and open it again.</p>
      </main>,
    ),
)
