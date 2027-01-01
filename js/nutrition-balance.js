/*
 * Balance of the nutrition over several days, weeks and months, and what to eat next.
 *
 * All values are averages of the days with logged meals, in percent of the daily goal. Today is left
 * out, because it is not over yet.
 */

/* Moving averages, in days */
const BALANCE_PERIODS = [7, 30, 90];
const MIN_DAYS_FOR_AVERAGE = 3;

const ON_TARGET_TOLERANCE = 10; // percent of the goal
const STEADY_CHANGE = 5; // smaller changes are no trend

/* Everything in the trends: energy and macros, sodium, vitamins and minerals */
const BALANCE_NUTRIENTS = [...MAIN_NUTRIENTS, SODIUM, ...MICRONUTRIENTS];

/* ---------- Averages ---------- */

/** The last `count` days before today that have meals. */
const pastFoodDays = (count) =>
  daysWithFood(count + 1)
    .filter((date) => date < today())
    .slice(-count);

function averageCoverage(dates, goals) {
  const totals = dates.map((date) => nutrientTotals(dayEntry(date)));
  return goals.nutrients.map((goal, index) => {
    const mean = average(totals.map((day) => day[index]));
    return (mean / goal) * 100;
  });
}

/**
 * The moving averages as { days, coverage }. `coverage` is null as long as there are too few
 * entries, or none that are older than those of the shorter period.
 */
function movingAverages(goals) {
  let shorterCount = MIN_DAYS_FOR_AVERAGE - 1;
  return BALANCE_PERIODS.map((days) => {
    const dates = pastFoodDays(days);
    const hasEnough = dates.length > shorterCount;
    shorterCount = Math.max(shorterCount, dates.length);
    return { days, coverage: hasEnough ? averageCoverage(dates, goals) : null };
  });
}

/* ---------- Trends ---------- */

/** How far a value is from its target, in percent of the goal. */
function distanceFromTarget(nutrient, percent) {
  if (nutrient === SODIUM) return Math.max(0, percent - 100); // a limit
  const hasRange = [CALORIES, CARBOHYDRATES, FAT].includes(nutrient);
  return hasRange ? Math.abs(percent - 100) : Math.max(0, 100 - percent);
}

const isOnTarget = (nutrient, percent) =>
  distanceFromTarget(nutrient, percent) <= ON_TARGET_TOLERANCE;

/**
 * Compares a shorter average with the next longer one. `tone` is good if the value has come closer
 * to its target, bad if it has moved away, and steady otherwise.
 */
function nutrientTrend(nutrient, shorter, longer) {
  const change = shorter - longer;
  const improvement = distanceFromTarget(nutrient, longer) - distanceFromTarget(nutrient, shorter);
  if (Math.abs(change) < STEADY_CHANGE)
    return { direction: 'steady', tone: 'steady', improvement: 0 };

  let tone = 'steady';
  if (improvement >= STEADY_CHANGE) tone = 'good';
  if (improvement <= -STEADY_CHANGE) tone = 'bad';
  return { direction: change > 0 ? 'up' : 'down', tone, improvement };
}

/* ---------- What to eat next ---------- */

const RECENT_DAYS = 4; // the last logged days ...
const RECENT_PERIOD = 7; // ... of the last week
const MIN_RECENT_DAYS = 2;

const RECOMMENDATION_COUNT = 4;
const SMALLEST_GAP = 0.1; // share of the goal
const SMALLEST_REASON = 0.08;
const KNOWN_FOOD_BONUS = 1.2; // what somebody already eats is easier to follow

/* Averages above these percentages lead to advice on what to eat less of */
const TOO_MUCH = { [CALORIES]: 110, [FAT]: 125, [SODIUM]: 100 };

const recentFoodDays = () => pastFoodDays(RECENT_PERIOD).slice(-RECENT_DAYS);

/** What is missing on average, as nutrient -> share of the goal. */
function nutrientGaps(coverage) {
  const gaps = new Map();
  for (const nutrient of [PROTEIN, FIBRE, ...MICRONUTRIENTS]) {
    const gap = 1 - coverage[nutrient] / 100;
    if (gap >= SMALLEST_GAP) gaps.set(nutrient, gap);
  }
  return gaps;
}

/** What a usual serving adds to the missing nutrients, largest share first. */
function gapsFilledBy(food, gaps, goals) {
  return [...gaps]
    .map(([nutrient, gap]) => {
      const share = (food.v[nutrient] * food.p) / 100 / goals.nutrients[nutrient];
      return { nutrient, share, filled: Math.min(share, gap) };
    })
    .filter(({ share }) => share >= SMALLEST_REASON)
    .sort((a, b) => b.filled - a.filled);
}

/**
 * Foods that together fill the gaps best. After each choice only what is still missing counts, so
 * the next food brings something else.
 */
function recommendedFoods(coverage, goals) {
  const gaps = nutrientGaps(coverage);
  const knownFoods = new Set(eatenFoods(60).map(({ n }) => foodKey(n)));

  const score = (food) => {
    const benefit = sum(gapsFilledBy(food, gaps, goals).map(({ filled }) => filled));
    const burden = Object.entries(TOO_MUCH).map(([nutrient, limit]) => {
      const isTooMuch = coverage[nutrient] > limit;
      return isTooMuch ? (food.v[nutrient] * food.p) / 100 / goals.nutrients[nutrient] : 0;
    });
    return benefit * (knownFoods.has(foodKey(food.n)) ? KNOWN_FOOD_BONUS : 1) - sum(burden);
  };

  const recommendations = [];
  const candidates = new Set(FOODS.filter((food) => food.isHealthy));
  while (recommendations.length < RECOMMENDATION_COUNT && gaps.size) {
    const scores = [...candidates].map((food) => ({ food, points: score(food) }));
    const best = scores.reduce((a, b) => (b.points > a.points ? b : a));
    if (best.points < SMALLEST_REASON) break;
    candidates.delete(best.food);

    const reasons = gapsFilledBy(best.food, gaps, goals);
    recommendations.push({ food: best.food, reasons: reasons.slice(0, 3) });
    for (const { nutrient, filled } of reasons) {
      const rest = gaps.get(nutrient) - filled;
      if (rest < SMALLEST_GAP) gaps.delete(nutrient);
      else gaps.set(nutrient, rest);
    }
  }
  return recommendations;
}

/** What was too much, with the two foods that it mostly came from. */
function excesses(coverage, dates) {
  return Object.keys(TOO_MUCH)
    .map(Number)
    .filter((nutrient) => coverage[nutrient] > TOO_MUCH[nutrient])
    .map((nutrient) => {
      const amounts = new Map();
      for (const { n, g, v } of dates.flatMap((date) => dayEntry(date).foods)) {
        amounts.set(n, (amounts.get(n) ?? 0) + (v[nutrient] * g) / 100);
      }
      const sources = [...amounts].sort((a, b) => b[1] - a[1]).slice(0, 2);
      return { nutrient, percent: coverage[nutrient], sources: sources.map(([name]) => name) };
    });
}
