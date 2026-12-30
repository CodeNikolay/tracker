/* Habits: the selected week as a grid and the progress over time. */

function habitCell(habit, date, isDone) {
  const isLocked = Boolean(habit.auto) || date > today();
  return `
    <button class="habit-cell" data-action="toggleHabitOn" data-value="${escapeHtml(habit.id)}|${date}"
      aria-pressed="${isDone}" aria-label="${escapeHtml(t(habit.n))}, ${formatDate(date)}"
      ${isLocked ? 'disabled' : ''}>${isDone ? icon('check') : ''}</button>`;
}

function habitRow(habit, dates, goals) {
  const countedDates = dates.filter(
    (date) => date <= today() && (!habit.from || habit.from <= date),
  );
  const doneDates = countedDates.filter((date) => isHabitDone(dayEntry(date), habit, goals));
  const rate = countedDates.length
    ? `${formatNumber((doneDates.length / countedDates.length) * 100)}%`
    : '–';
  return `
    <span>
      ${escapeHtml(t(habit.n))}
      ${habit.auto ? `<br /><small>${t('automatic')}</small>` : ''}
    </span>
    ${dates.map((date) => habitCell(habit, date, doneDates.includes(date))).join('')}
    <small>${rate}</small>
    ${deleteButton('deleteHabit', habit.id, t(habit.n))}`;
}

function habitWeekCard(goals) {
  const dates = weekOf(state.date);
  const dayTitles = dates.map((date) => {
    const weekday = formatDate(date, { weekday: 'short' });
    const className = date === state.date ? 'class="selected"' : '';
    return `<small ${className}>${weekday}<br />${parseDate(date).getDate()}</small>`;
  });
  return `
    <section class="card stack">
      <div class="scroll-x">
        <div class="habit-grid">
          <span></span>
          ${dayTitles.join('')}
          <small>${t('Week')}</small>
          <span></span>
          ${settings().habits.map((habit) => habitRow(habit, dates, goals)).join('')}
        </div>
      </div>
      <div class="form-row">
        ${textField({
          id: 'new-habit',
          label: t('New habit'),
          placeholder: t('For example, stretch for 10 minutes'),
          enterAction: 'addHabit',
        })}
        <button class="primary" data-action="addHabit">${t('Add')}</button>
      </div>
    </section>`;
}

function habitsView() {
  const goals = dailyGoals();
  const percent = formatNumber(habitProgress(state.date, goals));
  return `
    ${pageHeader(t('Habits'), t('{percent}% done on the selected day', { percent }))}
    ${habitWeekCard(goals)}
    <div class="row spread">
      <h2>${t('Progress')}</h2>
      ${rangePicker()}
    </div>
    <div class="columns">${chartCard('hday')}${chartCard('heach')}</div>`;
}
