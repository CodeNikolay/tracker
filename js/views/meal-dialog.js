/*
 * The two dialogs of the nutrition page: one for a meal of the day and one for an own food. The
 * second is opened from the first and leads back to it.
 *
 * Nothing is saved before the user presses "Save". Until then the foods are only kept here.
 */

const mealDialog = {
  form: null, // meal or food while a dialog is open
  meal: 0,
  foods: [], // { id, n, g, v }, as in a day
  previousIds: [], // of the foods that the meal had when the dialog was opened
  method: 'search', // how foods are added: search, photo, barcode or text
  message: '',
  isBusy: false,
  task: null, // changes when the result of a running request is no longer wanted
  ownFood: null, // what the form for an own food was opened with: { barcode }
  similar: null, // foods like the own one, while the user is asked whether to add it anyway
  copiedMeal: null, // { meal, foods }, stays until another one is copied
  opener: '', // selector of the button that gets the focus back
};

const ADD_METHODS = [
  { id: 'search', name: 'Search', icon: 'food' },
  { id: 'photo', name: 'Photo', icon: 'camera' },
  { id: 'barcode', name: 'Barcode', icon: 'barcode' },
  { id: 'text', name: 'Describe', icon: 'text' },
];

const isDialogOpen = () => mealDialog.form !== null;

/* ---------- Opening and closing ---------- */

function openDialog(form, values) {
  const { activeElement } = document;
  if (!isDialogOpen() && activeElement?.dataset.action) {
    const { action, value } = activeElement.dataset;
    mealDialog.opener = `[data-action="${action}"]${value ? `[data-value="${value}"]` : ''}`;
  }
  Object.assign(
    mealDialog,
    { form, message: '', isBusy: false, task: null, similar: null },
    values,
  );
  renderDialog();
  find('#dialog [data-focus]')?.focus({ preventScroll: true });
}

function closeDialog() {
  stopScanner();
  Object.assign(mealDialog, { form: null, task: null, isBusy: false });
  clearDialogFields();
  renderDialog();
  find(mealDialog.opener || 'main')?.focus({ preventScroll: true });
}

function clearDialogFields() {
  const isOwn = (id) => /^(draft-|own-food-|food-search$|barcode-number$|meal-text$)/.test(id);
  clearFields(...Object.keys(state.fields).filter(isOwn));
}

/** Escape, the close button and "Cancel". */
function leaveDialog() {
  if (mealDialog.form === 'food') backToMeal();
  else closeDialog();
}

function backToMeal() {
  const { task } = mealDialog;
  openDialog('meal', { ownFood: null, method: 'search', task });
}

/** The page behind cannot be used while the dialog is open. */
function renderDialog() {
  const isOpen = isDialogOpen();
  const element = find('#dialog');
  const focus = rememberFocus();
  const scrollTop = find('#dialog .dialog-content')?.scrollTop ?? 0;
  element.classList.toggle('visible', isOpen);
  document.querySelectorAll('#sidebar, #sidebar-open, main').forEach((part) => {
    part.inert = isOpen;
  });
  if (!isOpen) {
    element.innerHTML = '';
    return;
  }
  element.innerHTML = mealDialog.form === 'meal' ? mealForm() : ownFoodForm();
  find('#dialog .dialog-content').scrollTop = scrollTop;
  mountScanner();
  restoreFocus(focus);
}

function dialogFrame({ title, subtitle = '', content, buttons }) {
  return `
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <header class="row spread">
        <div>
          <h2 id="dialog-title">${title}</h2>
          ${subtitle ? `<p class="muted">${subtitle}</p>` : ''}
        </div>
        <button class="icon-button" data-action="leaveDialog" aria-label="${t('Close')}">
          ${icon('close')}
        </button>
      </header>
      <div class="dialog-content stack">${content}</div>
      <footer>
        <button class="secondary" data-action="leaveDialog">${t('Cancel')}</button>
        ${buttons}
      </footer>
    </div>`;
}

/* ---------- Meal ---------- */

