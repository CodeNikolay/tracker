/*
 * All history charts. To add one, append an entry to CHARTS.
 *
 * build(days) returns { subtitle } plus either
 *   plot   options for drawPlot()
 *   html   a finished chart, together with tableHead and tableRows
 */

const macroNames = () => MACROS.map((macro) => t(NUTRIENTS[macro].name));

/* ---------- Data for charts ---------- */

/** For map(), which also passes the index. */
const translated = (text) => t(text);

const dayPoint = (date) => ({ label: formatDate(date), title: formatDate(date, LONG_DATE) });

const pointValues = (points) =>
  points.map((point) => point.value).filter((value) => value != null);

function nutrientPoints(index, days) {
  return trackedDays(days).map((date) => {
    const day = dayEntry(date);
    return { ...dayPoint(date), value: day.foods?.length ? nutrientTotals(day)[index] : null };
  });
}

function averageSubtitle(points, goal, unit, decimals = 0) {
  const values = pointValues(points);
  if (!values.length) return t('Per day');
  return t('Average {mean} per day, goal {goal}', {
    mean: `${formatNumber(average(values), decimals)} ${unit}`,
    goal: formatNumber(goal, decimals),
  });
}

/** Number of weeks shown in charts with one bar per week. */
const weekCount = (days) => (days < 30 ? 4 : Math.ceil(days / 7));

function weeklyPoints(days, valueOfWeek) {
  const count = weekCount(days);
  const thisMonday = mondayOf(today());
  return Array.from({ length: count }, (_, index) => {
    const monday = addDays(thisMonday, (index - count + 1) * 7);
    return {
      label: formatDate(monday),
      title: t('Week of {date}', { date: formatDate(monday) }),
      value: valueOfWeek(weekOf(monday)),
    };
  });
}

/* ---------- Donuts that are also used outside the history ---------- */

function macroDonut(totals, goals) {
  const calories = caloriesByMacro(totals);
  const names = macroNames();
  return donut({
    parts: MACROS.map((macro, index) => ({
      label: names[index],
      value: calories[index],
      text: `${formatNumber(totals[macro])} / ${formatNumber(goals.nutrients[macro])} g`,
    })),
    colours: SHADES.main,
    centreValue: formatNumber(totals[CALORIES]),
    centreUnit: 'kcal',
    emptyText: t('Log a meal to see your macros.'),
  });
}

function mealDonut(calories, centreUnit) {
  return donut({
    parts: MEALS.map((name, meal) => ({
      label: t(name),
      value: calories[meal],
      text: `${formatNumber(calories[meal])} kcal`,
    })),
    colours: SHADES.meals,
    centreValue: formatNumber(sum(calories)),
    centreUnit,
    emptyText: t('Log a meal to see how your calories are spread.'),
  });
}

function studyDonut(categories) {
  const totalMinutes = sum(categories.map(([, minutes]) => minutes));
  return donut({
    parts: categories.map(([name, minutes]) => ({
      label: t(name),
      value: minutes,
      text: formatDuration(minutes),
    })),
    colours: SHADES.second,
    centreValue: formatNumber(totalMinutes / 60, 1),
    centreUnit: t('hours'),
  });
}

/* ---------- Nutrition ---------- */

function caloriesChart(days) {
  const goal = dailyGoals().nutrients[CALORIES];
  const points = trackedDays(days).map((date) => {
    const day = dayEntry(date);
    if (!day.foods?.length) return { ...dayPoint(date), value: null };
    const totals = nutrientTotals(day);
    return { ...dayPoint(date), value: totals[CALORIES], parts: caloriesByMacro(totals) };
  });
  return {
    subtitle: `${t('By macro.')} ${averageSubtitle(points, goal, 'kcal')}`,
    plot: { points, goal, unit: 'kcal', partNames: macroNames(), partColours: SHADES.main },
  };
}

