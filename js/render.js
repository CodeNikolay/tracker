/*
 * Draws the sidebar and the current view. Called after every change of data or state. The page stays
 * where it was scrolled to, and opened sections with an id stay open.
 */

const VIEWS = {
  dashboard: dashboardView,
  nutrition: nutritionView,
  study: studyView,
  training: trainingView,
  habits: habitsView,
  profile: profileView,
  settings: settingsView,
  account: accountView,
};

const SIDEBAR_VIEWS = [
  { id: 'dashboard', name: 'Dashboard', icon: 'dashboard' },
  { id: 'nutrition', name: 'Nutrition', icon: 'food' },
  { id: 'study', name: 'Study', icon: 'study' },
];

const BOTTOM_VIEWS = [
  { id: 'account', name: 'Account', icon: 'account' },
  { id: 'profile', name: 'Profile and goals', icon: 'profile' },
  { id: 'settings', name: 'Settings', icon: 'settings' },
];

/** Accounts need the web address of the app. */
const bottomViews = () => BOTTOM_VIEWS.filter(({ id }) => id !== 'account' || canHaveAccount());

function sidebarButton(view) {
  const isCurrent = state.view === view.id;
  return `
    <button data-action="openView" data-value="${view.id}" ${isCurrent ? 'aria-current="page"' : ''}>
      ${icon(view.icon)}<span>${t(viewName(view))}</span>
    </button>`;
}

const viewName = ({ id, name }) => (id === 'account' && !isSignedIn() ? 'Sign in' : name);

function renderSidebar() {
  find('#sidebar').innerHTML = `
    <div class="sidebar-title">
      <span>My Tracker</span>
      <button class="icon-button" data-action="toggleSidebar" aria-label="${t('Close sidebar')}">
        ${icon('sidebar')}
      </button>
    </div>
    <nav aria-label="${t('Sections')}">
      ${SIDEBAR_VIEWS.map(sidebarButton).join('')}
    </nav>
    <nav class="sidebar-bottom" aria-label="${t('Settings')}">
      ${bottomViews().map(sidebarButton).join('')}
    </nav>`;
}

const VIEWS_WITHOUT_DIARY = ['profile', 'settings', 'account'];

function sampleDataNotice() {
  const button = hasOwnDiary()
    ? `<button class="secondary" data-action="toggleSampleData">${t('Back to my data')}</button>`
    : `<button class="secondary" data-action="openView" data-value="profile">
        ${t('Start with your own data')}
      </button>`;
  const signIn =
    canHaveAccount() && !isSignedIn()
      ? `<button class="secondary" data-action="openView" data-value="account">${t('Sign in')}</button>`
      : '';
  return `
    <div class="notice">
      <span>
        ${t('You are viewing sample data. Try anything you like, nothing is saved here.')}
      </span>
      <span class="row">${signIn}${button}</span>
    </div>`;
}

function render({ scrollToTop = false } = {}) {
  const content = find('#content');
  const page = find('main');
  const focus = rememberFocus();
  const { scrollTop } = page;
  const openDetails = [...content.querySelectorAll('details[id][open]')].map(({ id }) => id);

  pendingPlots = [];
  hideTooltip();
  closeDropdown();
  renderSidebar();

  const showsSampleNotice = state.isDemo && !VIEWS_WITHOUT_DIARY.includes(state.view);
  content.innerHTML = `
    ${showsSampleNotice ? sampleDataNotice() : ''}
    ${state.notice ? `<p class="muted">${t(state.notice)}</p>` : ''}
    ${VIEWS[state.view]()}`;
  openDetails.forEach((id) => document.getElementById(id)?.setAttribute('open', ''));

  styleSelects(content);
  mountTimer();
  updateSeasonEffect();
  drawPendingPlots();
  restoreFocus(focus);
  page.scrollTop = scrollToTop ? 0 : scrollTop;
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
