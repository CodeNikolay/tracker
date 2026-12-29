/* Dashboard: the selected day, the month and all history charts. */

function trainingSummary(day) {
  if (day.sets?.length) {
    const name = escapeHtml(day.plan || 'Strength training');
    const setCount = plural(day.sets.length, 'set', 'sets');
    return `${name}: ${setCount}, ${formatNumber(trainingVolume(day))} kg`;
  }
  if (day.sport?.length) {
    return day.sport
      .map((sport) => `${escapeHtml(sport.n)}, ${formatNumber(sport.min)} min`)
      .join(' · ');
  }
  return 'No training logged yet';
}

function todayCard(day, goals) {
  const totals = nutrientTotals(day);
  const calorieGoal = goals.nutrients[CALORIES];
  const remaining = calorieGoal - totals[CALORIES];
  const remainingText = `${formatNumber(Math.abs(remaining))} ${remaining >= 0 ? 'left' : 'over'}`;
  const meters = [PROTEIN, CARBOHYDRATES, FAT, FIBRE].map((index) =>
    nutrientMeter(index, totals, goals),
  );
  return `
    <section class="card">
      <div class="row spread align-end">
        <div>
          <div class="big-number">${formatNumber(totals[CALORIES])}</div>
          <p class="muted">of ${formatNumber(calorieGoal)} kcal, ${remainingText}</p>
        </div>
        <button class="primary" data-action="logMeal">Log a meal</button>
      </div>
      <div class="meters">${meters.join('')}</div>
      <div class="card-section stack">
        ${waterControl(day, goals)}
        <div class="row spread">
          <span>${trainingSummary(day)}</span>
          <button class="secondary" data-action="openView" data-value="training">
            Open training
          </button>
        </div>
      </div>
    </section>`;
}

function habitsCard(day, goals) {
  return `
    <section class="card stack">
      <div class="row spread">
        <h2>Habits</h2>
        <span class="row">
          <span class="muted">${formatNumber(habitProgress(state.date, goals))}% done</span>
          <button class="secondary" data-action="openView" data-value="habits">Edit</button>
        </span>
      </div>
      ${habitChips(day, goals)}
    </section>`;
}

function chartMenu(hiddenIds) {
  const chips = CHARTS.map(
    ({ id, name }) => `
      <button class="chip" data-action="toggleChart" data-value="${id}"
        aria-pressed="${!hiddenIds.includes(id)}">${name}</button>`,
  );
  return `
    <section class="card stack">
      <p class="muted">Outlined charts are shown on the dashboard.</p>
      <div class="chips">${chips.join('')}</div>
    </section>`;
}

function chartGroups(hiddenIds) {
  const visibleCharts = CHARTS.filter((chart) => !hiddenIds.includes(chart.id));
  if (!visibleCharts.length) {
    return '<p class="empty">All charts are hidden. Use “Choose charts” to bring them back.</p>';
  }
  const groups = [...new Set(visibleCharts.map((chart) => chart.group))];
  return groups
    .map((group) => {
      const cards = visibleCharts
        .filter((chart) => chart.group === group)
        .map((chart) => chartCard(chart.id, { canHide: true }));
      return `
        <h3 class="group-title">${group}</h3>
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
    <div class="wide-columns">
      ${todayCard(day, goals)}
      ${calendar(goals)}
    </div>
    ${habitsCard(day, goals)}
    <div class="row spread">
      <h2>History</h2>
      <div class="row">
        ${rangePicker()}
        <button class="secondary" data-action="toggleChartMenu"
          aria-expanded="${state.isChartMenuOpen}">Choose charts</button>
      </div>
    </div>
    ${state.isChartMenuOpen ? chartMenu(hiddenIds) : ''}
    ${chartGroups(hiddenIds)}`;
}