const draftCalories = () => formatNumber(sum(mealDialog.foods.map(foodCalories)));

function draftFood(food) {
  const name = escapeHtml(t(food.n));
  return `
    <div class="entry">
      <span>
        ${name}<br /><small id="draft-calories-${food.id}">${formatNumber(foodCalories(food))} kcal</small>
      </span>
      <span class="row nowrap">
        <input ${fieldAttributes(`draft-${food.id}`, food.g)} data-live="draftAmount"
          data-value="${food.id}" data-enter="saveMeal" inputmode="decimal" autocomplete="off"
          aria-label="${t('Grams of {name}', { name })}" />
        <small>g</small>
      </span>
      ${deleteButton('removeDraftFood', food.id, t(food.n))}
    </div>`;
}

function mealForm() {
  const { meal, foods, method, message, previousIds } = mealDialog;
  const date = formatDate(state.date, { weekday: 'long', day: 'numeric', month: 'long' });
  const day = state.date === today() ? t('Today') : date;
  const methods = ADD_METHODS.map(
    ({ id, name, icon: iconName }) => `
      <button data-action="chooseAddMethod" data-value="${id}" aria-pressed="${id === method}">
        ${icon(iconName)}<span>${t(name)}</span>
      </button>`,
  );
  const list = foods.length
    ? `
      <div>${foods.map(draftFood).join('')}</div>
      <p class="row spread"><span>${t('Total')}</span>
        <strong><span id="draft-total">${draftCalories()}</span> kcal</strong></p>`
    : `<p class="muted">${t('Nothing here yet. Add foods in one of these ways:')}</p>`;
  const content = `
    ${list}
    ${clipboardButtons()}
    <div class="add-methods" role="group" aria-label="${t('Add foods')}">${methods.join('')}</div>
    <div class="add-panel stack">
      ${message ? `<p role="status">${escapeHtml(message)}</p>` : ''}
      ${ADD_PANELS[method]()}
    </div>`;
  return dialogFrame({
    title: `${t(previousIds.length ? 'Edit meal' : 'Add a meal')}: ${t(MEALS[meal])}`,
    subtitle: day,
    content,
    buttons: `<button class="primary" data-action="saveMeal">${t('Save')}</button>`,
  });
}

/* A copied meal can be pasted into any meal of any day. */

function clipboardButtons() {
  const { foods, copiedMeal } = mealDialog;
  const copyButton = `
    <button class="secondary" data-action="copyMeal">${icon('copy')} ${t('Copy meal')}</button>`;
  const pasteButton = () => `
    <button class="secondary" data-action="pasteMeal">
      ${icon('paste')} ${t('Paste {meal}', { meal: describeMeal(copiedMeal) })}
    </button>`;
  if (!foods.length && !copiedMeal) return '';
  return `
    <div class="row">${foods.length ? copyButton : ''}${copiedMeal ? pasteButton() : ''}</div>`;
}

const describeMeal = ({ meal, foods }) =>
  `${t(MEALS[meal])} (${plural(foods.length, 'food', 'foods')})`;

/* ---------- Ways to add foods ---------- */

function searchPanel() {
  return `
    <input ${fieldAttributes('food-search')} type="search" placeholder="${t('Search foods')}"
      aria-label="${t('Search foods')}" autocomplete="off" />
    <div id="food-results">${foodResults()}</div>
    <div>
      <button class="secondary" data-action="openOwnFood">
        ${icon('plus')} ${t('Create your own food')}
      </button>
    </div>`;
}

function foodResults() {
  const foods = matchingFoods(state.fields['food-search'] || '');
  if (!foods.length) return `<p class="muted">${t('Not found. You can create it yourself.')}</p>`;
  return foods
    .map(
      (food) => `
        <button class="food-result" data-action="addDraftFood" data-value="${escapeHtml(food.n)}">
          <span>${escapeHtml(t(food.n))}</span>
          <span class="muted">
            ${t('{calories} kcal per 100 g', { calories: formatNumber(food.v[CALORIES]) })}
          </span>
        </button>`,
    )
    .join('');
}

