import { Download, Upload } from 'lucide-react'
import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react'
import { Sheet } from '../components/Sheet'
import { Bdi, Button, Chip, TopBar } from '../components/ui'
import { backupName, compareWithCurrent, createBackup, importBackup, readBackup, useBackupInfo, type ParsedBackup, type Summary } from '../lib/backup'
import { setMeta } from '../lib/db'
import { forgetThumbs } from '../lib/photos'
import { useTheme, type Theme } from '../lib/theme'
import { formatDate, localDate, plural } from '../lib/util'

type Preview = { backup: ParsedBackup } & Awaited<ReturnType<typeof compareWithCurrent>>

export function SettingsPage() {
  const info = useBackupInfo()
  const [theme, setTheme] = useTheme()
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null)
  const [preview, setPreview] = useState<Preview | null>(null)

  const run = async (what: string, job: () => Promise<string | null>) => {
    setBusy(what)
    setMessage(null)
    try {
      const text = await job()
      if (text) setMessage({ text })
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : String(e), bad: true })
    }
    setBusy(null)
  }

  const doExport = () => run('Creating the backup', async () => {
    const url = URL.createObjectURL(await createBackup())
    const a = document.createElement('a')
    a.href = url
    a.download = backupName()
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    await setMeta('lastExportAt', Date.now())
    return `${a.download} was sent to your Downloads folder. Copy it somewhere else too, like your cloud storage or computer.`
  })

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) void run('Checking the file', async () => {
      const backup = await readBackup(file)
      setPreview({ backup, ...(await compareWithCurrent(backup)) })
      return null
    })
  }

  const doImport = () => run('Importing', async () => {
    const { backup } = preview!
    setPreview(null)
    await importBackup(backup)
    forgetThumbs()
    return `Import finished. ${plural(backup.summary.dishes, 'dish', 'dishes')} and ${plural(backup.summary.photos, 'photo')} are back.`
  })

  return (
    <>
      <TopBar title="Settings and backup" backTo="/" />
      <main className="space-y-7 px-4 pt-1 pb-6">
        <Block title="Backup">
          <p className="text-muted">Everything only exists on this phone. A backup is one file with all dishes, photos and your cook log.</p>
          <p>Last backup: <strong>{info?.lastExportAt ? formatDate(localDate(new Date(info.lastExportAt))) : 'never'}</strong></p>
          <Button className="w-full" disabled={!!busy} onClick={doExport}><Download size={21} />Export everything</Button>
          <label className={`btn press w-full cursor-pointer bg-surface-2 focus-within:outline-3 focus-within:outline-accent ${busy ? 'pointer-events-none opacity-40' : ''}`}>
            <Upload size={21} />Import a backup<input type="file" accept=".zip,application/zip" className="sr-only" data-testid="import" disabled={!!busy} onChange={pick} />
          </label>
          {busy && <p role="status" className="text-muted">{busy}</p>}
          {message && <p role={message.bad ? 'alert' : 'status'} className={`rounded-2xl p-4 font-semibold ${message.bad ? 'bg-danger-soft text-danger' : 'bg-accent-soft'}`}>{message.text}{message.bad && ' Nothing was changed.'}</p>}
        </Block>

        <Block title="Look">
          <div className="grid grid-cols-3 gap-2">
            {(['system', 'light', 'dark'] as Theme[]).map((t) => <Chip key={t} on={theme === t} className="justify-center" onClick={() => setTheme(t)}>{{ system: 'Auto', light: 'Light', dark: 'Dark' }[t]}</Chip>)}
          </div>
        </Block>

        <AppStatus />
      </main>

      <Sheet open={!!preview} onClose={() => setPreview(null)} title="Replace everything?" footer={
        <>
          <Button kind="plain" className="flex-1" onClick={() => setPreview(null)}>Cancel</Button>
          <Button kind="danger" className="flex-1" onClick={doImport}>Replace</Button>
        </>
      }>
        {preview && (
          <div className="space-y-4">
            <p>This backup is from <strong>{formatDate(localDate(new Date(preview.backup.exportedAt)))}</strong>. It replaces all data in the app.</p>
            <table className="w-full text-left">
              <thead className="text-muted"><tr><th className="font-normal" /><th className="py-1 font-normal">Now</th><th className="font-normal">After import</th></tr></thead>
              <tbody>
                {([['Dishes', 'dishes'], ['With a recipe', 'recipes'], ['Photos', 'photos'], ['Cook log entries', 'cooks'], ['Unsaved drafts', 'drafts']] as [string, keyof Summary][]).map(([name, k]) => (
                  <tr key={k} className="border-t border-line"><td className="py-2">{name}</td><td className="tabular-nums">{preview.now[k]}</td>
                    <td className={`font-bold tabular-nums ${preview.backup.summary[k] < preview.now[k] ? 'text-danger' : ''}`}>{preview.backup.summary[k]}</td></tr>
                ))}
              </tbody>
            </table>
            <Names title="Dishes that will be deleted" names={preview.lost} />
            <Names title="Dishes changed after this backup, those changes will be lost" names={preview.newer} />
            <p className="text-muted">Running timers will stop. If you are not sure, export your current data first.</p>
          </div>
        )}
      </Sheet>
    </>
  )
}

function Names({ title, names }: { title: string; names: string[] }) {
  if (!names.length) return null
  return (
    <div className="rounded-2xl bg-danger-soft p-4">
      <p className="font-semibold text-danger">{title}: {names.length}</p>
      <ul>{names.slice(0, 8).map((n, i) => <li key={i}><Bdi>{n}</Bdi></li>)}</ul>
      {names.length > 8 && <p>and {names.length - 8} more</p>}
    </div>
  )
}

const Block = ({ title, children }: { title: string; children: ReactNode }) => <section className="space-y-3"><h2 className="text-xl font-bold">{title}</h2>{children}</section>

function AppStatus() {
  const [s, setS] = useState<{ offline: boolean; persisted: boolean } | null>(null)
  useEffect(() => {
    void (async () => setS({
      offline: !!(await navigator.serviceWorker?.getRegistration())?.active,
      persisted: !!(await navigator.storage?.persisted?.()),
    }))()
  }, [])
  const rows: [string, string][] = [
    ['Installed', matchMedia('(display-mode: standalone)').matches ? 'Yes' : 'No, use "Add to home screen" in Chrome'],
    ['Works offline', s?.offline ? 'Yes' : 'Not yet'],
    ['Protected storage', s?.persisted ? 'Yes' : 'Not yet, Chrome allows it once the app is installed'],
    ['Version', __APP_BUILD__],
  ]
  return (
    <Block title="App">
      <dl className="divide-y divide-line rounded-2xl bg-surface px-4 shadow-card">
        {rows.map(([k, v]) => <div key={k} className="flex min-h-12 items-center justify-between gap-6 py-2"><dt className="shrink-0">{k}</dt><dd className="text-right text-muted">{v}</dd></div>)}
      </dl>
    </Block>
  )
}
