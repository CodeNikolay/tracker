/*
 * The pop-up window. It shows one form at a time. What belongs to a form stands in the file of its
 * view:
 *
 *   draw        returns the form, built with dialogFrame()
 *   afterDraw   called after every drawing
 *   leave       what "Cancel", Escape and the close button do, by default they close the window
 *   close       called before the window is closed
 */

const DIALOG_FORMS = {
  meal: {
    draw: () => mealForm(),
    afterDraw: () => mountScanner(),
    close: () => stopMealDialog(),
  },
  food: {
    draw: () => ownFoodForm(),
    leave: () => backToMeal(),
    close: () => stopMealDialog(),
  },
  study: { draw: () => studyEntryForm() },
};

const dialog = {
  form: null, // key of DIALOG_FORMS while the window is open
  opener: '', // selector of the button that gets the focus back
};

const isDialogOpen = () => dialog.form !== null;

function openDialog(form) {
  const { activeElement } = document;
  if (!isDialogOpen()) {
    const { action, value } = activeElement?.dataset ?? {};
    const valueSelector = value ? `[data-value="${value}"]` : '';
    dialog.opener = action ? `[data-action="${action}"]${valueSelector}` : '';
  }
  dialog.form = form;
  renderDialog();
  find('#dialog [data-focus]')?.focus({ preventScroll: true });
}

function closeDialog() {
  DIALOG_FORMS[dialog.form].close?.();
  dialog.form = null;
  clearDialogFields();
  renderDialog();
  find(dialog.opener || 'main')?.focus({ preventScroll: true });
}

/** What was typed into a form is forgotten when the window closes. */
function clearDialogFields() {
  const belongsToDialog = (id) =>
    /^(draft-|own-food-|edit-study-|food-search$|barcode-number$|meal-text$)/.test(id);
  clearFields(...Object.keys(state.fields).filter(belongsToDialog));
}

/** Escape, the close button and "Cancel". */
function leaveDialog() {
  const { leave = closeDialog } = DIALOG_FORMS[dialog.form];
  leave();
}

/** The page behind cannot be used while the window is open. */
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
  const { draw, afterDraw } = DIALOG_FORMS[dialog.form];
  element.innerHTML = draw();
  styleSelects(element);
  find('#dialog .dialog-content').scrollTop = scrollTop;
  afterDraw?.();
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
