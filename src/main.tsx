import './fonts.css'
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
        <h1 className="text-title font-semibold">The app could not open its data</h1>
        <p className="mt-2 text-muted">{String(e?.message ?? e)}</p>
        <p className="mt-2 text-muted">Nothing was deleted. Close the app fully and open it again.</p>
      </main>,
    ),
)
