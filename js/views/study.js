/*
 * Study: the timer, the week and the hours of the day in charts, and the diary of the selected day
 * with the pop-up that edits an entry.
 */

function studyWeekCards() {
  const dates = weekOf(state.date);
  const isThisWeek = dates[0] === mondayOf(today());
  const weekName = isThisWeek
    ? t('This week')
    : t('Week of {date}', { date: formatDate(dates[0]) });
  const totalMinutes = sum(dates.map(studyMinutes));

  const plot = plotPlaceholder('study-week', {
    name: t('Study time this week'),
    unit: t('hours'),
    decimals: 1,
    colour: 'second',
    points: dates.map((date) => ({
      label: formatDate(date, { weekday: 'short' }),
      title: formatDate(date, LONG_DATE),
      value: date > today() ? null : studyMinutes(date) / 60,
    })),
  });
  const categories = totalMinutes
    ? studyDonut(studyByCategory(dates))
    : `<p class="empty">${t('No study time logged this week yet.')}</p>`;

  return `
    <div class="columns">
      <section class="card chart-card">
        <div>
          <h2>${t('Study time this week')}</h2>
          <p class="muted">${weekName}: ${formatDuration(totalMinutes)}</p>
        </div>
        ${plot}
      </section>
      <section class="card chart-card">
        <div>
          <h2>${t('Study categories')}</h2>
          <p class="muted">${weekName}, ${t('share of study time')}</p>
        </div>
        ${categories}
      </section>
    </div>`;
}

/* ---------- Hours of the day ---------- */

const hourLabel = (hour) =>
  new Date(2000, 0, 1, hour).toLocaleTimeString(locale(), { hour: 'numeric' });

function hoursPlot(id, name, minutesByHour, decimals) {
  return plotPlaceholder(id, {
    name,
    unit: 'min',
    decimals,
    colour: 'second',
    isDayOfHours: true,
    points: minutesByHour.map((value, hour) => ({
      label: hourLabel(hour),
      title: `${twoDigits(hour)}:00 – ${twoDigits(hour + 1)}:00`,
      value,
    })),
  });
}

function dayHoursCard() {
  const entries = studyEntries([state.date]);
  const minutesByHour = studyMinutesByHour(entries);
  const withoutTimes = sum(entries.filter(({ at }) => !at?.length).map(({ min }) => min));
  const day = state.date === today() ? t('Today') : formatDate(state.date, LONG_DATE);
  const note = t('{time} without a start time are not shown.', {
    time: formatDuration(withoutTimes),
  });
  return `
    <section class="card chart-card">
      <div>
        <h2>${t('Study time over the day')}</h2>
        <p class="muted">${day}</p>
      </div>
      ${
        sum(minutesByHour)
          ? hoursPlot('study-hours', t('Study time over the day'), minutesByHour)
          : `<p class="empty">${t('No study time with start and end on this day yet.')}</p>`
      }
      ${withoutTimes ? `<small>${note}</small>` : ''}
    </section>`;
}

function averageHoursCard() {
  const dates = daysWithStudyTimes(state.range);
  const averages = studyMinutesByHour(studyEntries(dates)).map((value) => value / dates.length);
  const subtitle = dates.length
    ? t('Average of {days}', { days: plural(dates.length, 'day', 'days') })
    : t('Average');
  return `
    <section class="card chart-card">
      <div class="row spread">
        <div>
          <h2>${t('Usual study time over the day')}</h2>
          <p class="muted">${subtitle}</p>
        </div>
        ${rangePicker()}
      </div>
      ${
        dates.length && sum(averages)
          ? hoursPlot('study-hours-average', t('Usual study time over the day'), averages, 1)
          : `<p class="empty">${t('Appears as soon as the timer has recorded study time.')}</p>`
      }
    </section>`;
}

/* ---------- Diary ---------- */

