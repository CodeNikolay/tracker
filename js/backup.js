/* A file with all entries, to keep a copy or to move them to another address or account. */

const BACKUP_NAME = 'my-tracker';
const BACKUP_FORMAT = 1;

/** Adds entries from elsewhere. What is already in the diary stays as it is. */
function addDocuments(newDocuments) {
  const previous = { ...ownData };
  for (const [id, content] of Object.entries(newDocuments)) {
    if (!/^(cfg|d-\d{4}-\d{2}-\d{2})$/.test(id) || !isPlainObject(content)) continue;
    const merged = mergeDocuments(id, undefined, ownData[id], content);
    if (isEqual(merged, ownData[id])) continue;
    ownData[id] = merged;
  }
  state.isDemo = !ownData.cfg;
  const changedIds = Object.keys(ownData).filter((id) => ownData[id] !== previous[id]);
  changedIds.forEach(saveDocument);
  return changedIds.length;
}

function backupText() {
  const { timer, ...entries } = ownData;
  const backup = {
    app: BACKUP_NAME,
    format: BACKUP_FORMAT,
    savedAt: new Date().toISOString(),
    documents: entries,
  };
  return JSON.stringify(backup, null, 2);
}

function downloadBackup() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([backupText()], { type: 'application/json' }));
  link.download = `my-tracker-${today()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60 * 1000);
}

async function readBackup(file) {
  let backup = null;
  try {
    backup = JSON.parse(await file.text());
  } catch (error) {
    // Not a backup
  }
  const isBackup = backup?.app === BACKUP_NAME && isPlainObject(backup.documents?.cfg);
  if (!isBackup || backup.format > BACKUP_FORMAT) {
    showToast(t('This file is not a backup of the tracker.'));
    return;
  }
  const count = addDocuments(backup.documents);
  addBreaksToOldEntries();
  render();
  showToast(
    count
      ? t('The backup is restored.')
      : t('Everything from the backup is already in your diary.'),
  );
}

function backupCard() {
  return `
    <section class="card stack">
      <h2>${t('Backup')}</h2>
      <p>${t('A file with all your entries. Restoring adds what is missing, entries that you already have stay as they are.')}</p>
      <div class="row">
        <button class="secondary" data-action="downloadBackup" ${hasOwnDiary() ? '' : 'disabled'}>
          ${t('Save backup')}
        </button>
        <button class="secondary" data-action="chooseBackup" ${isStorageReady ? '' : 'disabled'}>
          ${t('Restore backup')}
        </button>
        <input type="file" id="backup-file" accept="application/json,.json" data-change="backupFile"
          hidden />
      </div>
    </section>`;
}
