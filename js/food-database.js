/*
 * Where foods come from: the own ones, the shared ones that an admin has approved, products from
 * Open Food Facts and estimates by AI. The built-in foods are in js/data/foods.js, the tables and
 * rules of the shared ones in supabase/schema.sql.
 */

const SHARED_FOODS_KEY = 'my-tracker-foods';
const FOODS_PER_REQUEST = 1000;
const RELOAD_FOODS_AFTER = 10 * 60 * 1000; // ms

const sharedFoods = {
  approved: readJson(SHARED_FOODS_KEY) ?? [], // the last known ones, also without internet
  waiting: [], // only filled for admins
  isAdmin: false,
  loadedFor: undefined, // id of the user, null for visitors
  loadedAt: 0,
};

/* ---------- All foods ---------- */

const foodKey = (name) => name.trim().toLowerCase();

/** The first food of every name. */
function withoutDuplicates(foods) {
  const names = new Set();
  return foods.filter(({ n }) => {
    const isNew = !names.has(foodKey(n));
    names.add(foodKey(n));
    return isNew;
  });
}

const allFoods = () =>
  withoutDuplicates([...(settings().foods || []), ...sharedFoods.approved, ...FOODS]);

/** What was eaten in the last days, most frequent first. Includes estimates and scanned products. */
function eatenFoods(dayCount) {
  const eaten = new Map();
  for (const date of trackedDays(dayCount)) {
    for (const { n, g, v } of dayEntry(date).foods || []) {
      const count = (eaten.get(foodKey(n))?.count ?? 0) + 1;
      eaten.set(foodKey(n), { count, food: { n, p: g, v } });
    }
  }
  return [...eaten.values()].sort((a, b) => b.count - a.count).map(({ food }) => food);
}

/** Matches for the search text, or the foods eaten most often in the last three weeks. */
function matchingFoods(searchText) {
  const known = allFoods();
  const query = searchText.toLowerCase().trim();
  if (query) {
    return withoutDuplicates([...known, ...eatenFoods(60)])
      .filter((food) => `${food.n}\n${t(food.n)}`.toLowerCase().includes(query))
      .slice(0, 10);
  }
  const knownByName = new Map(known.map((food) => [foodKey(food.n), food]));
  const usual = eatenFoods(21).map((food) => knownByName.get(foodKey(food.n)) ?? food);
  return withoutDuplicates([...usual, ...known]).slice(0, 7);
}

/* ---------- Similar foods ---------- */

/* Words that say nothing about which food it is */
const FILLER_WORDS = new Set(
  'and with in of the a from plain cooked raw fresh und mit im in aus natur gekocht gegart roh frisch'.split(
    ' ',
  ),
);
const SIMILAR_SHARE = 0.62;

const foodWords = (name) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .split(/[^\p{Letter}\p{Number}]+/u)
    .filter((word) => word.length > 1 && !FILLER_WORDS.has(word));

function letterPairs(words) {
  const text = words.join(' ');
  return Array.from({ length: Math.max(0, text.length - 1) }, (_, i) => text.slice(i, i + 2));
}

/** From 0 for nothing in common to 1 for the same name. */
function nameSimilarity(first, second) {
  const [wordsA, wordsB] = [foodWords(first), foodWords(second)];
  if (!wordsA.length || !wordsB.length) return foodKey(first) === foodKey(second) ? 1 : 0;
  const [fewer, more] = wordsA.length <= wordsB.length ? [wordsA, wordsB] : [wordsB, wordsA];
  if (fewer.every((word) => more.includes(word))) return 1;

  const [pairsA, pairsB] = [letterPairs(wordsA), letterPairs(wordsB)];
  const rest = [...pairsB];
  const common = pairsA.filter((pair) => {
    const index = rest.indexOf(pair);
    if (index >= 0) rest.splice(index, 1);
    return index >= 0;
  });
  return (2 * common.length) / (pairsA.length + pairsB.length || 1);
}

/** Foods of `foods` with nearly the same name or the same barcode, most similar first. */
function similarFoods({ n: name, b: barcode }, foods = allFoods()) {
  return foods
    .map((food) => {
      const isSameProduct = barcode && food.b === barcode;
      const similarity = Math.max(nameSimilarity(name, food.n), nameSimilarity(name, t(food.n)));
      return { food, similarity: isSameProduct ? 2 : similarity };
    })
    .filter(({ similarity }) => similarity >= SIMILAR_SHARE)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 4)
    .map(({ food }) => food);
}

/* ---------- Shared foods ---------- */

const readSharedFood = ({ id, name, serving, nutrients, barcode }) => ({
  id,
  n: name,
  p: Number(serving),
  v: nutrients,
  ...(barcode && { b: barcode }),
});

async function requestSharedFoods() {
  const rows = [];
  for (let first = 0; ; first += FOODS_PER_REQUEST) {
    const { data, error } = await account.client
      .from('foods')
      .select('id, name, serving, nutrients, barcode, status')
      .order('name')
      .order('id')
      .range(first, first + FOODS_PER_REQUEST - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < FOODS_PER_REQUEST) return rows;
  }
}

/** Without a connection the foods from the last time are used. */
async function loadSharedFoods({ force = false } = {}) {
  const userId = account.user?.id ?? null;
  const isRecent = Date.now() - sharedFoods.loadedAt < RELOAD_FOODS_AFTER;
  if (!account.client || (!force && isRecent && sharedFoods.loadedFor === userId)) return;
  Object.assign(sharedFoods, { loadedFor: userId, loadedAt: Date.now() });
  try {
    const rows = await requestSharedFoods();
    const { data: isAdmin } = await account.client.rpc('is_admin');
    const withStatus = (status) => rows.filter((row) => row.status === status).map(readSharedFood);
    sharedFoods.approved = withStatus('approved');
    sharedFoods.waiting = withStatus('pending');
    sharedFoods.isAdmin = isAdmin === true;
    localStorage.setItem(SHARED_FOODS_KEY, JSON.stringify(sharedFoods.approved));
  } catch (error) {
    sharedFoods.loadedAt = 0;
    return;
  }
  if (isStorageReady && state.view === 'account') renderWhenIdle();
}

