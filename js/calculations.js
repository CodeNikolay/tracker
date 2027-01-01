/* Everything that is derived from the saved entries. */

const DEFAULT_PROFILE = { s: 'm', age: 26, cm: 180, kg: 76, act: 1.55, z: 'gain' };
const CALORIE_ADJUSTMENT = { gain: 300, keep: 0, cut: -400 };
const DEFAULT_WATER_GOAL = 2500;
const DEFAULT_FIBRE_GOAL = 30;

/* ---------- Goals ---------- */

/** Daily goals: `nutrients` in the order of NUTRIENTS, `water` in ml. Own goals win over calculated ones. */
function dailyGoals() {
  const { p: savedProfile, g: ownGoals = [], water } = settings();
  const profile = { ...DEFAULT_PROFILE, ...savedProfile };

  // Basal metabolic rate after Mifflin-St Jeor
  const basalRate =
    10 * profile.kg + 6.25 * profile.cm - 5 * profile.age + (profile.s === 'w' ? -161 : 5);
  const energyNeed = basalRate * profile.act + CALORIE_ADJUSTMENT[profile.z];

  const calories = ownGoals[CALORIES] || Math.round(energyNeed / 10) * 10;
  const protein = ownGoals[PROTEIN] || Math.round(profile.kg * (profile.z === 'cut' ? 2 : 1.8));
  const fat = ownGoals[FAT] || Math.round((calories * 0.28) / 9);
  const caloriesLeft = calories - protein * 4 - fat * 9;
  const carbohydrates = ownGoals[CARBOHYDRATES] || Math.max(0, Math.round(caloriesLeft / 4));
  const fibre = ownGoals[FIBRE] || DEFAULT_FIBRE_GOAL;
  const vitaminsAndMinerals = REFERENCE_VALUES[profile.s].map(
    (value, index) => ownGoals[index + 5] || value,
  );

  return {
    nutrients: [calories, protein, carbohydrates, fat, fibre, ...vitaminsAndMinerals],
    water: water || DEFAULT_WATER_GOAL,
    profile,
  };
}

/* ---------- Nutrition ---------- */

const foodCalories = (food) => (food.v[CALORIES] * food.g) / 100;

function nutrientTotals(day) {
  const totals = Array(NUTRIENTS.length).fill(0);
  for (const food of day.foods || []) {
    food.v.forEach((value, index) => {
      totals[index] += (value * food.g) / 100;
    });
  }
  return totals;
}

/** Calories per macro, scaled so that they add up to the logged calories. */
function caloriesByMacro(totals) {
  const calories = MACROS.map((macro) => totals[macro] * CALORIES_PER_GRAM[macro]);
  const allCalories = sum(calories);
  return calories.map((value) => (allCalories ? (value / allCalories) * totals[CALORIES] : 0));
}

function caloriesByMeal(dates) {
  return MEALS.map((_, meal) =>
    sum(dates.map((date) => sum(foodsOfMeal(dayEntry(date), meal).map(foodCalories)))),
  );
}

const foodsOfMeal = (day, meal) => (day.foods || []).filter((food) => food.m === meal);

/** Coverage of vitamins and minerals in percent of the goal, lowest first. */
function micronutrientCoverage(totals, goals) {
  return MICRONUTRIENTS.map((index) => {
    const { name, unit } = NUTRIENTS[index];
    const goal = goals.nutrients[index];
    const percent = (totals[index] / goal) * 100;
    return {
      nutrient: index,
      label: t(name),
      value: percent,
      text: `${formatNumber(percent)}%`,
      tooltip: `${t(name)}\n${t('{amount} of {total}', {
        amount: formatNumber(totals[index], 1),
        total: `${formatNumber(goal, 1)} ${unit}`,
      })}`,
    };
  }).sort((a, b) => a.value - b.value);
}

/** The meal that fits the time of day. */
function currentMeal() {
  const hour = new Date().getHours();
  if (hour < 11) return 0;
  if (hour < 15) return 1;
  return hour < 18 ? 3 : 2;
}

/* ---------- Periods ---------- */

