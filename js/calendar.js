/* Month calendar on the dashboard. The colour of a day shows how many habits were done. */

const HABIT_COLOURS = [
  { from: 80, background: '#ea7b45', text: '#1a0f0a' },
  { from: 60, background: '#b35a2e', text: '#ffffff' },
  { from: 40, background: '#7d4326', text: '#ffffff' },
  { from: 1, background: '#4a2f21', text: '#f3efe8' },
  { from: 0, background: '#282623', text: '#f3efe8' },
];

const habitColour = (percent) =>
  HABIT_COLOURS.find((colour) => percent >= colour.from) || HABIT_COLOURS.at(-1);

function calendarDay(date, number, goals) {
  const isSelected = date === state.date ? ' class="selected"' : '';
  if (date > today()) return `<button disabled${isSelected}>${number}</button>`;

  const percent = date >= firstDate() ? habitProgress(date, goals) : 0;
  const colour = habitColour(percent);
  const isTrainingDay = hasTraining(dayEntry(date));
  const summary = `${formatNumber(percent)}% Habits`;
  const shortDate = formatDate(date, { weekday: 'short', day: 'numeric', month: 'long' });
  const longDate = formatDate(date, { day: 'numeric', month: 'long' });
  return `
    <button${isSelected} data-action="selectDate" data-value="${date}"
      style="background: ${colour.background}; color: ${colour.text}"
      data-tooltip="${shortDate}\n${summary}${isTrainingDay ? '\nTraining' : ''}"
      aria-label="${longDate}, ${summary}${isTrainingDay ? ', Training' : ''}"
    >${number}${isTrainingDay ? '<b></b>' : ''}</button>`;
}

function calendar(goals) {
  const [year, month] = state.month.split('-').map(Number);
  const dayCount = new Date(year, month, 0).getDate();
  const emptyCells = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const title = new Date(year, month - 1).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const days = Array.from({ length: dayCount }, (_, index) =>
    calendarDay(`${state.month}-${twoDigits(index + 1)}`, index + 1, goals),
  );
  const scale = [...HABIT_COLOURS]
    .reverse()
    .map((colour) => `<i style="background: ${colour.background}"></i>`);

  return `
    <section class="card stack">
      <div class="row spread nowrap">
        <h2>${title}</h2>
        <div class="row nowrap tight">
          <button class="icon-button" data-action="moveMonth" data-value="-1"
            aria-label="Previous month">${icon('left')}</button>
          <button class="icon-button" data-action="moveMonth" data-value="1"
            aria-label="Next month">${icon('right')}</button>
        </div>
      </div>
      <div class="calendar">
        ${weekdays.map((name) => `<small>${name}</small>`).join('')}
        ${'<span></span>'.repeat(emptyCells)}
        ${days.join('')}
      </div>
      <div class="legend">
        <span>Habits: 0%</span>
        <span class="calendar-scale">${scale.join('')}</span>
        <span>100%</span>
        <span><i class="training-dot"></i>Training</span>
      </div>
    </section>`;
}
