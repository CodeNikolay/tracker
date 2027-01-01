/* Building blocks used by several views. Functions return HTML unless noted otherwise. */

/* ---------- Form fields ---------- */

/** `id` and `value` attributes; typed text wins over the default. */
function fieldAttributes(id, defaultValue = '') {
  const value = typeof defaultValue === 'number' ? editableNumber(defaultValue) : defaultValue;
  return `id="${id}" value="${escapeHtml(state.fields[id] ?? value)}"`;
}

/** `enterAction` is the action that runs when Enter is pressed in the field. */
function textField({ id, label, value = '', placeholder = '', enterAction = '', attributes = '' }) {
  const onEnter = enterAction ? `data-enter="${enterAction}"` : '';
  return `
    <label>
      ${label}
      <input ${fieldAttributes(id, value)} placeholder="${escapeHtml(placeholder)}"
        autocomplete="off" ${onEnter} ${attributes} />
    </label>`;
}

const numberField = (options) => textField({ ...options, attributes: 'inputmode="decimal"' });

/** `options` is a list of [value, text]. */
function selectField(id, options, defaultValue) {
  const selected = String(state.fields[id] ?? defaultValue);
  const optionTags = options.map(([value, text]) => {
    const attribute = selected === String(value) ? ' selected' : '';
    return `<option value="${escapeHtml(value)}"${attribute}>${escapeHtml(text)}</option>`;
  });
  return `<select id="${id}">${optionTags.join('')}</select>`;
}

function deleteButton(action, value, name) {
  return `
    <button class="icon-button" data-action="${action}" data-value="${escapeHtml(value)}"
      aria-label="${escapeHtml(t('Delete {name}', { name }))}">${icon('close')}</button>`;
}

/* ---------- Page header ---------- */

function dateNavigation() {
  const isToday = state.date >= today();
  const label = isToday
    ? t('Today')
    : formatDate(state.date, { weekday: 'short', day: 'numeric', month: 'short' });
  return `
    <div class="date-navigation">
      <button class="icon-button" data-action="moveDay" data-value="-1" aria-label="${t('Previous day')}">
        ${icon('left')}
      </button>
      <button data-action="goToToday">${label}</button>
      <button class="icon-button" data-action="moveDay" data-value="1" aria-label="${t('Next day')}"
        ${isToday ? 'disabled' : ''}>${icon('right')}</button>
    </div>`;
}

function pageHeader(title, subtitle = '') {
  return `
    <div class="row spread">
      <div>
        <h1>${title}</h1>
        ${subtitle ? `<p class="muted">${subtitle}</p>` : ''}
      </div>
      ${dateNavigation()}
    </div>`;
}

function rangePicker() {
  const buttons = [7, 30, 90].map(
    (days) => `
      <button data-action="setRange" data-value="${days}" aria-pressed="${state.range === days}">
        ${plural(days, 'day', 'days')}
      </button>`,
  );
  return `<div class="segmented" role="group" aria-label="${t('Period')}">${buttons.join('')}</div>`;
}

/* ---------- Progress ---------- */

function meter(name, value, goal, unit) {
  const percent = Math.min(100, (value / goal) * 100);
  return `
    <div class="meter">
      <div>
        <span>${name}</span>
        <span class="muted">${formatNumber(value)} / ${formatNumber(goal)} ${unit}</span>
      </div>
      <div class="bar"><i style="width: ${percent}%"></i></div>
    </div>`;
}

const nutrientMeter = (index, totals, goals) =>
  meter(t(NUTRIENTS[index].name), totals[index], goals.nutrients[index], NUTRIENTS[index].unit);

function waterControl(day, goals) {
  const drunk = formatNumber((day.water || 0) / 1000, 2);
  const goal = formatNumber(goals.water / 1000, 2);
  return `
    <div class="row spread">
      <span>${t('Water')} <span class="muted">${drunk} / ${goal} l</span></span>
      <span class="row">
        <button class="secondary icon-button" data-action="changeWater" data-value="-250"
          aria-label="${t('Remove 250 ml')}">−</button>
        <button class="secondary" data-action="changeWater" data-value="250">+250 ml</button>
      </span>
    </div>`;
}