const firstDate = () => savedDates()[0] || today();

/** The last `count` days, but not before the first entry. */
const trackedDays = (count) => lastDays(count).filter((date) => date >= firstDate());

const daysWithFood = (count) => trackedDays(count).filter((date) => dayEntry(date).foods?.length);

function averageTotals(count) {
  const totals = daysWithFood(count).map((date) => nutrientTotals(dayEntry(date)));
  return NUTRIENTS.map((_, index) => average(totals.map((day) => day[index])));
}

/* ---------- Habits ---------- */

function isHabitDone(day, habit, goals) {
  if (habit.auto === 'p') return nutrientTotals(day)[PROTEIN] >= goals.nutrients[PROTEIN] * 0.95;
  if (habit.auto === 'b') return nutrientTotals(day)[FIBRE] >= goals.nutrients[FIBRE];
  if (habit.auto === 'w') return (day.water || 0) >= goals.water;
  return Boolean(day.h?.[habit.id]);
}

const habitsOn = (date) => settings().habits.filter((habit) => !habit.from || habit.from <= date);

function habitProgress(date, goals = dailyGoals()) {
  const habits = habitsOn(date);
  if (!habits.length) return 0;
  const doneCount = habits.filter((habit) => isHabitDone(dayEntry(date), habit, goals)).length;
  return (doneCount / habits.length) * 100;
}

/* ---------- Training ---------- */

const trainingVolume = (day) => sum((day.sets || []).map((set) => set.kg * set.r));

const estimatedMaximum = (set) => set.kg * (1 + set.r / 30);

const hasTraining = (day) => Boolean(day.sets?.length || day.sport?.length);

/** Exercises by number of logged sets, most frequent first. */
function frequentExercises() {
  const counts = {};
  for (const date of savedDates()) {
    for (const set of dayEntry(date).sets || []) counts[set.e] = (counts[set.e] || 0) + 1;
  }
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
}

/* ---------- Study ---------- */

const DEFAULT_CATEGORIES = ['Mathematics', 'Languages', 'Sciences', 'Programming', 'Other'];
const REMAINING_CATEGORIES = 'All others';
const LARGEST_CATEGORIES = 4;

const studyCategories = () => settings().cats || DEFAULT_CATEGORIES;

const studyMinutes = (date) => sum((dayEntry(date).learn || []).map((entry) => entry.min));

const studyEntries = (dates) => dates.flatMap((date) => dayEntry(date).learn || []);

/** Minutes of the entries for each hour of the day. Entries without times are left out. */
function studyMinutesByHour(entries) {
  const minutes = Array(24).fill(0);
  for (const { min, at = [] } of entries) {
    const length = sum(at.map(({ from, to }) => to - from));
    for (const { from, to } of at) {
      let start = from;
      while (start < to) {
        const hour = new Date(start);
        const end = Math.min(to, new Date(start).setMinutes(60, 0, 0));
        minutes[hour.getHours()] += (min * (end - start)) / length;
        start = end;
      }
    }
  }
  return minutes;
}

/** The days since times are recorded for study time, at most the last `count`. */
function daysWithStudyTimes(count) {
  const hasTimes = (date) => studyEntries([date]).some(({ at }) => at?.length);
  const first = savedDates().find(hasTimes);
  return first ? trackedDays(count).filter((date) => date >= first) : [];
}

/** Minutes per category as [name, minutes]: the largest four, everything else as one part. */
function studyByCategory(dates) {
  const minutes = {};
  for (const date of dates) {
    for (const entry of dayEntry(date).learn || []) {
      minutes[entry.c] = (minutes[entry.c] || 0) + entry.min;
    }
  }
  const sorted = Object.entries(minutes).sort((a, b) => b[1] - a[1]);
  if (sorted.length <= LARGEST_CATEGORIES + 1) return sorted;
  const remaining = sorted.slice(LARGEST_CATEGORIES).map(([, value]) => value);
  return [...sorted.slice(0, LARGEST_CATEGORIES), [REMAINING_CATEGORIES, sum(remaining)]];
}