function nutrientChart(index, plotOptions) {
  return (days) => {
    const goal = dailyGoals().nutrients[index];
    const points = nutrientPoints(index, days);
    const { unit } = NUTRIENTS[index];
    return {
      subtitle: averageSubtitle(points, goal, unit),
      plot: { points, goal, unit, ...plotOptions },
    };
  };
}

function macroSplitChart(days) {
  const totals = averageTotals(days);
  const calories = caloriesByMacro(totals);
  const allCalories = sum(calories) || 1;
  return {
    subtitle: t('Share of calories, daily average'),
    html: macroDonut(totals, dailyGoals()),
    tableHead: ['Macro', 'Amount', 'Share'].map(translated),
    tableRows: MACROS.map((macro, index) => [
      macroNames()[index],
      `${formatNumber(totals[macro])} g`,
      `${formatNumber((calories[index] / allCalories) * 100)}%`,
    ]),
  };
}

function mealsChart(days) {
  const dates = daysWithFood(days);
  const calories = caloriesByMeal(dates).map((value) => value / (dates.length || 1));
  const allCalories = sum(calories) || 1;
  return {
    subtitle: t('Share per meal, daily average'),
    html: mealDonut(calories, t('kcal per day')),
    tableHead: ['Meal', 'Amount', 'Share'].map(translated),
    tableRows: MEALS.map((name, meal) => [
      t(name),
      `${formatNumber(calories[meal])} kcal`,
      `${formatNumber((calories[meal] / allCalories) * 100)}%`,
    ]),
  };
}

function waterChart(days) {
  const goal = dailyGoals().water / 1000;
  const points = trackedDays(days).map((date) => {
    const { water } = dayEntry(date);
    return { ...dayPoint(date), value: water ? water / 1000 : null };
  });
  return {
    subtitle: averageSubtitle(points, goal, 'l', 1),
    plot: { points, goal, unit: 'l', colour: 'second', decimals: 2 },
  };
}

function micronutrientChart(days) {
  const hasEntries = daysWithFood(days).length > 0;
  const rows = hasEntries ? micronutrientCoverage(averageTotals(days), dailyGoals()) : [];
  return {
    subtitle: t('Average share of daily needs covered, lowest first'),
    html: barList(rows, 'third'),
    tableHead: ['Nutrient', 'Coverage'].map(translated),
    tableRows: rows.map((row) => [row.label, row.text]),
  };
}

/* ---------- Habits ---------- */

function habitProgressChart(days) {
  const goals = dailyGoals();
  const points = trackedDays(days).map((date) => ({
    ...dayPoint(date),
    value: habitProgress(date, goals),
  }));
  return {
    subtitle: t('Average {percent}% done', {
      percent: formatNumber(average(pointValues(points))),
    }),
    plot: { points, unit: '%', isLine: true, isPercent: true, colour: 'third' },
  };
}

function habitRateChart(days) {
  const goals = dailyGoals();
  const rows = settings().habits.map((habit) => {
    const dates = trackedDays(days).filter((date) => !habit.from || habit.from <= date);
    const doneCount = dates.filter((date) => isHabitDone(dayEntry(date), habit, goals)).length;
    const value = dates.length ? (doneCount / dates.length) * 100 : 0;
    return {
      label: t(habit.n),
      value,
      text: `${formatNumber(value)}%`,
      tooltip: `${t(habit.n)}\n${t('{count} of {total} days', {
        count: doneCount,
        total: dates.length,
      })}`,
    };
  });
  return {
    subtitle: t('Share of days on which you did it'),
    html: barList(rows, 'second'),
    tableHead: ['Habit', 'Rate'].map(translated),
    tableRows: rows.map((row) => [row.label, row.text]),
  };
}

/* ---------- Training and body ---------- */

function trainingVolumeChart(days) {
  const volumeOfWeek = (dates) => sum(dates.map((date) => trainingVolume(dayEntry(date))));
  return {
    subtitle: t('Weight moved per week, last {count} weeks', { count: weekCount(days) }),
    plot: { points: weeklyPoints(days, volumeOfWeek), unit: 'kg' },
  };
}

