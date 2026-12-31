/* Dashboard: the selected day, the month and all history charts. */

function trainingSummary(day) {
  if (day.sets?.length) {
    const name = escapeHtml(t(day.plan || 'Strength training'));
    const setCount = plural(day.sets.length, 'set', 'sets');
    return `${name}: ${setCount}, ${formatNumber(trainingVolume(day))} kg`;
  }
  if (day.sport?.length) {
    return day.sport
      .map((sport) => `${escapeHtml(t(sport.n))}, ${formatNumber(sport.min)} min`)
      .join(' · ');
  }
  return '';
}

function todayCard(day, goals) {
  const totals = nutrientTotals(day);
  const calorieGoal = goals.nutrients[CALORIES];
  const remaining = calorieGoal - totals[CALORIES];
  const goalText = t(
    remaining >= 0 ? 'of {goal} kcal, {rest} left' : 'of {goal} kcal, {rest} over',
    {
      goal: formatNumber(calorieGoal),
      rest: formatNumber(Math.abs(remaining)),
    },
  );
  const meters = [PROTEIN, CARBOHYDRATES, FAT, FIBRE].map((index) =>
    nutrientMeter(index, totals, goals),
  );
  return `
    <section class="card">
      <div class="row spread align-end">
        <div>
          <div class="big-number">${formatNumber(totals[CALORIES])}</div>
          <p class="muted">${goalText}</p>
        </div>
        <button class="primary" data-action="logMeal">${t('Log a meal')}</button>
      </div>
      <div class="meters">${meters.join('')}</div>
      <div class="card-section stack">
        ${waterControl(day, goals)}
        ${hasTraining(day) ? `<span>${trainingSummary(day)}</span>` : ''}
      </div>
    </section>`;
}

function habitsCard(day, goals) {
  const percent = formatNumber(habitProgress(state.date, goals));
  return `
    <section class="card stack">
      <div class="row spread">
        <h2>${t('Habits')}</h2>
        <span class="row">
          <span class="muted">${t('{percent}% done', { percent })}</span>
          <button class="secondary" data-action="openView" data-value="habits">
            ${t('Edit')}
          </button>
        </span>
      </div>
      ${habitChips(day, goals)}
    </section>`;
}

/** While a session runs, its scene stands next to the habits at the top of the page. */
function habitsAndSession(day, goals) {
  return `
    <div class="wide-columns dashboard-session">
      ${habitsCard(day, goals)}
      <div id="timer-slot"></div>
    </div>`;
}

function chartMenu(hiddenIds) {
  const chips = CHARTS.map(
    ({ id, name }) => `
      <button class="chip" data-action="toggleChart" data-value="${id}"
        aria-pressed="${!hiddenIds.includes(id)}">${t(name)}</button>`,
  );
  return `
    <section class="card stack">
      <p class="muted">${t('Outlined charts are shown on the dashboard.')}</p>
      <div class="chips">${chips.join('')}</div>
    </section>`;
}

function chartGroups(hiddenIds) {
  const visibleCharts = CHARTS.filter((chart) => !hiddenIds.includes(chart.id));
  if (!visibleCharts.length) {
    const text = t('All charts are hidden. Use “Choose charts” to bring them back.');
    return `<p class="empty">${text}</p>`;
  }
  const groups = [...new Set(visibleCharts.map((chart) => chart.group))];
  return groups
    .map((group) => {
      const cards = visibleCharts
        .filter((chart) => chart.group === group)
        .map((chart) => chartCard(chart.id, { canHide: true }));
      return `
        <h3 class="group-title">${t(group)}</h3>
        <div class="columns">${cards.join('')}</div>`;
    })
    .join('');
}

function dashboardView() {
  const day = dayEntry(state.date);
  const goals = dailyGoals();
  const hiddenIds = settings().hide || [];
  return `
    ${pageHeader(formatDate(state.date, LONG_DATE))}
    ${currentSession() ? habitsAndSession(day, goals) : ''}
    <div class="wide-columns">
      ${todayCard(day, goals)}
      ${calendar(goals)}
    </div>
    ${currentSession() ? '' : habitsCard(day, goals)}
    <div class="row spread">
      <h2>${t('History')}</h2>
      <div class="row">
        ${rangePicker()}
        <button class="secondary" data-action="toggleChartMenu"
          aria-expanded="${state.isChartMenuOpen}">${t('Choose charts')}</button>
      </div>
    </div>
    ${state.isChartMenuOpen ? chartMenu(hiddenIds) : ''}
    ${chartGroups(hiddenIds)}`;
}

/* ========== Calendar ========== */

/* Month calendar on the dashboard. The colour of a day shows how many habits were done. */

/* Lowest percentage of each colour level, see .level-0 to .level-4 in css/components.css */
const HABIT_LEVELS = [0, 1, 40, 60, 80];

const habitLevel = (percent) => HABIT_LEVELS.findLastIndex((start) => percent >= start);

function calendarDay(date, number, goals) {
  const selected = date === state.date ? 'selected' : '';
  if (date > today()) return `<button disabled class="${selected}">${number}</button>`;

  const percent = date >= firstDate() ? habitProgress(date, goals) : 0;
  const isTrainingDay = hasTraining(dayEntry(date));
  const summary = `${formatNumber(percent)}% ${t('Habits')}`;
  const shortDate = formatDate(date, { weekday: 'short', day: 'numeric', month: 'long' });
  const longDate = formatDate(date, { day: 'numeric', month: 'long' });
  const training = isTrainingDay ? t('Training') : '';
  return `
    <button class="level-${habitLevel(percent)} ${selected}" data-action="selectDate" data-value="${date}"
      data-tooltip="${shortDate}\n${summary}${training && `\n${training}`}"
      aria-label="${longDate}, ${summary}${training && `, ${training}`}"
    >${number}${isTrainingDay ? '<b></b>' : ''}</button>`;
}

function calendar(goals) {
  const [year, month] = state.month.split('-').map(Number);
  const dayCount = new Date(year, month, 0).getDate();
  const emptyCells = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const title = new Date(year, month - 1).toLocaleDateString(locale(), {
    month: 'long',
    year: 'numeric',
  });
  const weekdays = weekOf(today()).map((date) => formatDate(date, { weekday: 'short' }));
  const days = Array.from({ length: dayCount }, (_, index) =>
    calendarDay(`${state.month}-${twoDigits(index + 1)}`, index + 1, goals),
  );
  const scale = HABIT_LEVELS.map((_, level) => `<i class="level-${level}"></i>`);

  return `
    <section class="card stack">
      <div class="row spread nowrap">
        <h2>${title}</h2>
        <div class="row nowrap tight">
          <button class="icon-button" data-action="moveMonth" data-value="-1"
            aria-label="${t('Previous month')}">${icon('left')}</button>
          <button class="icon-button" data-action="moveMonth" data-value="1"
            aria-label="${t('Next month')}">${icon('right')}</button>
        </div>
      </div>
      <div class="calendar">
        ${weekdays.map((name) => `<small>${name}</small>`).join('')}
        ${'<span></span>'.repeat(emptyCells)}
        ${days.join('')}
      </div>
      <div class="legend">
        <span>${t('Habits')}: 0%</span>
        <span class="calendar-scale">${scale.join('')}</span>
        <span>100%</span>
        <span><i class="training-dot"></i>${t('Training')}</span>
      </div>
    </section>`;
}
