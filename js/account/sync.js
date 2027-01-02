/*
 * The entries of an account. They are always kept on the device too, so the app also works without
 * internet, and are brought in line with the server whenever there is a connection.
 *
 * On the device they are saved for each account as
 *   documents   the entries
 *   versions    id -> number of the version on the server
 *   pending     id -> what the server had before the changes that it does not know yet
 *   cursor      time of the newest change that was received from the server
 */

const ACCOUNT_KEY = 'my-tracker-account'; // id and address of the account used on this device
const SAVE_DELAY = 1200; // ms after a change
const SYNC_INTERVAL = 60 * 1000;
const OUTDATED_AFTER = 150 * 1000; // for example after the device has slept
const PAGE_SIZE = 500;
const CURSOR_OVERLAP = 60 * 1000; // changes that were made at the same time are never missed

const accountDataKey = (userId) => `${ACCOUNT_KEY}-${userId}`;

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return null;
  }
}

/** `onStatus` receives saved, saving, offline or problem. */
function createAccountStorage({ client, userId, onStatus }) {
  const saved = readJson(accountDataKey(userId));
  const versions = saved?.versions ?? {};
  const pending = saved?.pending ?? {};
  let cursor = saved?.cursor ?? null;
  let common = {}; // what the server and this device both have
  let isActive = true;
  let isSyncing = false;
  let isSyncWanted = false;
  let lastExchange = 0; // also counts attempts without a connection
  let saveTimeout;

  ownData = saved?.documents ?? {};
  for (const id in ownData) common[id] = id in pending ? (pending[id] ?? undefined) : ownData[id];

  const hasChanges = () => Object.keys(pending).length > 0;

  function writeToDevice() {
    try {
      const data = { documents: ownData, versions, pending, cursor };
      localStorage.setItem(accountDataKey(userId), JSON.stringify(data));
    } catch (error) {
      showToast(t('This device has no space left. Changes are only saved with internet.'));
    }
  }

  /** Called by saveDocument() after every change. */
  function save(id) {
    if (!isActive) return;
    if (!(id in pending)) pending[id] = common[id] ?? null;
    writeToDevice();
    onStatus('saving');
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(sync, SAVE_DELAY);
  }

  /** Takes a newer version from the server and keeps the own changes. Returns true if it was new. */
  function receive(id, content, version) {
    if (version <= (versions[id] ?? 0)) return false;
    ownData[id] = id in pending ? mergeDocuments(id, common[id], ownData[id], content) : content;
    common[id] = content;
    versions[id] = version;
    if (id in pending) pending[id] = content;
    if (isEqual(ownData[id], content)) delete pending[id];
    return true;
  }

  async function sendChanges() {
    let hasNews = false;
    for (const id of Object.keys(pending)) {
      while (isActive && id in pending) {
        const content = ownData[id];
        const { data, error } = await client.rpc('save_document', {
          p_id: id,
          p_content: content,
          p_version: versions[id] ?? 0,
        });
        if (error) throw error;
        if (!isActive) return hasNews;
        const [answer] = data;
        if (!answer) {
          versions[id] = 0; // it is no longer on the server
        } else if (answer.saved) {
          versions[id] = answer.version;
          common[id] = content;
          if (ownData[id] === content) delete pending[id];
          else pending[id] = content;
        } else {
          hasNews = receive(id, answer.content, answer.version) || hasNews;
        }
      }
    }
    return hasNews;
  }

  async function receiveChanges() {
    let hasNews = false;
    let newest = cursor;
    const since = cursor && new Date(Date.parse(cursor) - CURSOR_OVERLAP).toISOString();
    for (let first = 0; ; first += PAGE_SIZE) {
      let query = client.from('documents').select('id, content, version, updated_at');
      if (since) query = query.gte('updated_at', since);
      const { data, error } = await query
        .order('updated_at')
        .order('id')
        .range(first, first + PAGE_SIZE - 1);
      if (error) throw error;
      if (!isActive) return false;
      for (const { id, content, version, updated_at: time } of data) {
        hasNews = receive(id, content, version) || hasNews;
        if (!newest || Date.parse(time) > Date.parse(newest)) newest = time;
      }
      if (data.length < PAGE_SIZE) break;
    }
    cursor = newest;
    return hasNews;
  }

  /** Returns whether everything could be exchanged. */
  async function sync() {
    clearTimeout(saveTimeout);
    if (!isActive) return false;
    if (isSyncing) {
      isSyncWanted = true;
      return false;
    }
    isSyncing = true;
    const hadDiary = Boolean(ownData.cfg);
    let isComplete = false;
    let hasNews = false;
    try {
      if (hasChanges()) onStatus('saving');
      hasNews = await sendChanges();
      hasNews = (await receiveChanges()) || hasNews;
      isComplete = isActive;
      if (isActive) onStatus(hasChanges() ? 'saving' : 'saved');
    } catch (error) {
      // Answers of the database have a code, a missing connection has none
      if (isActive) onStatus(error?.code ? 'problem' : 'offline', error);
    }
    isSyncing = false;
    lastExchange = Date.now();
    if (!isActive) return false;
    writeToDevice();
    // Only with everything from the server it is known which rounds belong together
    if (isComplete && isStorageReady && addBreaksToOldEntries()) hasNews = true;
    if (hasNews && isStorageReady) {
      if (state.isDemo && !hadDiary && ownData.cfg) state.isDemo = false;
      renderWhenIdle();
    }
    if (isSyncWanted) {
      isSyncWanted = false;
      return sync();
    }
    return isComplete;
  }

  /** Whether changes from other devices may be missing. Asks the server for them in that case. */
  function mayBeOutdated() {
    const isOutdated = Date.now() - lastExchange > OUTDATED_AFTER;
    if (isOutdated && !isSyncing) sync();
    return isOutdated;
  }

  const syncWhenVisible = () => sync();
  const interval = setInterval(() => !document.hidden && sync(), SYNC_INTERVAL);
  document.addEventListener('visibilitychange', syncWhenVisible);
  window.addEventListener('online', syncWhenVisible);

  /** Ends the exchange. Entries that the server does not have yet stay on the device. */
  function close({ forget }) {
    isActive = false;
    clearTimeout(saveTimeout);
    clearInterval(interval);
    document.removeEventListener('visibilitychange', syncWhenVisible);
    window.removeEventListener('online', syncWhenVisible);
    if (forget || !hasChanges()) localStorage.removeItem(accountDataKey(userId));
  }

  return { userId, save, sync, close, hasChanges, mayBeOutdated, isKnown: Boolean(saved) };
}

