/*
 * The app as an installed program: works without internet, can be installed from the settings and
 * can save all pictures of the timer on the device. See service-worker.js for the saved files.
 *
 * None of this exists when index.html is opened from the disk or as an artifact on claude.ai.
 */

const PICTURES_SAVED_KEY = 'my-tracker-pictures-saved';
const DOWNLOADS_AT_ONCE = 6;

const canBeInstalled =
  'serviceWorker' in navigator && location.protocol.startsWith('http') && !window.claude;

const isInstalledApp = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const isAppleMobile = () =>
  /iPhone|iPad/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const installation = {
  prompt: null, // the browser's offer to install the app
  isDone: false, // installed a moment ago, this page still runs in the browser
  savedShare: null, // progress while the pictures are saved, from 0 to 1
};

/* ---------- Working without internet ---------- */

async function startServiceWorker() {
  if (!canBeInstalled) return;
  const isFirstVisit = !navigator.serviceWorker.controller;
  if (isFirstVisit) {
    navigator.serviceWorker.addEventListener('controllerchange', storeLoadedFiles, { once: true });
  }
  try {
    await navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' });
  } catch (error) {
    // The app then only works with internet
  }
  // Without this the browser may delete the entries when the device runs out of space
  if (isInstalledApp()) navigator.storage?.persist?.();
}

/** What the first visit had loaded before the service worker was running. */
function storeLoadedFiles() {
  const urls = performance.getEntriesByType('resource').map((entry) => entry.name);
  const previews = SCENES.map((scene) => new URL(previewPath(scene), document.baseURI).href);
  navigator.serviceWorker.controller.postMessage({
    type: 'store',
    urls: [...new Set([...urls, ...previews])],
  });
}

/* ---------- Installing ---------- */

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault(); // the offer is in the settings instead
  installation.prompt = event;
  renderInstallation();
});

window.addEventListener('appinstalled', () => {
  installation.prompt = null;
  installation.isDone = true;
  renderInstallation();
});

async function installApp() {
  const { prompt } = installation;
  if (!prompt) return;
  installation.prompt = null; // an offer can only be used once
  await prompt.prompt();
  renderInstallation();
}

function renderInstallation() {
  if (isStorageReady && state.view === 'settings') render();
}

/* ---------- Pictures for the time without internet ---------- */

const picturesAreSaved = () => localStorage.getItem(PICTURES_SAVED_KEY) === 'yes';

/** All files of a picture. What moves in a 2D picture is only known after loading its script. */
async function pictureFiles(scene) {
  const files = [picturePath(scene), previewPath(scene)];
  if (scene.model) return [...files, `models/${scene.model}.js`];
  const { fronts = [], sheet } = await loadPictureScript(scene.id);
  const names = ['back', ...(sheet ? ['parts'] : []), ...fronts.map((_, i) => `front${i + 1}`)];
  return [...files, ...names.map((name) => lifePath(scene.id, name))];
}

/** Loads everything once, the service worker keeps it. */
async function savePictures() {
  if (installation.savedShare !== null) return;
  installation.savedShare = 0;
  renderInstallation();
  try {
    const waiting = [...SCENES];
    const saveNext = async () => {
      const scene = waiting.shift();
      if (!scene) return;
      for (const file of await pictureFiles(scene)) {
        const response = await fetch(file);
        if (!response.ok) throw new Error(`${file} could not be loaded.`);
        await response.blob();
      }
      installation.savedShare += 1 / SCENES.length;
      updateSavedShare();
      await saveNext();
    };
    await Promise.all(Array.from({ length: DOWNLOADS_AT_ONCE }, saveNext));
    localStorage.setItem(PICTURES_SAVED_KEY, 'yes');
    showToast(t('All pictures are saved on this device.'));
  } catch (error) {
    showToast(t('The pictures could not be saved. Is there a connection to the internet?'));
  }
  installation.savedShare = null;
  renderInstallation();
}

const savedShareText = () =>
  t('Saving … {percent} %', { percent: Math.round(installation.savedShare * 100) });

function updateSavedShare() {
  const button = find('#save-pictures');
  if (button) button.textContent = savedShareText();
}

/* ---------- Card in the settings ---------- */

function installationState() {
  if (isInstalledApp()) return `<p>${t('You are using the installed app.')}</p>`;
  if (installation.isDone) {
    return `<p>${t('Installed. Open the app from your home screen or your programs.')}</p>`;
  }
  if (installation.prompt) {
    return `
      <div>
        <button class="primary" data-action="installApp">${t('Install app')}</button>
      </div>`;
  }
  const hint = isAppleMobile()
    ? 'On the iPhone and iPad: open this page in Safari, tap Share and then “Add to Home Screen”.'
    : 'In Chrome and Edge: use the install icon in the address bar. In Safari on the Mac: File, then “Add to Dock”.';
  return `<p>${t(hint)}</p>`;
}

function savePicturesButton() {
  const isSaving = installation.savedShare !== null;
  const label = picturesAreSaved() ? t('Save pictures again') : t('Save all pictures');
  return `
    <button class="secondary" id="save-pictures" data-action="savePictures"
      ${isSaving ? 'disabled' : ''}>
      ${isSaving ? savedShareText() : label}
    </button>`;
}

const entriesNote = () =>
  isSignedIn()
    ? t('Sign in with the same account on every device to see the same entries.')
    : t('Your entries stay on this device. With an account they are the same on every device.');

function installationCard() {
  if (!canBeInstalled) return '';
  return `
    <section class="card stack">
      <h2>${t('App')}</h2>
      ${installationState()}
      <small>${entriesNote()}</small>
      <div class="setting">
        <h3>${t('Without internet')}</h3>
        <p>${t('The app also starts without internet. Pictures of the timer are available once you have seen them, or all of them after a download of about 30 MB.')}</p>
        <div>${savePicturesButton()}</div>
      </div>
    </section>`;
}