/** Estimates cost money, so only accounts can use them. */
function needsAccount() {
  if (isSignedIn()) return '';
  return `
    <p>${t('Estimates by AI need an account.')}</p>
    ${canHaveAccount() ? `<div><button class="secondary" data-action="signInFromDialog">${t('Sign in')}</button></div>` : ''}`;
}

const estimateNote = () =>
  `<small>${t('The AI from Anthropic only estimates. Please check foods and amounts before you save.')}</small>`;

function photoPanel() {
  const { isBusy } = mealDialog;
  return (
    needsAccount() ||
    `
      <div>
        <button class="secondary" data-action="choosePhoto" ${isBusy ? 'disabled' : ''}>
          ${icon('camera')} ${t(isBusy ? 'The photo is being examined …' : 'Take or choose a photo')}
        </button>
        <input type="file" id="meal-photo" accept="image/*" data-change="mealPhoto" hidden />
      </div>
      ${estimateNote()}`
  );
}

function textPanel() {
  const { isBusy } = mealDialog;
  return (
    needsAccount() ||
    `
      <label>
        ${t('What did you eat?')}
        <textarea id="meal-text" rows="3" maxlength="1000" ${isBusy ? 'disabled' : ''}
          placeholder="${t('For example: two slices of wholegrain bread with cheese and a glass of orange juice')}"
          >${escapeHtml(state.fields['meal-text'] ?? '')}</textarea>
      </label>
      <div>
        <button class="secondary" data-action="estimateText" ${isBusy ? 'disabled' : ''}>
          ${t(isBusy ? 'The meal is being estimated …' : 'Estimate')}
        </button>
      </div>
      ${estimateNote()}`
  );
}

function barcodePanel() {
  const camera = scanner.video
    ? `<div id="scanner-slot"></div>
      <p class="muted">${t('Hold the barcode in front of the camera.')}</p>`
    : `<div>
        <button class="secondary" data-action="startScanner">
          ${icon('barcode')} ${t('Scan with the camera')}
        </button>
      </div>`;
  return `
    ${camera}
    <div class="form-row">
      ${textField({
        id: 'barcode-number',
        label: t('Or type the number under the barcode'),
        enterAction: 'findBarcode',
        attributes: 'inputmode="numeric" maxlength="14"',
      })}
      <button class="secondary" data-action="findBarcode">${t('Find product')}</button>
    </div>
    <small>
      ${t('Product data from')}
      <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>
    </small>`;
}

const ADD_PANELS = {
  search: searchPanel,
  photo: photoPanel,
  barcode: barcodePanel,
  text: textPanel,
};

function addToDraft(foods) {
  mealDialog.foods.push(...foods.map((food) => ({ id: createId(), ...food })));
}

function showDialogMessage(message) {
  mealDialog.message = message;
  renderDialog();
}

/** Runs a request. Its result is ignored if the user has gone on in the meantime. */
async function runDialogTask(request, onResult) {
  const task = {};
  Object.assign(mealDialog, { task, isBusy: true, message: '' });
  renderDialog();
  let result;
  try {
    result = await request();
  } catch (error) {
    result = { problem: 'That did not work. Please check your connection.' };
  }
  if (mealDialog.task !== task) return;
  Object.assign(mealDialog, { task: null, isBusy: false });
  onResult(result);
}

function estimate(getMeal) {
  return runDialogTask(
    async () => estimateMeal(await getMeal()),
    ({ foods, problem }) => {
      if (problem) {
        showDialogMessage(t(problem));
        return;
      }
      addToDraft(foods);
      if (foods.length) clearFields('meal-text');
      showDialogMessage(
        foods.length
          ? t('{entries} added. Please check the amounts.', {
              entries: plural(foods.length, 'food', 'foods'),
            })
          : t('No food was recognised.'),
      );
      find('#dialog .dialog-content').scrollTop = 0;
    },
  );
}

