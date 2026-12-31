/*
 * Lets the installed app start without internet.
 *
 * With a connection every file comes from the server, so that all files belong to the same version
 * and nobody has to wait for an update. A copy goes into the cache. Without a connection, or if
 * the server takes too long for the page itself, the whole page is loaded from these copies.
 */

const CACHE_NAME = 'my-tracker-files-1';
const FONT_ORIGINS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
const FONT_FILES = 'https://fonts.gstatic.com';
const LONGEST_WAIT = 5000; // ms for the page itself

const HOME = new URL('./', self.location).href;

/** Pages that were loaded from the cache also get their other files from there. */
const offlineClients = new Set();

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(store([HOME]));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(deleteOldCaches().then(() => self.clients.claim()));
});

/** The page names the files that it had loaded before this service worker was running. */
self.addEventListener('message', (event) => {
  if (event.data?.type === 'store') event.waitUntil(store(event.data.urls.filter(isOurs)));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate') {
    if (isHome(request.url)) event.respondWith(answerPage(event));
  } else if (isOurs(request.url)) {
    event.respondWith(answerFile(event));
  }
});

/* ---------- Answers ---------- */

async function answerPage(event) {
  try {
    const response = await withTimeLimit(fetch(freshRequest(HOME)));
    if (!response.ok) throw new Error(`The server answered with ${response.status}.`);
    event.waitUntil(putIntoCache(HOME, response.clone()));
    return response;
  } catch (error) {
    const copy = await copyOf(HOME);
    if (!copy) throw error;
    offlineClients.add(event.resultingClientId);
    return copy;
  }
}

async function answerFile(event) {
  const { url } = event.request;
  // Font files never change, their address does
  const prefersCopy = offlineClients.has(event.clientId) || url.startsWith(FONT_FILES);
  if (prefersCopy) {
    const copy = await copyOf(url);
    if (copy) return copy;
  }
  try {
    const response = await fetch(freshRequest(url));
    if (response.ok) event.waitUntil(putIntoCache(url, response.clone()));
    else if (response.status >= 500) return (await copyOf(url)) ?? response;
    return response;
  } catch (error) {
    const copy = await copyOf(url);
    if (copy) return copy;
    throw error;
  }
}

/** Asks the server whether the file has changed instead of trusting the cache of the browser. */
function freshRequest(url) {
  return isFont(url) ? new Request(url, { mode: 'cors' }) : new Request(url, { cache: 'no-cache' });
}

function withTimeLimit(promise) {
  const limit = new Promise((resolve, reject) => {
    setTimeout(() => reject(new Error('The server takes too long.')), LONGEST_WAIT);
  });
  return Promise.race([promise, limit]);
}

/* ---------- Addresses ---------- */

const isFont = (url) => FONT_ORIGINS.includes(new URL(url).origin);

const isOurs = (url) => url.startsWith(HOME) || isFont(url);

const isHome = (url) => [HOME, `${HOME}index.html`].includes(url.split(/[?#]/)[0]);

/* ---------- Cache ---------- */

async function copyOf(url) {
  const cache = await caches.open(CACHE_NAME);
  return cache.match(url, { ignoreVary: true });
}

async function putIntoCache(url, response) {
  const cache = await caches.open(CACHE_NAME);
  await cache.put(url, response);
}

/** Files that cannot be loaded are left out, they follow with their next use. */
function store(urls) {
  return Promise.allSettled(
    urls.map(async (url) => {
      const response = await fetch(freshRequest(url));
      if (response.ok) await putIntoCache(url, response);
    }),
  );
}

async function deleteOldCaches() {
  const names = await caches.keys();
  const oldNames = names.filter(
    (name) => name.startsWith('my-tracker-files-') && name !== CACHE_NAME,
  );
  await Promise.all(oldNames.map((name) => caches.delete(name)));
}
