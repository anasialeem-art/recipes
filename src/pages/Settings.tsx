import { useEffect, useState, type ChangeEvent } from 'react'
import { Sheet } from '../components/Sheet'
import { ActionRow, Bdi, Button, Group, Segmented, TopBar } from '../components/ui'
import { backupName, compareWithCurrent, createBackup, importBackup, readBackup, useBackupInfo, type ParsedBackup, type Summary } from '../lib/backup'
import { setMeta } from '../lib/db'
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
    return `Import finished. ${plural(backup.summary.dishes, 'dish', 'dishes')} and ${plural(backup.summary.photos, 'photo')} are back.`
  })

  return (
    <>
      <TopBar title="Settings" backTo="/" large />
      <main className="space-y-7 px-4 pt-1 pb-8">
        <Group title="Backup" note="Everything only exists on this phone. A backup is one file with all dishes, photos and your cook log.">
          <p className="row"><span className="flex-1">Last backup</span><span className="text-muted">{info?.lastExportAt ? formatDate(localDate(new Date(info.lastExportAt))) : 'never'}</span></p>
          <ActionRow disabled={!!busy} onClick={doExport}>Export everything</ActionRow>
          <label className={`row tap relative cursor-pointer text-accent focus-within:outline-3 focus-within:-outline-offset-3 focus-within:outline-accent ${busy ? 'pointer-events-none opacity-40' : ''}`}>
            Import a backup<input type="file" accept=".zip,application/zip" className="sr-only" data-testid="import" disabled={!!busy} onChange={pick} />
          </label>
          {busy && <p role="status" className="row text-muted">{busy}</p>}
          {message && <p role={message.bad ? 'alert' : 'status'} className={`px-4 py-3 text-sub ${message.bad ? 'text-danger' : ''}`}>{message.text}{message.bad && ' Nothing was changed.'}</p>}
        </Group>

        <section>
          <h2 className="px-4 pb-2 text-title font-semibold">Look</h2>
          <Segmented<Theme> label="Look" options={[{ value: 'system', text: 'Auto' }, { value: 'light', text: 'Light' }, { value: 'dark', text: 'Dark' }]} value={theme} onChange={setTheme} />
        </section>

        <AppStatus />
      </main>

      <Sheet open={!!preview} onClose={() => setPreview(null)} title="Replace everything?" footer={
        <>
          <Button kind="gray" className="flex-1" onClick={() => setPreview(null)}>Cancel</Button>
          <Button className="flex-1 bg-danger-fill! text-white!" onClick={doImport}>Replace</Button>
        </>
      }>
        {preview && (
          <div className="space-y-4">
            <p className="px-4">This backup is from <strong className="font-semibold">{formatDate(localDate(new Date(preview.backup.exportedAt)))}</strong>. It replaces all data in the app.</p>
            <div className="rounded-xl bg-surface px-4 py-1">
              <table className="w-full text-left">
                <thead className="text-note text-muted"><tr><th className="font-normal" /><th className="py-2 font-normal">Now</th><th className="font-normal">After import</th></tr></thead>
                <tbody>
                  {([['Dishes', 'dishes'], ['With a recipe', 'recipes'], ['Photos', 'photos'], ['Cook log entries', 'cooks'], ['Unsaved drafts', 'drafts']] as [string, keyof Summary][]).map(([name, k]) => (
                    <tr key={k} className="border-t border-line"><td className="py-2.5">{name}</td><td className="text-muted tabular-nums">{preview.now[k]}</td>
                      <td className={`font-semibold tabular-nums ${preview.backup.summary[k] < preview.now[k] ? 'text-danger' : ''}`}>{preview.backup.summary[k]}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Names title="Dishes that will be deleted" names={preview.lost} />
            <Names title="Dishes changed after this backup, those changes will be lost" names={preview.newer} />
            <p className="px-4 text-note text-muted">Running timers will stop. If you are not sure, export your current data first.</p>
          </div>
        )}
      </Sheet>
    </>
  )
}

function Names({ title, names }: { title: string; names: string[] }) {
  if (!names.length) return null
  return (
    <div className="rounded-xl bg-surface px-4 py-3">
      <p className="font-semibold text-danger">{title}: {names.length}</p>
      <ul>{names.slice(0, 8).map((n, i) => <li key={i}><Bdi>{n}</Bdi></li>)}</ul>
      {names.length > 8 && <p>and {names.length - 8} more</p>}
    </div>
  )
}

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
    <Group title="App">
      {rows.map(([k, v]) => <p key={k} className="row"><span className="shrink-0">{k}</span><span className="flex-1 text-right text-sub text-balance text-muted">{v}</span></p>)}
    </Group>
  )
}
