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