/** Hands in own foods that the server does not know yet, marked with `w`. */
async function submitWaitingFoods() {
  if (!isSignedIn() || !account.client || state.isDemo) return;
  for (const food of [...(settings().foods || [])].filter(({ w }) => w)) {
    try {
      const { error } = await account.client.rpc('submit_food', {
        p_name: food.n,
        p_serving: food.p,
        p_nutrients: food.v,
        p_barcode: food.b ?? null,
      });
      if (error) return; // it is tried again with the next start
    } catch (error) {
      return;
    }
    if (!ownData.cfg) return;
    ownData.cfg = clone(ownData.cfg);
    delete ownData.cfg.foods.find(({ n }) => n === food.n)?.w;
    saveDocument('cfg');
  }
}

async function reviewFood(id, isApproved) {
  const done = await askServer(() =>
    account.client.rpc('review_food', { p_id: id, p_approve: isApproved }),
  );
  if (!done) return;
  await loadSharedFoods({ force: true });
  render();
}

/* ---------- Products by barcode ---------- */

const PRODUCT_ADDRESS = 'https://world.openfoodfacts.org/api/v2/product/';
const PRODUCT_FIELDS = 'product_name,product_name_de,brands,serving_quantity,nutriments';

/* Names at Open Food Facts in the order of NUTRIENTS. The values there are all in grams. */
const PRODUCT_NUTRIENTS = [
  'energy-kcal',
  'proteins',
  'carbohydrates',
  'fat',
  'fiber',
  'vitamin-a',
  'vitamin-c',
  'vitamin-d',
  'vitamin-e',
  'vitamin-k',
  'vitamin-b6',
  'vitamin-b9',
  'vitamin-b12',
  'calcium',
  'iron',
  'magnesium',
  'zinc',
  'potassium',
  'sodium',
  '', // EPA and DHA are not listed
];
const PER_GRAM = { g: 1, mg: 1e3, µg: 1e6, kcal: 1 };
const KILOJOULES_PER_CALORIE = 4.184;

/** The number under the bars contains its own check digit. */
function isBarcode(code) {
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return false;
  const digits = [...code].reverse().map(Number);
  return sum(digits.map((digit, index) => digit * (index % 2 ? 3 : 1))) % 10 === 0;
}

function readProduct(product, barcode) {
  const { nutriments = {}, brands = '', serving_quantity: serving } = product;
  const amount = (name) => Math.max(0, Number(nutriments[`${name}_100g`]) || 0);
  const values = NUTRIENTS.map(({ unit }, index) => {
    const value = amount(PRODUCT_NUTRIENTS[index]) * PER_GRAM[unit];
    return Math.round(value * 100) / 100;
  });
  values[CALORIES] ||= Math.round(amount('energy') / KILOJOULES_PER_CALORIE);

  const localName = currentLanguage() === 'de' && product.product_name_de;
  const name = (localName || product.product_name || '').trim();
  const brand = brands.split(',')[0].trim();
  const showsBrand = brand && !name.toLowerCase().includes(brand.toLowerCase());
  return {
    n: (showsBrand ? `${name} (${brand})` : name).slice(0, 60),
    p: clamp(Math.round(Number(serving)) || 100, 1, 5000),
    v: values,
    b: barcode,
  };
}

/** Returns the food, null if nobody knows the product. Throws without a connection. */
async function findProduct(barcode) {
  const known = allFoods().find((food) => food.b === barcode);
  if (known) return known;
  const response = await fetch(`${PRODUCT_ADDRESS}${barcode}?fields=${PRODUCT_FIELDS}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Open Food Facts answered with ${response.status}.`);
  const { product } = await response.json();
  return product ? readProduct(product, barcode) : null;
}

/* ---------- Estimates by AI ---------- */

const PHOTO_SIZE = 1280; // pixels of the longer side
const PHOTO_QUALITY = 0.82;

const ESTIMATE_PROBLEMS = {
  not_signed_in: 'Please sign in again to use this.',
  not_set_up: 'Estimates by AI are not set up yet.',
  own_limit: 'You have used all estimates for today. Tomorrow there are new ones.',
  shared_limit: 'All estimates for today are used up. Tomorrow there are new ones.',
};

/** A smaller copy of the photo as base64. Drawing it anew also removes the place it was taken. */
async function shrinkPhoto(file) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, PHOTO_SIZE / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', PHOTO_QUALITY).split(',')[1];
}

/** `meal` is { text } or { image }. Returns { foods } or { problem } with a text for the user. */
async function estimateMeal(meal) {
  const { data, error } = await account.client.functions.invoke('estimate-meal', {
    body: { ...meal, language: currentLanguage() },
  });
  if (!error) {
    const foods = data.foods.map(({ name, grams, nutrients }) => ({
      n: name,
      g: grams,
      v: nutrients,
    }));
    return { foods };
  }
  const { status } = error.context ?? {};
  // A browser does not tell a function that is missing from a lost connection
  if (!status)
    return {
      problem: 'The estimates cannot be reached. Is there a connection, and are they set up?',
    };
  const answer = await error.context.json().catch(() => ({}));
  const problem = ESTIMATE_PROBLEMS[answer.problem];
  return { problem: problem ?? 'The meal could not be estimated. Please try again.' };
}
