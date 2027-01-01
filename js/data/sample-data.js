/* Sample diary of 90 days for visitors without own data. It is kept in memory only. */

const SAMPLE_DAYS = 90;

const SAMPLE_MEALS = [
  [
    'Rolled oats:80,Milk 1.5%:300,Banana:120,Whey protein:30,Peanut butter:20',
    'Wholegrain bread:120,Egg:174,Gouda:40,Tomato:150,Orange:150',
    'Skyr:300,Blueberries:125,Rolled oats:60,Walnuts:30,Apple:150',
  ],
  [
    'Chicken breast:180,Rice:320,Broccoli:200,Olive oil:12',
    'Lean ground beef:180,Wholegrain pasta:320,Tomato:200,Olive oil:12',
    'Lentils:250,Rice:220,Spinach:150,Yoghurt 3.5%:100,Olive oil:15',
  ],
  [
    'Salmon:150,Potatoes:350,Spinach:200,Olive oil:10',
    'Tofu:200,Sweet potato:300,Red bell pepper:150,Olive oil:12',
    'Wholegrain bread:150,Cottage cheese:200,Avocado:100,Carrot:100',
  ],
  [
    'Low-fat quark:250,Blueberries:125,Almonds:30',
    'Yoghurt 3.5%:200,Banana:120,Pumpkin seeds:30',
    'Dark chocolate:25,Apple:150,Whey protein:30',
  ],
];

const SAMPLE_WEIGHTS = {
  'Bench press': 70,
  'Incline bench press': 55,
  'Shoulder press': 42.5,
  'Lateral raise': 10,
  'Triceps pushdown': 27.5,
  'Pull-ups': 76,
  'Barbell row': 62.5,
  'Lat pulldown': 60,
  'Face pulls': 22.5,
  'Biceps curls': 14,
  Squat: 90,
  'Romanian deadlift': 80,
  'Leg press': 150,
  'Leg curl': 42.5,
  'Calf raise': 70,
};

const SAMPLE_PLAN_BY_WEEKDAY = { 1: 'Push', 3: 'Pull', 5: 'Legs' };

/** Random numbers from 0 to 1 that are the same on every visit. */
function createRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

function createSampleData() {
  const random = createRandom(7);
  const pickIndex = (length) => Math.floor(random() * length);
  const data = { cfg: { habits: defaultHabits(), hide: [], foods: [], p: {} } };

  function sampleFoods(meal, list) {
    return list.split(',').map((item) => {
      const [name, grams] = item.split(':');
      const food = FOODS.find((candidate) => candidate.n.startsWith(name));
      const amount = Math.round((grams * (0.86 + random() * 0.3)) / 5) * 5 || 5;
      return { id: createId(), n: food.n, g: amount, m: meal, v: food.v };
    });
  }

  function sampleSets(plan, progress) {
    return TRAINING_PLANS[plan].flatMap((exercise) =>
      [0, 1, 2].map((setNumber) => {
        const startWeight = SAMPLE_WEIGHTS[exercise];
        const usualReps = startWeight < 30 ? 12 : 8;
        return {
          id: createId(),
          e: exercise,
          m: EXERCISES[exercise],
          kg: Math.round((startWeight * progress) / 2.5) * 2.5,
          r: usualReps - pickIndex(2) - (setNumber > 1 ? 1 : 0),
        };
      }),
    );
  }

  function sampleStudy(date, index, entryCount) {
    const START_HOURS = [8, 9, 14, 10, 16, 8, 13];
    const SHORT_BREAK = 10;
    let start = parseDate(date).setHours(START_HOURS[index % START_HOURS.length], (index % 4) * 10);
    return Array.from({ length: entryCount }, () => {
      const category = DEFAULT_CATEGORIES[Math.floor(random() * random() * 4)];
      const minutes = random() < 0.6 ? 45 : 25 + Math.round(random() * 8) * 5;
      const time = { from: start, to: start + minutes * MINUTE };
      start = time.to + SHORT_BREAK * MINUTE;
      return { id: createId(), c: category, min: minutes, at: [time] };
    });
  }

  lastDays(SAMPLE_DAYS).forEach((date, index) => {
    const isToday = index === SAMPLE_DAYS - 1;
    const isRecent = index >= SAMPLE_DAYS - 3;
    const weekday = parseDate(date).getDay();
    const day = { d: date, foods: [], h: {} };

    SAMPLE_MEALS.forEach((variants, meal) => {
      const isStillAhead = isToday && meal > 1;
      const skipsSnack = meal === 3 && random() < 0.12;
      if (!isStillAhead && !skipsSnack) {
        day.foods.push(...sampleFoods(meal, variants[pickIndex(variants.length)]));
      }
    });
    day.water = isToday ? 1500 : 1500 + Math.round(random() * 7) * 250;

    const plan = SAMPLE_PLAN_BY_WEEKDAY[weekday];
    if (plan && (isToday || random() > 0.1)) {
      day.plan = plan;
      day.sets = sampleSets(plan, 1 + (index / SAMPLE_DAYS) * 0.12);
    }
    if (weekday === 6 && random() > 0.25) {
      const minutes = 30 + Math.round(random() * 20);
      const kilometres = 5 + Math.round(random() * 30) / 10;
      day.sport = [{ id: createId(), n: 'Running', min: minutes, km: kilometres }];
    }
    if (index % 3 === 2 || isToday) {
      const weight = 74 + (index / SAMPLE_DAYS) * 2 + (random() - 0.5) * 0.7;
      day.kg = Math.round(weight * 10) / 10;
    }

    if (random() < 0.62 + index / 400) day.h.k = 1;
    if (random() < 0.6) day.h.s = 1;
    if (!isToday && random() < 0.45 + index / 450) day.h.t = 1;

    const studyChance = weekday % 6 ? 0.85 : 0.4;
    if (isRecent || random() < studyChance) {
      day.learn = sampleStudy(date, index, isRecent ? 3 : 1 + pickIndex(3));
    }

    data[dayKey(date)] = day;
  });

  return data;
}