function findBarcode(code) {
  if (!isBarcode(code)) {
    showDialogMessage(t('This is not a valid barcode number.'));
    return undefined;
  }
  return runDialogTask(
    async () => ({ food: await findProduct(code) }),
    ({ food, problem }) => {
      if (problem) {
        showDialogMessage(t(problem));
        return;
      }
      clearFields('barcode-number');
      if (!food?.n || !food.v[CALORIES]) {
        openOwnFoodForm({ barcode: code, food });
        showToast(t('This product is not known completely. You can add it yourself.'));
        return;
      }
      addToDraft([{ n: food.n, g: food.p, v: food.v }]);
      showDialogMessage(t('{food} added. Please check the amount.', { food: t(food.n) }));
    },
  );
}

/* ---------- Camera for barcodes ---------- */

const SCAN_INTERVAL = 250; // ms
const BARCODE_FORMATS = ['EAN13', 'EAN8', 'UPCA', 'UPCE'];

const scanner = { video: null, stream: null, timeout: null };

let barcodeReader = null;

/** The library is about 1 MB large and only loaded for the first scan. */
function loadBarcodeReader() {
  barcodeReader ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'js/vendor/zxing/reader.js';
    script.onload = () => {
      const locateFile = (name) => new URL(`js/vendor/zxing/${name}`, document.baseURI).href;
      ZXingWASM.prepareZXingModule({ overrides: { locateFile }, fireImmediately: true }).then(
        () => resolve(ZXingWASM.readBarcodes),
        reject,
      );
    };
    script.onerror = () => reject(new Error('The barcode reader could not be loaded.'));
    document.head.append(script);
  }).catch((error) => {
    barcodeReader = null;
    throw error;
  });
  return barcodeReader;
}

async function startScanner() {
  if (!navigator.mediaDevices?.getUserMedia) {
    showDialogMessage(t('This browser gives no access to the camera. Please type the number.'));
    return;
  }
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  scanner.video = video;
  showDialogMessage('');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
    });
    if (scanner.video !== video) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    scanner.stream = stream;
    video.srcObject = stream;
    await video.play();
    scan(await loadBarcodeReader(), video);
  } catch (error) {
    if (scanner.video !== video) return;
    stopScanner();
    const text =
      error.name === 'NotAllowedError'
        ? 'The camera is blocked. Please allow it in the browser or type the number.'
        : 'The camera could not be started. Please type the number.';
    showDialogMessage(t(text));
  }
}

function stopScanner() {
  clearTimeout(scanner.timeout);
  scanner.stream?.getTracks().forEach((track) => track.stop());
  Object.assign(scanner, { video: null, stream: null });
}

/** The running video keeps its element when the dialog is drawn again. */
function mountScanner() {
  const slot = find('#scanner-slot');
  if (!slot || !scanner.video) return;
  slot.append(scanner.video);
  if (scanner.stream) scanner.video.play().catch(() => {});
}

async function scan(readBarcodes, video) {
  if (scanner.video !== video) return;
  if (video.videoWidth) {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0);
    const picture = context.getImageData(0, 0, canvas.width, canvas.height);
    const results = await readBarcodes(picture, { formats: BARCODE_FORMATS, tryHarder: true });
    if (scanner.video !== video) return;
    const code = results.map(({ text }) => text).find(isBarcode);
    if (code) {
      stopScanner();
      navigator.vibrate?.(60);
      findBarcode(code);
      return;
    }
  }
  scanner.timeout = setTimeout(() => scan(readBarcodes, video), SCAN_INTERVAL);
}

/* ---------- Own food ---------- */

/** `food` fills in what is already known of it. */
function openOwnFoodForm({ barcode, food } = {}) {
  stopScanner();
  if (food) {
    state.fields['own-food-name'] = food.n;
    food.v.forEach((value, index) => {
      if (value) state.fields[`own-food-${index}`] = editableNumber(value);
    });
  }
  openDialog('food', { ownFood: { barcode } });
}