function habitChips(day, goals) {
  const chips = habitsOn(state.date).map((habit) => {
    const isDone = isHabitDone(day, habit, goals);
    const content = `${isDone ? icon('check') : ''}${escapeHtml(t(habit.n))}`;
    if (habit.auto) {
      return `
        <span class="chip automatic${isDone ? '' : ' muted'}"
          title="${t('Calculated automatically from your entries')}">${content}</span>`;
    }
    return `
      <button class="chip" data-action="toggleHabit" data-value="${escapeHtml(habit.id)}"
        aria-pressed="${isDone}">${content}</button>`;
  });
  return `<div class="chips">${chips.join('')}</div>`;
}

/* ---------- Tooltip and toast (change the page directly) ---------- */

function showTooltip(text, x, y) {
  const tooltip = find('#tooltip');
  tooltip.textContent = text;
  const { width, height } = tooltip.getBoundingClientRect();
  const fitsAbove = y - height - 14 >= 4;
  tooltip.style.left = `${clamp(x - width / 2, 6, Math.max(6, innerWidth - width - 6))}px`;
  tooltip.style.top = `${fitsAbove ? y - height - 14 : y + 18}px`;
  tooltip.style.opacity = 1;
}

function hideTooltip() {
  find('#tooltip').style.opacity = 0;
}

let toastTimer;

function showToast(message, undo) {
  const toast = find('#toast');
  const hide = () => toast.classList.remove('visible');
  toast.textContent = message;
  if (undo) {
    const button = document.createElement('button');
    button.textContent = t('Undo');
    button.onclick = () => {
      undo();
      hide();
    };
    toast.append(button);
  }
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, 6000);
}

/* ========== Icons ========== */

/* Outline icons on a 24 x 24 grid. */

const ICONS = {
  dashboard: 'M4 4h7v9H4zM15 4h5v5h-5zM15 13h5v7h-5zM4 17h7v3H4z',
  food: 'M7 3v7a2.5 2.5 0 0 1-3-2.500V3M7 10v11M10 3v4.500A2.500 2.500 0 0 1 7 10M17 13V3c-2.500 1-4 4-4 7v3zM17 13v8',
  check: 'M4 12.500 9 17.500 20 6.500',
  study: 'M4 5c3 0 6 .5 8 2 2-1.500 5-2 8-2v13c-3 0-6 .5-8 2-2-1.500-5-2-8-2zM12 7v13',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.500-6 8-6s8 2 8 6',
  account: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  plus: 'M12 5v14M5 12h14',
  camera:
    'M4 8h4l1.500-2.500h5L16 8h4v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z',
  barcode: 'M4 5v14M7 5v14M10.500 5v14M13 5v14M17 5v14M20 5v14',
  edit: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  paste: 'M9 5H5v16h14V5h-4M9 3h6v4H9zM12 11v6M9 14.500l3 3 3-3',
  text: 'M4 6h16M4 11h16M4 16h10',
  close: 'M6 6l12 12M18 6 6 18',
  left: 'M14 6l-6 6 6 6',
  right: 'M10 6l6 6-6 6',
  sidebar: 'M4 5h16v14H4zM9 5v14',
  table: 'M4 5h16v14H4zM4 10h16M10 5v14',
  hide: 'M3 3l18 18M10 6c5-1 9 2 11 6-.7 1.300-1.500 2.500-2.600 3.500M6 8c-1.300 1-2.300 2.400-3 4 2.500 5 8 7.500 13 5',
  settings:
    'M4 7h9M19 7h1M4 17h1M11 17h9M16 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  sound:
    'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  mute: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
  turn: 'M4 12c0-2.200 3.600-4 8-4s8 1.800 8 4-3.600 4-8 4M12 16l3-2.500M12 16l3 2.500',
  down: 'M6 9l6 6 6-6',
  play: 'M8 5.500v13l10.500-6.500z',
  pause: 'M8.500 6v12M15.500 6v12',
  stop: 'M7 7h10v10H7z',
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}" /></svg>`;
}
