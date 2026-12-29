import { Archive } from 'lucide-react'
import { backupOverdue, snoozeReminder, useBackupInfo } from '../lib/backup'
import { navigate } from '../lib/router'
import { Button } from './ui'

export function BackupReminder() {
  const info = useBackupInfo()
  const days = info ? backupOverdue(info) : null
  if (days === null) return null
  return (
    <div role="status" className="rounded-2xl bg-gold-soft p-4">
      <p className="flex gap-3"><Archive className="shrink-0 text-gold" />
        <span>{info!.lastExportAt ? `Your last backup is ${days} days old.` : 'You have not made a backup yet.'} Your recipes only exist on this phone.</span></p>
      <div className="flex gap-3 pt-3">
        <Button kind="plain" className="flex-1" onClick={snoozeReminder}>Later</Button>
        <Button className="flex-1" onClick={() => navigate('/settings')}>Back up</Button>
      </div>
    </div>
  )
}
