/*
 * Nutrition, from top to bottom: logging meals, daily goals, the charts of the selected day,
 * suggestions and the history. The dialogs for logging are in meal-dialog.js.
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
      <div class="row">
        <button class="secondary" data-action="openOwnFood">${t('Create your own food')}</button>
        <button class="secondary" data-action="copyPreviousDay">${t('Copy previous day')}</button>
      </div>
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
      <small>
        ${t('Nutrition values are approximations per 100 g. The body also makes vitamin D from sunlight. Not a substitute for medical advice.')}
      </small>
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
    <div class="row spread">
      <h2>${t('History')}</h2>
      ${rangePicker()}
    </div>
    <div class="columns">${NUTRITION_HISTORY.map((id) => chartCard(id)).join('')}</div>`;
}
