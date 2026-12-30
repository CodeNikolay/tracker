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
