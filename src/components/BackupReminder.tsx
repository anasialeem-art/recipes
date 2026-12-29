import { backupOverdue, snoozeReminder, useBackupInfo } from '../lib/backup'
import { navigate } from '../lib/router'
import { TextButton } from './ui'

export function BackupReminder() {
  const info = useBackupInfo()
  const days = info ? backupOverdue(info) : null
  if (days === null) return null
  return (
    <div role="status" className="rounded-2xl bg-surface px-4 pt-3.5 pb-1">
      <p className="font-semibold">{info!.lastExportAt ? `Your last backup is ${days} days old.` : 'You have not made a backup yet.'}</p>
      <p className="pt-0.5 text-sub text-muted">Your recipes only exist on this phone.</p>
      <div className="-mx-3 flex">
        <TextButton className="font-semibold" onClick={() => navigate('/settings')}>Back up</TextButton>
        <TextButton onClick={snoozeReminder}>Later</TextButton>
      </div>
    </div>
  )
}