function ownFoodForm() {
  if (mealDialog.similar) return similarFoodsQuestion();
  const fields = NUTRIENTS.map(({ name, unit }, index) =>
    numberField({ id: `own-food-${index}`, label: `${t(name)} (${unit})` }),
  );
  const content = `
    ${textField({ id: 'own-food-name', label: t('Name'), attributes: 'data-focus maxlength="60"' })}
    <small>${t('Values per 100 g, as on the package')}</small>
    <div class="field-grid">${fields.slice(0, MAIN_NUTRIENTS.length).join('')}</div>
    <details>
      <summary>${t('Vitamins and minerals (optional)')}</summary>
      <div class="field-grid">${fields.slice(MAIN_NUTRIENTS.length).join('')}</div>
    </details>
    <small>
      ${t(
        isSignedIn()
          ? 'You can use the food at once. Everybody can as soon as an admin has approved it.'
          : 'Without an account only you can use the food, in this browser.',
      )}
    </small>`;
  return dialogFrame({
    title: t('Create your own food'),
    content,
    buttons: `<button class="primary" data-action="createFood">${t('Save')}</button>`,
  });
}

function similarFoodsQuestion() {
  const { similar } = mealDialog;
  const foods = similar.map(
    (food) => `
      <button class="food-result" data-action="useSimilarFood" data-value="${escapeHtml(food.n)}">
        <span>${escapeHtml(t(food.n))}</span>
        <span class="muted">
          ${t('{calories} kcal per 100 g', { calories: formatNumber(food.v[CALORIES]) })}
        </span>
      </button>`,
  );
  return dialogFrame({
    title: t('There is already something similar'),
    subtitle: t('Choose one of these foods, or add yours anyway.'),
    content: `<div>${foods.join('')}</div>`,
    buttons: `
      <button class="secondary" data-action="changeOwnFood">${t('Back')}</button>
      <button class="primary" data-action="createFoodAnyway">${t('Add anyway')}</button>`,
  });
}

/** The typed food, or null after telling the user what is missing. */
function typedFood() {
  const name = (state.fields['own-food-name'] ?? '').trim().slice(0, 60);
  const values = NUTRIENTS.map((_, index) => parseNumber(state.fields[`own-food-${index}`] ?? ''));
  if (!name) {
    askFor('Give the food a name.', 'own-food-name');
    return null;
  }
  if (!values[CALORIES]) {
    askFor('Enter the calories per 100 g.', `own-food-${CALORIES}`);
    return null;
  }
  const { barcode } = mealDialog.ownFood;
  return { n: name, p: 100, v: values, ...(barcode && { b: barcode }) };
}

function saveOwnFood(food) {
  const isShared = isSignedIn() && !state.isDemo;
  updateSettings((draft) => {
    const otherFoods = (draft.foods || []).filter(({ n }) => foodKey(n) !== foodKey(food.n));
    draft.foods = [{ ...food, ...(isShared && { w: 1 }) }, ...otherFoods];
  });
  submitWaitingFoods();
  useFood(food);
  showToast(t(isShared ? 'Saved and handed in for approval.' : 'Saved as your own food.'));
}

/** Adds the food to the meal that is being edited. */
function useFood(food) {
  clearFields('own-food-name', ...NUTRIENTS.map((_, index) => `own-food-${index}`));
  addToDraft([{ n: food.n, g: food.p, v: food.v }]);
  backToMeal();
}

/* ---------- Saving a meal ---------- */

/** Foods that another device has added in the meantime stay. */
function saveMeal() {
  const { foods, meal, previousIds } = mealDialog;
  const wrongFood = foods.find(({ g }) => !g);
  if (wrongFood) {
    askFor('Enter an amount in grams.', `draft-${wrongFood.id}`);
    return;
  }
  const change = (day) => {
    const others = (day.foods || []).filter(
      (food) => food.m !== meal || !previousIds.includes(food.id),
    );
    day.foods = [...others, ...foods.map(({ id, n, g, v }) => ({ id, n, g, m: meal, v }))];
  };
  closeDialog();
  updateDayWithUndo(state.date, change, t('{meal} saved.', { meal: t(MEALS[meal]) }));
}