function muscleGroupChart(days) {
  const FULL_BAR = 20;
  const dates = trackedDays(days);
  const weeks = Math.max(1, dates.length / 7);
  const sets = dates.flatMap((date) => dayEntry(date).sets || []);
  const rows = MUSCLE_GROUPS.map((group) => {
    const value = sets.filter((set) => set.m === group).length / weeks;
    const text = formatNumber(value, 1);
    const tooltip = `${t(group)}\n${t('{count} sets per week', { count: text })}`;
    return { label: t(group), value, text, tooltip };
  });
  return {
    subtitle: t('Weekly average. Full bar = {count} sets', { count: FULL_BAR }),
    html: barList(rows, 'second', FULL_BAR),
    tableHead: ['Muscle group', 'Sets per week'].map(translated),
    tableRows: rows.map((row) => [row.label, row.text]),
  };
}

function strengthChart(days) {
  const exercise = state.strengthExercise || frequentExercises()[0];
  const points = trackedDays(Math.max(days, 30))
    .map((date) => {
      const sets = (dayEntry(date).sets || []).filter((set) => set.e === exercise);
      return { ...dayPoint(date), value: Math.max(...sets.map(estimatedMaximum)) };
    })
    .filter((point) => Number.isFinite(point.value));
  return {
    subtitle: `${exercise ? `${t(exercise)}: ` : ''}${t('estimated one-rep max')}`,
    plot: { points, unit: 'kg', isLine: true, startsAtLowest: true, decimals: 1 },
  };
}

function bodyWeightChart(days) {
  const points = trackedDays(days).map((date) => ({
    ...dayPoint(date),
    value: dayEntry(date).kg ?? null,
  }));
  const weights = pointValues(points);
  const change = weights.length > 1 ? weights.at(-1) - weights[0] : null;
  const sign = change >= 0 ? '+' : '−';
  return {
    subtitle:
      change === null
        ? t('Days weighed')
        : t('{change} kg in this period', {
            change: `${sign}${formatNumber(Math.abs(change), 1)}`,
          }),
    plot: {
      points,
      unit: 'kg',
      isLine: true,
      connectsGaps: true,
      startsAtLowest: true,
      decimals: 1,
      colour: 'second',
    },
  };
}

/* ---------- Study ---------- */

function studyTimeChart(days) {
  const dates = trackedDays(days);
  const names = studyByCategory(dates).map(([name]) => name);
  const partIndex = (category) =>
    names.includes(category) ? names.indexOf(category) : names.indexOf(REMAINING_CATEGORIES);

  const points = dates.map((date) => {
    const parts = names.map(() => 0);
    for (const entry of dayEntry(date).learn || []) parts[partIndex(entry.c)] += entry.min;
    return { ...dayPoint(date), value: sum(parts) || null, parts };
  });
  return {
    subtitle: t('By category, {time} in this period', {
      time: formatDuration(sum(pointValues(points))),
    }),
    plot: {
      points,
      unit: 'min',
      colour: 'second',
      partNames: names.map(translated),
      partColours: SHADES.second,
    },
  };
}

function studyCategoryChart(days) {
  const categories = studyByCategory(trackedDays(days));
  const totalMinutes = sum(categories.map(([, minutes]) => minutes));
  return {
    subtitle: t('Share of study time'),
    html: studyDonut(categories),
    tableHead: ['Category', 'Time', 'Share'].map(translated),
    tableRows: categories.map(([name, minutes]) => [
      t(name),
      formatDuration(minutes),
      `${formatNumber((minutes / totalMinutes) * 100)}%`,
    ]),
  };
}

/* ---------- Catalog ---------- */

