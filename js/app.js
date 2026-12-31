/* Connects the page with the actions and starts the app. */

document.addEventListener('click', (event) => {
  const element = event.target.closest('[data-action]');
  if (!element || element.disabled) return;
  ACTIONS[element.dataset.action](element.dataset.value);
});

document.addEventListener('input', ({ target }) => {
  if (target.dataset.live) {
    CHANGES[target.dataset.live](target);
    return;
  }
  const isSecret = target.type === 'password' || target.type === 'file';
  const keepsText =
    target.id && !isSecret && (!target.dataset.change || target.id === 'set-exercise');
  if (!keepsText) return;
  state.fields[target.id] = target.value;
  if (target.id === 'food-search') find('#food-results').innerHTML = foodResults();
});

document.addEventListener('change', ({ target }) => {
  CHANGES[target.dataset.change]?.(target);
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.dataset.submit) return;
  event.preventDefault();
  FORMS[form.dataset.submit](Object.fromEntries(new FormData(form)));
});

document.addEventListener('keydown', (event) => {
  const { key, target } = event;
  if (key === 'Enter' && target.id === 'food-search') find('#food-results button')?.click();
  else if (key === 'Enter' && target.dataset?.enter) ACTIONS[target.dataset.enter]();
  if (key !== 'Escape') return;

  if (isDialogOpen()) leaveDialog();
  else if (!timer.isOpen) closeSidebarOnPhone();
  else if (timer.element.classList.contains('choosing-scene')) ACTIONS.toggleSceneList();
  else closeTimer();
});

document.addEventListener('pointerover', ({ target }) => {
  const element = target.closest?.('[data-tooltip]');
  if (element) {
    const box = element.getBoundingClientRect();
    showTooltip(element.dataset.tooltip, box.left + box.width / 2, box.top);
  } else if (!target.closest?.('.plot')) {
    hideTooltip();
  }
});

find('main').addEventListener('scroll', hideTooltip, { passive: true });

/*
 * Plots have a fixed pixel width, so they are drawn again when the page gets wider or narrower.
 * While the sidebar moves they are only stretched and drawn once at the end.
 */
let contentWidth = 0;
let plotTimeout;
new ResizeObserver(() => {
  const { clientWidth } = find('#content');
  if (clientWidth === contentWidth) return;
  contentWidth = clientWidth;
  clearTimeout(plotTimeout);
  plotTimeout = setTimeout(drawPendingPlots, 60);
}).observe(find('#content'));

/** Shows the view named in the address, for example "#study". Returns whether it changed. */
function readViewFromAddress() {
  const view = location.hash.slice(1);
  if (!Object.hasOwn(VIEWS, view) || view === state.view) return false;
  state.view = view;
  return true;
}

window.addEventListener('hashchange', () => {
  if (readViewFromAddress() && isStorageReady) render({ scrollToTop: true });
});

systemPrefersDark.addEventListener('change', updateSeasonEffect);

translatePage();
readViewFromAddress();
closeSidebarOnPhone();
loadData();
startServiceWorker();