/* ---------- What the user can do ---------- */

const mealActions = {
  /** Leads to the overview of the meals at the top of the nutrition page. */
  logMeal() {
    setDate(today());
    state.view = 'nutrition';
    location.hash = 'nutrition';
    render({ scrollToTop: true });
    find(`.meal-tile[data-value="${currentMeal()}"]`)?.focus({ preventScroll: true });
  },

  openMeal(value) {
    const meal = Number(value);
    const foods = foodsOfMeal(dayEntry(state.date), meal).map(({ id, n, g, v }) => ({
      id,
      n,
      g,
      v,
    }));
    loadSharedFoods();
    openDialog('meal', {
      meal,
      foods,
      previousIds: foods.map(({ id }) => id),
      method: 'search',
      ownFood: null,
    });
  },

  leaveDialog,
  saveMeal,

  chooseAddMethod(method) {
    stopScanner();
    Object.assign(mealDialog, { method, message: '', task: null, isBusy: false });
    renderDialog();
  },

  addDraftFood(name) {
    const food = matchingFoods(state.fields['food-search'] || '').find(({ n }) => n === name);
    if (!food) return;
    addToDraft([{ n: food.n, g: food.p, v: food.v }]);
    clearFields('food-search');
    renderDialog();
    const field = find(`#draft-${mealDialog.foods.at(-1).id}`);
    field.focus();
    field.select();
  },

  removeDraftFood(id) {
    mealDialog.foods = withoutId(mealDialog.foods, id);
    renderDialog();
  },

  copyMeal() {
    const { meal, foods } = mealDialog;
    mealDialog.copiedMeal = { meal, foods: foods.map(({ n, g, v }) => ({ n, g, v })) };
    showDialogMessage(t('Copied. Open any meal on any day to paste it.'));
  },

  pasteMeal() {
    const { copiedMeal } = mealDialog;
    addToDraft(copiedMeal.foods);
    showDialogMessage(t('{meal} pasted.', { meal: describeMeal(copiedMeal) }));
  },

  choosePhoto() {
    find('#meal-photo').click();
  },

  estimateText() {
    const text = (state.fields['meal-text'] ?? '').trim();
    if (!text) {
      askFor('Describe what you ate.', 'meal-text');
      return;
    }
    estimate(() => ({ text }));
  },

  startScanner,

  findBarcode() {
    findBarcode((state.fields['barcode-number'] ?? '').replace(/\s/g, ''));
  },

  signInFromDialog() {
    closeDialog();
    navigationActions.openView('account');
  },

  openOwnFood() {
    openOwnFoodForm();
  },

  createFood() {
    const food = typedFood();
    if (!food) return;
    const similar = similarFoods(food);
    if (!similar.length) {
      saveOwnFood(food);
      return;
    }
    mealDialog.similar = similar;
    renderDialog();
  },

  createFoodAnyway() {
    saveOwnFood(typedFood());
  },

  changeOwnFood() {
    mealDialog.similar = null;
    renderDialog();
  },

  useSimilarFood(name) {
    useFood(mealDialog.similar.find(({ n }) => n === name));
  },

  changeWater(millilitres) {
    updateDay(state.date, (day) => {
      day.water = Math.max(0, (day.water || 0) + Number(millilitres));
    });
  },

  approveFood: (id) => reviewFood(id, true),
  rejectFood: (id) => reviewFood(id, false),
};

/* Inputs, see CHANGES in js/actions.js */
const mealChanges = {
  draftAmount(input) {
    const food = mealDialog.foods.find(({ id }) => id === input.dataset.value);
    state.fields[input.id] = input.value;
    food.g = parseNumber(input.value);
    find(`#draft-calories-${food.id}`).textContent = `${formatNumber(foodCalories(food))} kcal`;
    find('#draft-total').textContent = draftCalories();
  },

  mealPhoto(input) {
    const [file] = input.files;
    input.value = '';
    if (file) estimate(async () => ({ image: await shrinkPhoto(file) }));
  },
};