/* The ids are saved in the settings when a chart is hidden, so they must stay the same. */
const CHARTS = [
  { id: 'kcal', group: 'Nutrition', name: 'Calories', build: caloriesChart },
  {
    id: 'prot',
    group: 'Nutrition',
    name: 'Protein',
    build: nutrientChart(PROTEIN, { isLine: true, colour: 'third' }),
  },
  { id: 'makro', group: 'Nutrition', name: 'Macro split', build: macroSplitChart },
  { id: 'meals', group: 'Nutrition', name: 'Calories by meal', build: mealsChart },
  { id: 'fib', group: 'Nutrition', name: 'Fibre', build: nutrientChart(FIBRE, { colour: 'second' }) },
  { id: 'water', group: 'Nutrition', name: 'Water', build: waterChart },
  { id: 'micro', group: 'Nutrition', name: 'Vitamins and minerals', build: micronutrientChart },
  { id: 'hday', group: 'Habits', name: 'Habit progress', build: habitProgressChart },
  { id: 'heach', group: 'Habits', name: 'Rate per habit', build: habitRateChart },
  { id: 'vol', group: 'Training and body', name: 'Training volume', build: trainingVolumeChart },
  { id: 'mus', group: 'Training and body', name: 'Sets per muscle group', build: muscleGroupChart },
  { id: 'str', group: 'Training and body', name: 'Strength progress', build: strengthChart },
  { id: 'kg', group: 'Training and body', name: 'Body weight', build: bodyWeightChart },
  { id: 'lday', group: 'Study', name: 'Study time', build: studyTimeChart },
  { id: 'lcat', group: 'Study', name: 'Study categories', build: studyCategoryChart },
];

/* ---------- Chart cards ---------- */

/* Plots need the width of their element, so they are drawn after the page has been filled. */
let pendingPlots = [];

function plotPlaceholder(id, plot) {
  pendingPlots.push({ id, plot });
  return `<div class="plot" id="plot-${id}"></div>`;
}

function drawPendingPlots() {
  for (const { id, plot } of pendingPlots) {
    const element = find(`#plot-${id}`);
    if (element) drawPlot(element, plot);
  }
}

function chartTable(chart) {
  const { plot } = chart;
  const head = chart.tableHead || [t('Date'), plot.unit];
  const rows =
    chart.tableRows ||
    plot.points
      .filter((point) => point.value != null)
      .map((point) => [point.title, formatNumber(point.value, plot.decimals)])
      .reverse();
  const cells = (tag, values) =>
    values.map((value) => `<${tag}>${escapeHtml(value)}</${tag}>`).join('');
  return `
    <div class="table-scroll">
      <table>
        <thead><tr>${cells('th', head)}</tr></thead>
        <tbody>${rows.map((row) => `<tr>${cells('td', row)}</tr>`).join('')}</tbody>
      </table>
    </div>`;
}

function chartBody(id, name, chart) {
  if (!chart.plot) return chart.html;
  const { partNames, partColours } = chart.plot;
  const legend = partNames?.length ? chartLegend(partNames, partColours) : '';
  return plotPlaceholder(id, { ...chart.plot, name }) + legend;
}

function chartCard(id, { canHide = false } = {}) {
  const { name: chartName, build } = CHARTS.find((entry) => entry.id === id);
  const name = t(chartName);
  const chart = build(state.range);
  const isTable = Boolean(state.tables[id]);
  const toggleLabel = t(isTable ? 'Show chart' : 'Show table');
  const hideButton = `
    <button class="icon-button" data-action="toggleChart" data-value="${id}"
      aria-label="${t('Hide {name}', { name })}" title="${t('Hide')}">${icon('hide')}</button>`;
  return `
    <section class="card chart-card">
      <header>
        <div>
          <h3>${name}</h3>
          <p>${escapeHtml(chart.subtitle)}</p>
        </div>
        <div class="chart-buttons">
          <button class="icon-button" data-action="toggleTable" data-value="${id}"
            aria-pressed="${isTable}" aria-label="${name}: ${toggleLabel}"
            title="${toggleLabel}">${icon('table')}</button>
          ${canHide ? hideButton : ''}
        </div>
      </header>
      ${isTable ? chartTable(chart) : chartBody(id, name, chart)}
    </section>`;
}