/* ========== Combining two versions ========== */

/*
 * Combines two versions of a document that were changed independently, for example a meal logged
 * on the phone and a habit ticked on the laptop. Used for the account and for backups.
 */

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isListWithIds = (value) =>
  Array.isArray(value) && value.every((item) => isPlainObject(item) && item.id !== undefined);

/** Compares contents, the order of the fields does not matter. */
function isEqual(first, second) {
  if (first === second) return true;
  if (Array.isArray(first) && Array.isArray(second)) {
    return first.length === second.length && first.every((item, i) => isEqual(item, second[i]));
  }
  if (!isPlainObject(first) || !isPlainObject(second)) return false;
  const names = Object.keys(first);
  return (
    names.length === Object.keys(second).length &&
    names.every((name) => Object.hasOwn(second, name) && isEqual(first[name], second[name]))
  );
}

/**
 * `base` is the last version that both have in common, undefined if there is none. What only one
 * side has changed is taken over. If both changed the same value, `preferred` wins; something
 * deleted on one side and changed on the other stays.
 */
function mergeVersions(base, preferred, other) {
  if (isEqual(preferred, other) || isEqual(other, base)) return preferred;
  if (isEqual(preferred, base)) return other;
  if (preferred === undefined) return other;
  if (other === undefined) return preferred;

  if (isPlainObject(preferred) && isPlainObject(other)) {
    return mergeObjects(isPlainObject(base) ? base : {}, preferred, other);
  }
  if (isListWithIds(preferred) && isListWithIds(other)) {
    const byId = (list) => Object.fromEntries(list.map((item) => [`#${item.id}`, item]));
    const merged = mergeObjects(
      byId(isListWithIds(base) ? base : []),
      byId(preferred),
      byId(other),
    );
    return Object.values(merged);
  }
  return preferred;
}

function mergeObjects(base, preferred, other) {
  const merged = {};
  for (const name of new Set([...Object.keys(other), ...Object.keys(preferred)])) {
    const value = mergeVersions(base[name], preferred[name], other[name]);
    if (value !== undefined) merged[name] = value;
  }
  return merged;
}

/** A running study session is one unit, half of one and half of another would make no sense. */
function mergeDocuments(id, base, preferred, other) {
  if (id === 'timer') return isEqual(preferred, base) ? other : preferred;
  return mergeVersions(base, preferred, other);
}
