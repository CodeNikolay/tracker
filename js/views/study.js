/* Study: the timer, the week in charts and the diary of the selected day. */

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

function studyDiaryCard() {
  const entries = dayEntry(state.date).learn || [];
  const time = formatDuration(studyMinutes(state.date));
  const title = state.date === today() ? t('Today') : formatDate(state.date, LONG_DATE);
  const rows = entries.map(
    (entry) => `
      <div class="entry">
        <span>${escapeHtml(t(entry.c))}</span>
        <span class="muted">${formatDuration(entry.min)}</span>
        ${deleteButton('deleteStudyEntry', entry.id, t(entry.c))}
      </div>`,
  );
  const emptyText = t(
    'Nothing logged yet. The timer adds your study time here automatically.',
  );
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

function studyView() {
  return `
    ${pageHeader(t('Study'))}
    <div id="timer-slot"></div>
    ${studyWeekCards()}
    ${studyDiaryCard()}`;
}
