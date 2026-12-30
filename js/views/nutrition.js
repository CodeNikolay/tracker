/*
 * Nutrition, from top to bottom: daily goals, the charts of the selected day, logging meals,
 * suggestions and the history.
 */

const NUTRITION_HISTORY = ['kcal', 'makro', 'prot', 'fib', 'meals', 'water', 'micro'];

/** Nutrients below this share of the goal lead to a suggestion. */
const LOW_COVERAGE = 70;
const SUGGESTION_COUNT = 3;

const selectedMeal = () => state.meal ?? currentMeal();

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

function loggedFood(food) {
  const id = escapeHtml(food.id);
  const name = escapeHtml(t(food.n));
  return `
    <div class="entry">
      <span>${name}<br /><small>${formatNumber(foodCalories(food))} kcal</small></span>
      <span class="row nowrap">
        <input id="grams-${id}" data-change="foodAmount" data-value="${id}"
          value="${editableNumber(food.g)}" inputmode="decimal"
          aria-label="${t('Grams of {name}', { name })}" />
        <small>g</small>
      </span>
      ${deleteButton('deleteFood', food.id, t(food.n))}
    </div>`;
}

/** One meal of the day. The selected one shows its entries, the others a summary. */
function mealSection(day, name, meal) {
  const foods = foodsOfMeal(day, meal);
  const isSelected = meal === selectedMeal();
  const calories = foods.length ? `${formatNumber(sum(foods.map(foodCalories)))} kcal` : '';
  const summary = foods
    .map((food) => `${escapeHtml(t(food.n))} ${formatNumber(food.g)} g`)
    .join(', ');
  const entries = isSelected ? foods.map(loggedFood).join('') : '';
  return `
    <div class="meal">
      <button class="meal-button" data-action="selectMeal" data-value="${meal}"
        aria-pressed="${isSelected}" aria-label="${t('Log {meal}', { meal: inSentence(name) })}">
        <span>
          <strong>${t(name)}</strong> <span class="muted">${calories}</span>
          ${isSelected && foods.length ? '' : `<small>${summary || t('Nothing logged yet')}</small>`}
        </span>
        ${isSelected ? '' : icon('plus')}
      </button>
      ${entries}
    </div>`;
}

function mealsCard(day, goals) {
  return `
    <section class="card stack" id="meals">
      <div class="row spread">
        <h2>${t('Meals')}</h2>
        <button class="secondary" data-action="copyPreviousDay">
          ${t('Copy previous day')}
        </button>
      </div>
      <div class="wide-columns">
        <div>${MEALS.map((name, meal) => mealSection(day, name, meal)).join('')}</div>
        ${foodPicker()}
      </div>
      <div class="card-section">${waterControl(day, goals)}</div>
    </section>`;
}

function foodPicker() {
  return `
    <div class="stack" id="food-picker">
      <h3>${t('Add to {meal}', { meal: inSentence(MEALS[selectedMeal()]) })}</h3>
      <input ${fieldAttributes('food-search')} type="search"
        placeholder="${t('Search foods')}" aria-label="${t('Search foods')}" autocomplete="off" />
      <div id="food-results">${foodResults()}</div>
      ${ownFoodForm()}
    </div>`;
}

/** Matches for the search text, or the foods used most often in the last three weeks. */
function matchingFoods() {
  const query = (state.fields['food-search'] || '').toLowerCase().trim();
  if (query) {
    return allFoods()
      .filter((food) => `${food.n}\n${t(food.n)}`.toLowerCase().includes(query))
      .slice(0, 8);
  }
  const useCount = {};
  for (const date of trackedDays(21)) {
    for (const food of dayEntry(date).foods || []) useCount[food.n] = (useCount[food.n] || 0) + 1;
  }
  return allFoods()
    .sort((a, b) => (useCount[b.n] || 0) - (useCount[a.n] || 0))
    .slice(0, 6);
}

function foodResults() {
  const foods = matchingFoods();
  if (!foods.length) {
    return `<p class="empty">${t('Not found. Create it below as your own food.')}</p>`;
  }
  return foods.map(foodResult).join('');
}

function foodResult(food) {
  const isPicked = state.pickedFood?.n === food.n;
  const calories = formatNumber(food.v[CALORIES]);
  const amountForm = `
    <div class="amount-form">
      <input ${fieldAttributes('food-amount', food.p)} inputmode="decimal" autocomplete="off"
        data-enter="addFood" aria-label="${t('Amount in grams')}" />
      <span>${t('grams')}</span>
      <button class="primary" data-action="addFood">${t('Add')}</button>
    </div>`;
  return `
    <button class="food-result" data-action="pickFood" data-value="${escapeHtml(food.n)}"
      aria-pressed="${isPicked}">
      <span>${escapeHtml(t(food.n))}</span>
      <span class="muted">${t('{calories} kcal per 100 g', { calories })}</span>
    </button>
    ${isPicked ? amountForm : ''}`;
}

function ownFoodForm() {
  const nutrientField = ({ name, unit }, index) =>
    numberField({ id: `own-food-${index}`, label: `${t(name)} (${unit})` });
  const fields = NUTRIENTS.map(nutrientField);
  return `
    <details ${state.fields['own-food-name'] ? 'open' : ''}>
      <summary>${t('Create your own food')}</summary>
      <div class="stack">
        ${textField({ id: 'own-food-name', label: t('Name') })}
        <small>${t('Values per 100 g, as on the package')}</small>
        <div class="field-grid">${fields.slice(0, MAIN_NUTRIENTS.length).join('')}</div>
        <details>
          <summary>${t('Vitamins and minerals (optional)')}</summary>
          <div class="field-grid">${fields.slice(MAIN_NUTRIENTS.length).join('')}</div>
        </details>
        <button class="secondary" data-action="createFood">
          ${t('Save and select')}
        </button>
      </div>
    </details>`;
}

/* ---------- Suggestions ---------- */

/** The built-in foods with the most of a nutrient per usual serving. */
function bestSources(nutrient) {
  return FOODS.map((food) => ({ food, amount: (food.v[nutrient] * food.p) / 100 }))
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
    ${mealsCard(day, goals)}
    ${suggestionsCard(day, totals, goals)}
    <div class="row spread">
      <h2>${t('History')}</h2>
      ${rangePicker()}
    </div>
    <div class="columns">${NUTRITION_HISTORY.map((id) => chartCard(id)).join('')}</div>`;
}
