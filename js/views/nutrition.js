/*
 * Nutrition, from top to bottom: logging meals, daily goals, the charts of the selected day,
 * suggestions, the balance over several weeks and the history. The dialogs for logging are in meal-dialog.js.
 */

const NUTRITION_HISTORY = ['kcal', 'makro', 'prot', 'fib', 'meals', 'water', 'micro'];

/** Nutrients below this share of the goal lead to a suggestion. */
const LOW_COVERAGE = 70;
const SUGGESTION_COUNT = 3;

/* ---------- Selected day ---------- */

function goalsCard(totals, goals) {
  const meters = MAIN_NUTRIENTS.map((index) => nutrientMeter(index, totals, goals));
  return `<section class="card"><div class="field-grid">${meters.join('')}</div></section>`;
}

function dayChartCard(title, subtitle, content) {
  return `
    <section class="card chart-card">
      <div>
        <h2>${title}</h2>
        <p class="muted">${subtitle}</p>
      </div>
      ${content}
    </section>`;
}

function micronutrientCard(day, totals, goals) {
  const sodium = totals[SODIUM];
  const sodiumLimit = goals.nutrients[SODIUM];
  const coverage = day.foods?.length
    ? barList(micronutrientCoverage(totals, goals), 'third')
    : `<p class="empty">${t('Log a meal to see your coverage.')}</p>`;
  const sodiumText = t('Sodium: {amount} mg, at most {limit} mg', {
    amount: formatNumber(sodium),
    limit: formatNumber(sodiumLimit),
  });
  const content = `
    ${coverage}
    <small>${sodiumText} ${sodium > sodiumLimit ? t('(exceeded)') : ''}</small>`;
  return dayChartCard(
    t('Vitamins and minerals'),
    t('Coverage on the selected day, lowest first'),
    content,
  );
}

/* ---------- Logging meals ---------- */

/** One meal of the day as a button that opens it, see meal-dialog.js. */
function mealTile(day, name, meal) {
  const foods = foodsOfMeal(day, meal);
  const calories = formatNumber(sum(foods.map(foodCalories)));
  const summary = foods.map((food) => escapeHtml(t(food.n))).join(', ');
  return `
    <button class="meal-tile" data-action="openMeal" data-value="${meal}">
      <span class="row spread nowrap">
        <strong>${t(name)}</strong>
        ${foods.length ? `<span>${calories} kcal</span>` : icon('plus')}
      </span>
      <small>${summary || t('Nothing logged yet')}</small>
    </button>`;
}

function mealsCard(day, goals) {
  return `
    <section class="card stack" id="meals">
      <h2>${t('Log a meal')}</h2>
      <div class="meal-tiles">${MEALS.map((name, meal) => mealTile(day, name, meal)).join('')}</div>
      <div class="card-section">${waterControl(day, goals)}</div>
    </section>`;
}

/* ---------- Suggestions ---------- */

/** The built-in foods with the most of a nutrient per usual serving. */
function bestSources(nutrient) {
  return FOODS.filter((food) => food.isHealthy)
    .map((food) => ({ food, amount: (food.v[nutrient] * food.p) / 100 }))
    .filter(({ amount }) => amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3)
    .map(({ food }) => `${escapeHtml(t(food.n))} (${food.p} g)`)
    .join(', ');
}

function lowNutrients(totals, goals) {
  const isFibreLow = totals[FIBRE] < goals.nutrients[FIBRE] * (LOW_COVERAGE / 100);
  const lowMicronutrients = micronutrientCoverage(totals, goals)
    .filter((row) => row.value < LOW_COVERAGE)
    .map((row) => row.nutrient);
  return [...(isFibreLow ? [FIBRE] : []), ...lowMicronutrients].slice(0, SUGGESTION_COUNT);
}

function suggestion(title, text) {
  return `<div><h3>${title}</h3><p class="muted">${text}</p></div>`;
}

