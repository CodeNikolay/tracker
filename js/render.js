/* Draws the sidebar and the current view. Called after every change of data or state. */

const VIEWS = {
  dashboard: dashboardView,
  nutrition: nutritionView,
  study: studyView,
  training: trainingView,
  habits: habitsView,
  profile: profileView,
  settings: settingsView,
};

const SIDEBAR_VIEWS = [
  { id: 'dashboard', name: 'Dashboard', icon: 'dashboard' },
  { id: 'nutrition', name: 'Nutrition', icon: 'food' },
  { id: 'study', name: 'Study', icon: 'study' },
];

const BOTTOM_VIEWS = [
  { id: 'profile', name: 'Profile and goals', icon: 'profile' },
  { id: 'settings', name: 'Settings', icon: 'settings' },
];

function sidebarButton(view) {
  const isCurrent = state.view === view.id;
  return `
    <button data-action="openView" data-value="${view.id}" ${isCurrent ? 'aria-current="page"' : ''}>
      ${icon(view.icon)}<span>${t(view.name)}</span>
    </button>`;
}

function renderSidebar() {
  find('#sidebar').innerHTML = `
    <div class="sidebar-title">
      <span>My Tracker</span>
      <button class="icon-button" data-action="toggleSidebar" aria-label="${t('Close sidebar')}">
        ${icon('sidebar')}
      </button>
    </div>
    <nav aria-label="${t('Sections')}">
      <button class="log-meal" data-action="logMeal">
        ${icon('plus')}<span>${t('Log a meal')}</span>
      </button>
      ${SIDEBAR_VIEWS.map(sidebarButton).join('')}
    </nav>
    <nav class="sidebar-bottom" aria-label="${t('Settings')}">
      ${BOTTOM_VIEWS.map(sidebarButton).join('')}
    </nav>`;
}

function sampleDataNotice() {
  const button = hasOwnDiary()
    ? `<button class="secondary" data-action="toggleSampleData">${t('Back to my data')}</button>`
    : `<button class="secondary" data-action="openView" data-value="profile">
        ${t('Start with your own data')}
      </button>`;
  return `
    <div class="notice">
      <span>
        ${t('You are viewing sample data. Try anything you like, nothing is saved here.')}
      </span>
      ${button}
    </div>`;
}

function render({ scrollToTop = false } = {}) {
  const content = find('#content');
  const focus = rememberFocus();

  pendingPlots = [];
  hideTooltip();
  closeDropdown();
  renderSidebar();

  const showsSampleNotice = state.isDemo && !['profile', 'settings'].includes(state.view);
  content.innerHTML = `
    ${showsSampleNotice ? sampleDataNotice() : ''}
    ${state.notice ? `<p class="muted">${t(state.notice)}</p>` : ''}
    ${VIEWS[state.view]()}`;

  styleSelects(content);
  mountTimer();
  updateSeasonEffect();
  drawPendingPlots();
  if (scrollToTop) find('main').scrollTop = 0;
  restoreFocus(focus);
}

/* A render replaces the page content, so the focused field has to be focused again. */

function rememberFocus() {
  const element = document.activeElement;
  return { id: element?.id, cursor: element?.selectionStart };
}

function restoreFocus({ id, cursor }) {
  const element = id && document.getElementById(id);
  if (!element || element === document.activeElement) return;
  element.focus({ preventScroll: true });
  try {
    element.setSelectionRange(cursor, cursor);
  } catch (error) {
    // Not a text field
  }
}

let isRenderWaiting = false;

/** Renders at once, or as soon as the user has left the input they are typing in. */
function renderWhenIdle() {
  const element = document.activeElement;
  const isTyping = element?.matches('input, select') && element.closest('#content');
  if (!isTyping) {
    render();
    return;
  }
  if (isRenderWaiting) return;
  isRenderWaiting = true;
  const tryAgain = () => {
    isRenderWaiting = false;
    renderWhenIdle();
  };
  element.addEventListener('blur', () => setTimeout(tryAgain, 200), { once: true });
}
