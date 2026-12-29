/* Study: the timer, the week in charts and the diary of the selected day. */

function studyWeekCards() {
  const dates = weekOf(state.date);
  const isThisWeek = dates[0] === mondayOf(today());
  const weekName = isThisWeek ? 'This week' : `Week of ${formatDate(dates[0])}`;
  const totalMinutes = sum(dates.map(studyMinutes));

  const plot = plotPlaceholder('study-week', {
    name: 'Study time this week',
    unit: 'hours',
    decimals: 1,
    colour: 'blue',
    points: dates.map((date) => ({
      label: formatDate(date, { weekday: 'short' }),
      title: formatDate(date, LONG_DATE),
      value: date > today() ? null : studyMinutes(date) / 60,
    })),
  });
  const categories = totalMinutes
    ? studyDonut(studyByCategory(dates))
    : '<p class="empty">No study time logged this week yet.</p>';

  return `
    <div class="columns">
      <section class="card chart-card">
        <div>
          <h2>Study time this week</h2>
          <p class="muted">${weekName}: ${formatDuration(totalMinutes)}</p>
        </div>
        ${plot}
      </section>
      <section class="card chart-card">
        <div>
          <h2>Study categories</h2>
          <p class="muted">${weekName}, share of study time</p>
        </div>
        ${categories}
      </section>
    </div>`;
}

function studyDiaryCard() {
  const entries = dayEntry(state.date).learn || [];
  const title = state.date === today() ? 'Today' : formatDate(state.date, LONG_DATE);
  const rows = entries.map(
    (entry) => `
      <div class="entry">
        <span>${escapeHtml(entry.c)}</span>
        <span class="muted">${formatDuration(entry.min)}</span>
        ${deleteButton('deleteStudyEntry', entry.id, entry.c)}
      </div>`,
  );
  const emptyText = 'Nothing logged yet. The timer adds your study time here automatically.';
  const categoryOptions = studyCategories().map((name) => [name, name]);

  return `
    <section class="card">
      <div class="row spread">
        <h2>${title}</h2>
        <span class="muted">${formatDuration(studyMinutes(state.date))} studied</span>
      </div>
      ${rows.join('') || `<p class="empty">${emptyText}</p>`}
      <div class="form-row card-section">
        <label class="wide">
          Category${selectField('study-entry-category', categoryOptions, selectedCategory())}
        </label>
        ${numberField({ id: 'study-minutes', label: 'Minutes', enterAction: 'addStudyEntry' })}
        <button class="secondary" data-action="addStudyEntry">Log</button>
      </div>
      ${categoryEditor()}
    </section>`;
}

function categoryEditor() {
  const chips = studyCategories().map((category) => {
    const name = escapeHtml(category);
    return `
      <button class="chip" data-action="deleteCategory" data-value="${name}"
        aria-label="Remove ${name}">${name}<span class="muted" aria-hidden="true">✕</span></button>`;
  });
  return `
    <details id="category-editor">
      <summary>Edit categories</summary>
      <div class="stack">
        <div class="chips">${chips.join('')}</div>
        <div class="form-row">
          ${textField({ id: 'new-category', label: 'New category', enterAction: 'addCategory' })}
          <button class="secondary" data-action="addCategory">Add</button>
        </div>
      </div>
    </details>`;
}

function studyView() {
  return `
    ${pageHeader('Study')}
    <div id="timer-slot"></div>
    ${studyWeekCards()}
    ${studyDiaryCard()}`;
}