const clockTime = (time) => {
  const date = new Date(time);
  return `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
};

function studyEntryRow({ id, c: category, min, at }) {
  const name = t(category);
  const times = at?.length ? `${clockTime(at[0].from)} – ${clockTime(at.at(-1).to)}` : '';
  return `
    <div class="entry study-entry">
      <span>${escapeHtml(name)}${times ? `<br /><small>${times}</small>` : ''}</span>
      <span class="muted">${formatDuration(min)}</span>
      <button class="icon-button" data-action="editStudyEntry" data-value="${escapeHtml(id)}"
        aria-label="${escapeHtml(t('Edit {name}', { name }))}" title="${t('Edit')}">${icon('edit')}</button>
      ${deleteButton('deleteStudyEntry', id, name)}
    </div>`;
}

function studyDiaryCard() {
  const entries = dayEntry(state.date).learn || [];
  const time = formatDuration(studyMinutes(state.date));
  const title = state.date === today() ? t('Today') : formatDate(state.date, LONG_DATE);
  const rows = entries.map(studyEntryRow);
  const emptyText = t('Nothing logged yet. The timer adds your study time here automatically.');
  const categoryOptions = studyCategories().map((name) => [name, t(name)]);

  return `
    <section class="card">
      <div class="row spread">
        <h2>${title}</h2>
        <span class="muted">${t('{time} studied', { time })}</span>
      </div>
      ${rows.join('') || `<p class="empty">${emptyText}</p>`}
      <div class="form-row card-section">
        <label class="wide">
          ${t('Category')}${selectField('study-entry-category', categoryOptions, selectedCategory())}
        </label>
        ${numberField({ id: 'study-minutes', label: t('Minutes'), enterAction: 'addStudyEntry' })}
        <button class="secondary" data-action="addStudyEntry">${t('Log')}</button>
      </div>
      ${categoryEditor()}
    </section>`;
}

function categoryEditor() {
  const chips = studyCategories().map((category) => {
    const name = escapeHtml(t(category));
    return `
      <button class="chip" data-action="deleteCategory" data-value="${escapeHtml(category)}"
        aria-label="${t('Remove {name}', { name })}">${name}<span class="muted" aria-hidden="true">✕</span></button>`;
  });
  return `
    <details id="category-editor">
      <summary>${t('Edit categories')}</summary>
      <div class="stack">
        <div class="chips">${chips.join('')}</div>
        <div class="form-row">
          ${textField({
            id: 'new-category',
            label: t('New category'),
            enterAction: 'addCategory',
          })}
          <button class="secondary" data-action="addCategory">${t('Add')}</button>
        </div>
      </div>
    </details>`;
}

/* ---------- Editing an entry ---------- */

const studyEdit = {
  entryId: '', // the entry in the pop-up
};

const editedStudyEntry = () =>
  (dayEntry(state.date).learn || []).find(({ id }) => id === studyEdit.entryId);

/** What the fields for the times show for an entry. */
const entryTimes = ({ at }) =>
  at?.length ? { from: clockTime(at[0].from), to: clockTime(at.at(-1).to) } : { from: '', to: '' };

function studyEntryForm() {
  const entry = editedStudyEntry();
  const times = entryTimes(entry);
  // A category that was removed in the meantime can stay
  const categories = [...new Set([entry.c, ...studyCategories()])];
  const timeField = (id, label, value) =>
    textField({ id, label, value, attributes: 'type="time"', enterAction: 'saveStudyEntry' });
  return dialogFrame({
    title: t('Edit study time'),
    subtitle: state.date === today() ? t('Today') : formatDate(state.date, LONG_DATE),
    content: `
      <label>
        ${t('Category')}
        ${selectField(
          'edit-study-category',
          categories.map((name) => [name, t(name)]),
          entry.c,
        )}
      </label>
      ${textField({
        id: 'edit-study-minutes',
        label: t('Minutes'),
        value: entry.min,
        enterAction: 'saveStudyEntry',
        attributes: 'inputmode="numeric" data-focus',
      })}
      <div class="field-grid">
        ${timeField('edit-study-from', t('Started at'), times.from)}
        ${timeField('edit-study-to', t('Ended at'), times.to)}
      </div>
      <small>${t('Breaks count as study time. Time in which the timer was paused does not.')}</small>`,
    buttons: `<button class="primary" data-action="saveStudyEntry">${t('Save')}</button>`,
  });
}

/** The time on the day of `date` in ms, `text` is for example "09:30". */
function timeOnDay(date, text) {
  const [hours, minutes] = text.split(':').map(Number);
  return parseDate(date).setHours(hours, minutes, 0, 0);
}

/** The typed times as { from, to }. An end before the start belongs to the next day. */
function typedStudyTimes(from, to) {
  const start = timeOnDay(state.date, from);
  const end = timeOnDay(state.date, to);
  return { from: start, to: end > start ? end : timeOnDay(addDays(state.date, 1), to) };
}

/** The entry as typed, or null after telling the user what is wrong. */
function typedStudyEntry() {
  const entry = editedStudyEntry();
  const before = entryTimes(entry);
  const typed = (name, value) => state.fields[`edit-study-${name}`] ?? value;
  const min = Math.round(parseNumber(typed('minutes', String(entry.min))));
  const from = typed('from', before.from);
  const to = typed('to', before.to);

  if (!min || min > MINUTES_PER_DAY) {
    askFor('Enter the study time in minutes.', 'edit-study-minutes');
    return null;
  }
  if (Boolean(from) !== Boolean(to)) {
    askFor('Enter both start and end, or neither.', from ? 'edit-study-to' : 'edit-study-from');
    return null;
  }
  const { at: previousTimes, ...rest } = entry;
  const changed = { ...rest, c: typed('category', entry.c), min };
  if (!from) return changed;

  // Times that were not changed keep their pauses
  const isSame = from === before.from && to === before.to;
  const at = isSame ? previousTimes : [typedStudyTimes(from, to)];
  const minutesBetween = (at.at(-1).to - at[0].from) / MINUTE;
  if (Math.round(minutesBetween) < min) {
    askFor('The study time is longer than the time between start and end.', 'edit-study-minutes');
    return null;
  }
  return { ...changed, at };
}

function studyView() {
  return `
    ${pageHeader(t('Study'))}
    <div id="timer-slot"></div>
    ${studyWeekCards()}
    <div class="columns">${dayHoursCard()}${averageHoursCard()}</div>
    ${studyDiaryCard()}`;
}