function suggestionsCard(day, totals, goals) {
  const hasFood = Boolean(day.foods?.length);
  const nutrients = hasFood ? lowNutrients(totals, goals) : [];
  const suggestions = nutrients.map((index) => {
    const percent = (totals[index] / goals.nutrients[index]) * 100;
    return suggestion(`${t(NUTRIENTS[index].name)}: ${formatNumber(percent)}%`, bestSources(index));
  });

  const missingProtein = goals.nutrients[PROTEIN] - totals[PROTEIN];
  if (missingProtein > 0) {
    const perMeal = formatNumber(goals.profile.kg * 0.4);
    suggestions.push(
      suggestion(
        t('{amount} g protein to go', { amount: formatNumber(missingProtein) }),
        t('For muscle growth, best spread over several meals of about {amount} g each.', {
          amount: perMeal,
        }),
      ),
    );
  }

  let message = '';
  if (!hasFood) message = t('Suggestions appear as soon as something is logged.');
  else if (!nutrients.length) {
    message = t('All values are at {percent}% or more.', { percent: LOW_COVERAGE });
  }
  return `
    <section class="card stack">
      <h2>${t('What still helps today')}</h2>
      ${message ? `<p class="muted">${message}</p>` : ''}
      <div class="suggestions">${suggestions.join('')}</div>
      ${explanation('explain-today', [
        t('This card only looks at the meals of the selected day.'),
        t(
          'It lists fibre, vitamins and minerals that are below {percent}% of your daily goal: at most {count}, fibre first and then the lowest value.',
          { percent: LOW_COVERAGE, count: SUGGESTION_COUNT },
        ),
        t('Next to each one are the three built-in foods with the most of it in a usual serving.'),
        t('Below that is the protein that is still missing, if any.'),
        t('Your goals come from your profile and general reference values for adults.'),
      ])}
      <small>
        ${t('Nutrition values are approximations per 100 g. The body also makes vitamin D from sunlight. Not a substitute for medical advice.')}
      </small>
    </section>`;
}

/** `id` keeps the section open when the page is drawn again. */
function explanation(id, sentences) {
  return `
    <details id="${id}">
      <summary>${t('How does this work?')}</summary>
      <ul>${sentences.map((sentence) => `<li>${sentence}</li>`).join('')}</ul>
    </details>`;
}

/* ---------- Balance over several days ---------- */

/* Calculated in js/nutrition-balance.js */

const nutrientName = (index) => t(NUTRIENTS[index].name);

function recommendation({ food, reasons }) {
  const text = reasons
    .map(({ nutrient, share }) => `${nutrientName(nutrient)} +${formatNumber(share * 100)}%`)
    .join(', ');
  return suggestion(`${escapeHtml(t(food.n))} (${food.p} g)`, text);
}

function excess({ nutrient, percent, sources }) {
  const title = t('Less {name}', { name: nutrientName(nutrient) });
  const text = t('{percent}% of your goal, mostly from {foods}', {
    percent: formatNumber(percent),
    foods: sources.map((name) => escapeHtml(t(name))).join(', '),
  });
  return suggestion(title, text);
}

function recommendationsCard(goals) {
  const dates = recentFoodDays();
  const hasEnough = dates.length >= MIN_RECENT_DAYS;
  const coverage = hasEnough ? averageCoverage(dates, goals) : [];
  const suggestions = hasEnough
    ? [
        ...recommendedFoods(coverage, goals).map(recommendation),
        ...excesses(coverage, dates).map(excess),
      ]
    : [];

  let message = t('Based on your last {count} logged days, without today', { count: dates.length });
  if (!hasEnough) {
    message = t('Recommendations appear after {count} days with meals.', {
      count: MIN_RECENT_DAYS,
    });
  } else if (!suggestions.length) {
    message = t('Your last days were balanced. Keep it up.');
  }
  return `
    <section class="card stack" id="recommendations">
      <div>
        <h2>${t('What to eat in the next days')}</h2>
        <p class="muted">${message}</p>
      </div>
      <div class="suggestions">${suggestions.join('')}</div>
      ${explanation('explain-recommendations', [
        t('The average of these days shows what is missing: protein, fibre, vitamins or minerals.'),
        t(
          'The foods are chosen so that together they fill these gaps. The percentages are the share of your daily goal in one serving.',
        ),
        t('Foods that you already eat are preferred.'),
        t('“Less” appears when calories, fat or sodium were too high on average.'),
        t(
          'Products from a barcode often come without vitamins and minerals. These can then look lower than they are.',
        ),
      ])}
    </section>`;
}

/* ---------- Trends ---------- */

const TREND_ARROWS = { up: '↑', down: '↓', steady: '→' };
const TREND_NAMES = { good: 'closer to the goal', bad: 'further from the goal', steady: 'steady' };

function trendArrow({ direction, tone }) {
  const name = t(TREND_NAMES[tone]);
  return `<span class="trend ${tone}" role="img" aria-label="${name}" title="${name}">${TREND_ARROWS[direction]}</span>`;
}

/* Far above the goal the exact number says nothing more */
const HIGHEST_SHOWN = 300;

const coverageText = (percent) =>
  percent > HIGHEST_SHOWN ? `>${HIGHEST_SHOWN}%` : `${formatNumber(percent)}%`;

function trendRow(nutrient, averages) {
  const cells = averages.map(({ coverage }, index) => {
    if (!coverage) return '<td class="muted">–</td>';
    const longer = averages[index + 1]?.coverage;
    const trend = longer && nutrientTrend(nutrient, coverage[nutrient], longer[nutrient]);
    return `<td>${coverageText(coverage[nutrient])}${trend ? trendArrow(trend) : ''}</td>`;
  });
  return `<tr><th scope="row">${nutrientName(nutrient)}</th>${cells.join('')}</tr>`;
}

