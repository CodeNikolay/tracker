/*
 * App state and saved data.
 *
 * Everything is stored as documents in one object:
 *   cfg            settings: habits, foods (own foods), hide (hidden charts), p (profile),
 *                  g (own goals), water (ml), cats (study categories), scene, timerPlan
 *   d-2026-05-31   one day: foods [{ id, n, g, m, v }], water, h (habits), sets, sport, kg,
 *                  learn [{ id, c (category), min, b (minutes of break in it),
 *                  at [{ from, to }] (times in ms, if known) }]
 *   timer          the running study session, see js/timer/session.js
 *
 * The short field names are part of the saved format. Renaming them would lose existing entries.
 */

const STORAGE_KEY = 'my-tracker-v1';

/* Entries saved by the earlier German version, whose goal names are converted on load */
const OLD_STORAGE_KEY = 'mein-tracker-v1';
const OLD_GOAL_NAMES = { auf: 'gain', halt: 'keep', ab: 'cut' };

const state = {
  view: 'dashboard',
  date: today(),
  month: today().slice(0, 7),
  range: 30,
  isDemo: true,
  notice: '',
  fields: {}, // text typed into inputs, by id, so that it survives a new render
  tables: {}, // charts currently shown as a table
  isChartMenuOpen: false,
  plan: 'Push',
  strengthExercise: null,
  studyCategory: null,
};

let ownData = {};
let sampleData = {};
let isStorageReady = false;
let remoteStorage = null; // set with an account (js/account/) and as an artifact on claude.ai

/* ---------- Reading ---------- */

const documents = () => (state.isDemo ? sampleData : ownData);

const settings = () => documents().cfg || { habits: defaultHabits(), hide: [], foods: [], p: {} };

const dayKey = (date) => `d-${date}`;

const dayEntry = (date) => documents()[dayKey(date)] || { d: date };

/** All dates with a saved entry, oldest first. */
function savedDates() {
  return Object.keys(documents())
    .filter((key) => key.startsWith('d-'))
    .map((key) => key.slice(2))
    .sort();
}

/* ---------- Writing ---------- */

function saveDocument(id) {
  if (state.isDemo) return;
  if (remoteStorage) {
    remoteStorage.save(id);
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ownData));
  } catch (error) {
    showToast(t('Saving is not possible in this browser.'));
  }
}

/** Applies `change` to a copy of the document, saves it and draws the page again. */
function updateDocument(id, fallback, change) {
  const copy = clone(documents()[id] || fallback);
  change(copy);
  documents()[id] = copy;
  saveDocument(id);
  render();
}

function updateDay(date, change) {
  updateDocument(dayKey(date), { d: date }, change);
}

function updateSettings(change) {
  updateDocument('cfg', settings(), change);
}

function updateDayWithUndo(date, change, message) {
  const data = documents();
  const key = dayKey(date);
  const previous = data[key];
  updateDay(date, change);
  showToast(message, () => {
    if (previous) data[key] = previous;
    else data[key] = { d: date };
    saveDocument(key);
    render();
  });
}

/* ---------- Loading ---------- */

function readLocalData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(OLD_STORAGE_KEY);
    const data = JSON.parse(saved) || {};
    const profile = data.cfg?.p;
    if (profile && OLD_GOAL_NAMES[profile.z]) profile.z = OLD_GOAL_NAMES[profile.z];
    return data;
  } catch (error) {
    return {};
  }
}

function useLocalStorage(notice = '') {
  ownData = readLocalData();
  isStorageReady = true;
  state.isDemo = !ownData.cfg;
  state.notice = notice;
  addBreaksToOldEntries();
  render();
}

async function loadData() {
  sampleData = createSampleData();
  if (window.claude?.use) {
    await connectArtifactStorage();
    return;
  }
  if (!openLastAccount()) useLocalStorage();
  startAccount();
}

/* ---------- Storage of a claude.ai artifact ---------- */

async function connectArtifactStorage() {
  const ONLY_THIS_BROWSER = 'Entries are saved in this browser only.';
  const slowTimer = setTimeout(() => {
    if (isStorageReady) return;
    state.notice = 'Your saved data cannot be reached yet.';
    render();
  }, 10000);

  let collection = null;
  try {
    const [database, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const userId = user && (await user.id());
    if (database && userId) collection = database.collection(`data/users/${userId}`);
  } catch (error) {
    collection = null;
  }
  if (!collection) {
    clearTimeout(slowTimer);
    useLocalStorage(ONLY_THIS_BROWSER);
    return;
  }

  remoteStorage = createRemoteStorage(collection);
  collection.onSnapshot(
    (snapshot) => {
      if (snapshot.metadata.fromCache && !isStorageReady) return;
      clearTimeout(slowTimer);
      receiveSnapshot(snapshot);
    },
    () => {
      clearTimeout(slowTimer);
      if (isStorageReady) {
        state.notice = 'Connection to storage lost. Please reload the page.';
        render();
      } else {
        remoteStorage = null;
        useLocalStorage(ONLY_THIS_BROWSER);
      }
    },
  );
}

/** Saves one version of a document at a time and repeats if it changed in the meantime. */
function createRemoteStorage(collection) {
  const savingIds = new Set();
  const changedIds = new Set();
  const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

  async function save(id) {
    changedIds.add(id);
    if (savingIds.has(id)) return;
    savingIds.add(id);
    let retries = 0;
    while (changedIds.has(id)) {
      changedIds.delete(id);
      try {
        await collection.doc(id).set(clone(ownData[id]));
        retries = 0;
      } catch (error) {
        if (error?.code === 'unavailable' && retries < 2) {
          retries += 1;
          changedIds.add(id);
          await wait(900 + Math.random() * 900);
        } else {
          showToast(t('Not saved. Please check your connection and enter it again.'));
        }
      }
    }
    savingIds.delete(id);
  }

  return { save, isSaving: (id) => savingIds.has(id) };
}

function receiveSnapshot(snapshot) {
  const received = {};
  snapshot.docs.forEach((entry) => {
    received[entry.id] = entry.data();
  });
  for (const id in ownData) {
    if (remoteStorage.isSaving(id)) received[id] = ownData[id];
  }
  ownData = received;

  if (isStorageReady) {
    addBreaksToOldEntries();
    if (!snapshot.metadata.hasPendingWrites && !state.isDemo) renderWhenIdle();
    return;
  }

  isStorageReady = true;
  state.notice = '';
  if (!ownData.cfg) importLocalData();
  state.isDemo = !ownData.cfg;
  addBreaksToOldEntries();
  render();
}

function importLocalData() {
  const localData = readLocalData();
  if (!localData.cfg) return;
  ownData = localData;
  Object.keys(localData).forEach((id) => remoteStorage.save(id));
}