function trendTable(nutrients, averages) {
  const heads = averages.map(({ days }) => `<th scope="col">${plural(days, 'day', 'days')}</th>`);
  return `
    <table class="trends">
      <thead><tr><th scope="col">${t('Average of')}</th>${heads.join('')}</tr></thead>
      <tbody>${nutrients.map((nutrient) => trendRow(nutrient, averages)).join('')}</tbody>
    </table>`;
}

/** One sentence for each period, and what has changed in the last week. */
function trendSummary([week, month, quarter]) {
  const onTarget = ({ coverage }) =>
    BALANCE_NUTRIENTS.filter((nutrient) => isOnTarget(nutrient, coverage[nutrient])).length;
  const periodText = (text, period) =>
    period.coverage ? t(text, { count: onTarget(period), total: BALANCE_NUTRIENTS.length }) : '';
  const sentences = [
    periodText('Over the last 7 days, {count} of {total} values are on target.', week),
    periodText('Over 30 days it is {count}.', month),
    periodText('Over 90 days it is {count}.', quarter),
  ];

  let changes = '';
  if (week.coverage && month.coverage) {
    const trends = BALANCE_NUTRIENTS.map((nutrient) => ({
      nutrient,
      ...nutrientTrend(nutrient, week.coverage[nutrient], month.coverage[nutrient]),
    })).sort((a, b) => Math.abs(b.improvement) - Math.abs(a.improvement));
    const names = (tone) =>
      trends
        .filter((trend) => trend.tone === tone)
        .slice(0, 3)
        .map(({ nutrient }) => nutrientName(nutrient))
        .join(', ');
    const line = (tone, arrow, label) =>
      names(tone)
        ? `<li><span class="trend ${tone}">${arrow}</span> ${t(label)}: ${names(tone)}</li>`
        : '';
    changes =
      line('good', '✓', 'Closer to your goals') + line('bad', '!', 'Further from your goals');
  }
  return `
    <p>${sentences.filter(Boolean).join(' ')}</p>
    ${changes ? `<ul class="trend-changes">${changes}</ul>` : ''}`;
}

function trendsCard(goals) {
  const averages = movingAverages(goals);
  const hasTrends = averages[0].coverage || averages[1].coverage;
  const half = Math.ceil(BALANCE_NUTRIENTS.length / 2);
  const content = hasTrends
    ? `
      ${trendSummary(averages)}
      <div class="trend-tables">
        ${trendTable(BALANCE_NUTRIENTS.slice(0, half), averages)}
        ${trendTable(BALANCE_NUTRIENTS.slice(half), averages)}
      </div>`
    : `<p class="empty">${t('Trends appear after {count} days with meals.', { count: MIN_DAYS_FOR_AVERAGE })}</p>`;
  return `
    <section class="card stack" id="trends">
      <div>
        <h2>${t('Trends')}</h2>
        <p class="muted">${t('Average share of your daily goal, without today')}</p>
      </div>
      ${content}
      ${explanation('explain-trends', [
        t(
          'Each arrow compares an average with the next longer one: the week with the month, and the month with three months.',
        ),
        t(
          'Green means closer to your goal, red means further away. A grey arrow means little change, or that the goal is reached either way.',
        ),
        t(
          'Calories, carbohydrates and fat should be close to 100%. Sodium should stay below 100%. Everything else should reach 100%.',
        ),
      ])}
    </section>`;
}

/* ---------- Page ---------- */

function nutritionView() {
  const day = dayEntry(state.date);
  const goals = dailyGoals();
  const totals = nutrientTotals(day);
  const mealCalories = caloriesByMeal([state.date]);
  return `
    ${pageHeader(t('Nutrition'))}
    ${mealsCard(day, goals)}
    ${goalsCard(totals, goals)}
    <div class="columns">
      ${dayChartCard(
        t('Macros'),
        t('Share of calories on the selected day'),
        macroDonut(totals, goals),
      )}
      ${dayChartCard(
        t('Calories by meal'),
        t('On the selected day'),
        mealDonut(mealCalories, 'kcal'),
      )}
    </div>
    ${micronutrientCard(day, totals, goals)}
    ${suggestionsCard(day, totals, goals)}
    <h2>${t('Balance over weeks and months')}</h2>
    ${recommendationsCard(goals)}
    ${trendsCard(goals)}
    <div class="row spread">
      <h2>${t('History')}</h2>
      ${rangePicker()}
    </div>
    <div class="columns">${NUTRITION_HISTORY.map((id) => chartCard(id)).join('')}</div>`;
}
