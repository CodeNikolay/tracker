/*
 * Everything the user can do.
 *
 * ACTIONS run on a click on an element with data-action="name", or on Enter in an input with
 * data-enter="name". CHANGES run when an input with data-change="name" changes. Both receive
 * the content of data-value.
 */

const NARROW_WIDTH = 820;
const MINUTES_PER_DAY = 1440;

const isNarrow = () => innerWidth <= NARROW_WIDTH;

function closeSidebarOnPhone() {
  if (isNarrow()) document.body.classList.add('sidebar-closed');
}

function setDate(date) {
  state.date = date > today() ? today() : date;
  state.month = state.date.slice(0, 7);
  clearFields('body-weight');
}

const readField = (id) => (find(`#${id}`)?.value || '').trim();

function clearFields(...ids) {
  for (const id of ids) delete state.fields[id];
}

/** Tells the user which input is missing and puts the cursor there. */
function askFor(message, fieldId) {
  showToast(t(message));
  document.getElementById(fieldId)?.focus();
}

function toggleHabit(date, habitId) {
  updateDay(date, (day) => {
    day.h = { ...day.h };
    if (day.h[habitId]) delete day.h[habitId];
    else day.h[habitId] = 1;
  });
}

function changeCategories(categories) {
  updateSettings((draft) => {
    draft.cats = categories;
  });
  const editor = find('#category-editor');
  if (editor) editor.open = true;
}

const withoutId = (entries, id) => entries.filter((entry) => entry.id !== id);

/* ---------- Navigation ---------- */

const navigationActions = {
  toggleSidebar() {
    document.body.classList.toggle('sidebar-closed');
  },

  openView(view) {
    state.view = view;
    closeSidebarOnPhone();
    location.hash = view;
    render({ scrollToTop: true });
  },

  selectDate(date) {
    setDate(date);
    closeSidebarOnPhone();
    render();
  },

  moveDay(count) {
    setDate(addDays(state.date, Number(count)));
    render();
  },

  goToToday() {
    setDate(today());
    render();
  },

  moveMonth(count) {
    const [year, month] = state.month.split('-').map(Number);
    const firstOfMonth = new Date(year, month - 1 + Number(count), 1);
    state.month = toDateString(firstOfMonth).slice(0, 7);
    render();
  },

  toggleSampleData() {
    state.isDemo = !state.isDemo;
    state.fields = {};
    state.strengthExercise = null;
    state.pickedFood = null;
    state.view = 'dashboard';
    render({ scrollToTop: true });
  },
};

/* ---------- Charts ---------- */

const chartActions = {
  setRange(days) {
    state.range = Number(days);
    render();
  },

  toggleTable(id) {
    state.tables[id] = !state.tables[id];
    render();
  },

  toggleChartMenu() {
    state.isChartMenuOpen = !state.isChartMenuOpen;
    render();
  },

  toggleChart(id) {
    const wasVisible = !settings().hide?.includes(id);
    updateSettings((draft) => {
      const otherIds = (draft.hide || []).filter((hiddenId) => hiddenId !== id);
      draft.hide = wasVisible ? [...otherIds, id] : otherIds;
    });
    if (wasVisible && !state.isChartMenuOpen) {
      const { name } = CHARTS.find((chart) => chart.id === id);
      showToast(t('{name} hidden.', { name: t(name) }), () => chartActions.toggleChart(id));
    }
  },
};

/* ---------- Nutrition ---------- */

const nutritionActions = {
  /** Opens the meal section for the meal that fits the time of day. */
  logMeal() {
    setDate(today());
    state.view = 'nutrition';
    state.meal = currentMeal();
    state.pickedFood = null;
    closeSidebarOnPhone();
    location.hash = 'nutrition';
    render();
    find(isNarrow() ? '#food-picker' : '#meals').scrollIntoView({ block: 'start' });
    if (!isNarrow()) find('#food-search').focus({ preventScroll: true });
  },

  selectMeal(meal) {
    state.meal = Number(meal);
    render();
    if (isNarrow()) find('#food-picker').scrollIntoView({ block: 'nearest' });
  },

  changeWater(millilitres) {
    updateDay(state.date, (day) => {
      day.water = Math.max(0, (day.water || 0) + Number(millilitres));
    });
  },

  pickFood(name) {
    if (state.pickedFood?.n === name) {
      state.pickedFood = null;
      render();
      return;
    }
    state.pickedFood = allFoods().find((food) => food.n === name);
    state.fields['food-amount'] = String(state.pickedFood.p);
    render();
    find('#food-amount').focus();
    find('#food-amount').select();
  },

  addFood() {
    const food = state.pickedFood;
    if (!food) return;
    const grams = parseNumber(state.fields['food-amount'] ?? food.p);
    if (!grams) {
      askFor('Enter an amount in grams.', 'food-amount');
      return;
    }
    const meal = selectedMeal();
    state.meal = meal;
    state.pickedFood = null;
    clearFields('food-search', 'food-amount');
    updateDay(state.date, (day) => {
      const entry = { id: createId(), n: food.n, g: grams, m: meal, v: food.v };
      day.foods = [...(day.foods || []), entry];
    });
    showToast(t('{food} added to {meal}.', { food: t(food.n), meal: inSentence(MEALS[meal]) }));
    find('#food-search')?.focus({ preventScroll: true });
  },

  createFood() {
    const name = readField('own-food-name').slice(0, 60);
    const nutrientIds = NUTRIENTS.map((_, index) => `own-food-${index}`);
    if (!name) {
      askFor('Give the food a name.', 'own-food-name');
      return;
    }
    if (!parseNumber(readField(nutrientIds[CALORIES]))) {
      askFor('Enter the calories per 100 g.', nutrientIds[CALORIES]);
      return;
    }
    const values = nutrientIds.map((id) => parseNumber(readField(id)));
    const food = { n: name, p: 100, v: values };
    clearFields('own-food-name', ...nutrientIds);
    state.pickedFood = food;
    state.fields['food-search'] = name;
    state.fields['food-amount'] = '100';
    updateSettings((draft) => {
      const otherFoods = (draft.foods || []).filter((existing) => existing.n !== name);
      draft.foods = [food, ...otherFoods];
    });
    showToast(t('Saved. Now enter the amount.'));
  },

  deleteFood(id) {
    const remove = (day) => {
      day.foods = withoutId(day.foods, id);
    };
    updateDayWithUndo(state.date, remove, t('Entry deleted.'));
  },

  copyPreviousDay() {
    const foods = dayEntry(addDays(state.date, -1)).foods || [];
    if (!foods.length) {
      showToast(t('Nothing was logged on the previous day.'));
      return;
    }
    const addCopies = (day) => {
      const copies = foods.map((food) => ({ ...food, id: createId() }));
      day.foods = [...(day.foods || []), ...copies];
    };
    const message = t('{entries} copied.', {
      entries: plural(foods.length, 'entry', 'entries'),
    });
    updateDayWithUndo(state.date, addCopies, message);
  },
};

/* ---------- Habits ---------- */

const habitActions = {
  toggleHabit(id) {
    toggleHabit(state.date, id);
  },

  toggleHabitOn(value) {
    const [id, date] = value.split('|');
    toggleHabit(date, id);
  },

  addHabit() {
    const name = readField('new-habit').slice(0, 60);
    if (!name) {
      askFor('Give the habit a name.', 'new-habit');
      return;
    }
    clearFields('new-habit');
    updateSettings((draft) => {
      draft.habits.push({ id: createId(), n: name, from: state.date });
    });
  },

  deleteHabit(id) {
    const previousHabits = settings().habits;
    const saveHabits = (habits) =>
      updateSettings((draft) => {
        draft.habits = habits;
      });
    saveHabits(withoutId(previousHabits, id));
    showToast(t('Habit deleted.'), () => saveHabits(previousHabits));
  },
};

/* ---------- Training ---------- */

const trainingActions = {
  choosePlan(plan) {
    state.plan = plan;
    clearFields('set-exercise', 'set-weight', 'set-reps');
    const day = dayEntry(state.date);
    if (!day.sets?.length && !day.plan) {
      render();
      return;
    }
    updateDay(state.date, (draft) => {
      if (draft.sets?.length) draft.plan = plan;
      else delete draft.plan;
    });
  },

  chooseExercise(exercise) {
    state.fields['set-exercise'] = exercise;
    clearFields('set-weight', 'set-reps');
    render();
  },

  addSet() {
    const typedExercise = readField('set-exercise').slice(0, 60);
    const exercise = originalName(typedExercise, Object.keys(EXERCISES));
    const weight = parseNumber(readField('set-weight'));
    const reps = Math.round(parseNumber(readField('set-reps')));
    if (!exercise) {
      askFor('Choose an exercise.', 'set-exercise');
      return;
    }
    if (!reps) {
      askFor('Enter the reps.', 'set-reps');
      return;
    }
    const muscleGroup = EXERCISES[exercise] || readField('set-muscle-group') || 'Chest';
    const plan = dayEntry(state.date).plan || state.plan;
    // The values stay in the form for the next set
    state.fields['set-exercise'] = exercise;
    state.fields['set-weight'] = readField('set-weight');
    state.fields['set-reps'] = readField('set-reps');
    updateDay(state.date, (day) => {
      const set = { id: createId(), e: exercise, m: muscleGroup, kg: weight, r: reps };
      day.plan = plan;
      day.sets = [...(day.sets || []), set];
    });
  },

  deleteSet(id) {
    const remove = (day) => {
      day.sets = withoutId(day.sets, id);
    };
    updateDayWithUndo(state.date, remove, t('Set deleted.'));
  },

  addSport() {
    const name = originalName(readField('sport-name').slice(0, 60), SPORTS);
    const minutes = parseNumber(readField('sport-minutes'));
    const kilometres = parseNumber(readField('sport-kilometres'));
    if (!name) {
      askFor('Enter a sport.', 'sport-name');
      return;
    }
    if (!minutes) {
      askFor('Enter the duration in minutes.', 'sport-minutes');
      return;
    }
    const entry = { id: createId(), n: name, min: minutes };
    if (kilometres) entry.km = kilometres;
    clearFields('sport-minutes', 'sport-kilometres');
    updateDay(state.date, (day) => {
      day.sport = [...(day.sport || []), entry];
    });
  },

  deleteSport(id) {
    const remove = (day) => {
      day.sport = withoutId(day.sport, id);
    };
    updateDayWithUndo(state.date, remove, t('Session deleted.'));
  },

  saveWeight() {
    const weight = parseNumber(readField('body-weight'));
    if (weight < 25 || weight > 350) {
      askFor('Enter your weight in kg.', 'body-weight');
      return;
    }
    clearFields('body-weight');
    updateDay(state.date, (day) => {
      day.kg = weight;
    });
    showToast(t('Weight saved.'));
  },
};

/* ---------- Study ---------- */

const studyActions = {
  addStudyEntry() {
    const minutes = Math.round(parseNumber(readField('study-minutes')));
    const category = readField('study-entry-category');
    if (!minutes || minutes > MINUTES_PER_DAY) {
      askFor('Enter the study time in minutes.', 'study-minutes');
      return;
    }
    clearFields('study-minutes');
    updateDay(state.date, (day) => {
      day.learn = [...(day.learn || []), { id: createId(), c: category, min: minutes }];
    });
  },

  deleteStudyEntry(id) {
    const remove = (day) => {
      day.learn = withoutId(day.learn, id);
    };
    updateDayWithUndo(state.date, remove, t('Study time deleted.'));
  },

  addCategory() {
    const typedName = readField('new-category').slice(0, 40);
    const name = originalName(typedName, [...DEFAULT_CATEGORIES, ...studyCategories()]);
    if (!name) {
      askFor('Give the category a name.', 'new-category');
      return;
    }
    if (studyCategories().includes(name)) {
      askFor('This category already exists.', 'new-category');
      return;
    }
    clearFields('new-category');
    changeCategories([...studyCategories(), name]);
  },

  deleteCategory(name) {
    const previousCategories = studyCategories();
    if (previousCategories.length < 2) {
      showToast(t('At least one category must remain.'));
      return;
    }
    if (state.studyCategory === name) state.studyCategory = null;
    if (state.fields['study-entry-category'] === name) clearFields('study-entry-category');
    changeCategories(previousCategories.filter((category) => category !== name));
    showToast(t('Category removed. Logged study time is kept.'), () =>
      changeCategories(previousCategories),
    );
  },
};

/* ---------- Timer ---------- */

const timerActions = {
  closeTimer,

  toggleTimerPanel() {
    if (!timer.isOpen) {
      openTimer();
      return;
    }
    timer.element.classList.toggle('panel-hidden');
    timer.element.classList.remove('choosing-scene');
  },

  toggleSceneList() {
    const isChoosing = timer.element.classList.toggle('choosing-scene');
    inTimer('.timer-panel').scrollTop = 0;
    inTimer(isChoosing ? '#timer-back' : '#timer-scene-button').focus({ preventScroll: true });
  },

  chooseScene(id) {
    updateSettings((draft) => {
      draft.scene = id;
    });
    updateSound();
  },

  stepPlan(value) {
    const [field, direction] = value.split(':');
    stepPlan(field, Number(direction));
  },

  toggleSession() {
    const session = currentSession();
    if (!session) startSession();
    else if (elapsedTime(session) >= sessionPlan(session).duration) clearSession();
    else if (session.run) {
      pauseSession();
      playSignal('pause');
    } else resumeSession();
    if (currentSession()?.run) announceStart();
    updateSound();
    render();
  },

  endSession() {
    if (!currentSession()) return;
    const { loggedMinutes, undo } = endSession();
    updateSound();
    render();
    const message = loggedMinutes
      ? t('Session ended, {time} of study time logged.', { time: formatDuration(loggedMinutes) })
      : t('Session ended, less than a minute is not logged.');
    showToast(message, undo);
  },

  toggleAmbience() {
    toggleAmbience();
    updateTimer();
  },
};

/* ---------- Profile ---------- */

function readProfile() {
  return {
    s: readField('profile-sex'),
    age: parseNumber(readField('profile-age')),
    cm: parseNumber(readField('profile-height')),
    kg: parseNumber(readField('profile-weight')),
    act: Number(readField('profile-activity')),
    z: readField('profile-goal'),
  };
}

/** Returns [message, field id] for the first problem, or null. */
function profileProblem({ s: sex, age, cm: height, kg: weight }) {
  if (!sex) return ['Choose the reference values.', 'profile-sex'];
  if (age < 18 || age > 100) {
    return ['The formula applies to adults aged 18 to 100.', 'profile-age'];
  }
  if (height < 120 || height > 230) return ['Enter your height in cm.', 'profile-height'];
  if (weight < 35 || weight > 300) return ['Enter your weight in kg.', 'profile-weight'];
  return null;
}

function startOwnDiary() {
  const habits = defaultHabits().map((habit) => ({ ...habit, from: today() }));
  ownData.cfg = { habits, hide: sampleData.cfg.hide || [], foods: [] };
  state.isDemo = false;
}

const profileActions = {
  saveProfile() {
    const profile = readProfile();
    const problem = profileProblem(profile);
    if (problem) {
      askFor(...problem);
      return;
    }
    const isStart = isNewUser();
    if (isStart && !isStorageReady) {
      showToast(t('Your data is still loading. Please try again in a moment.'));
      return;
    }

    const ownGoals = NUTRIENTS.map((_, index) => parseNumber(readField(`goal-${index}`)));
    const waterGoal = parseNumber(readField('goal-water'));
    if (isStart) startOwnDiary();
    state.fields = {};
    state.view = 'dashboard';
    setDate(today());
    updateSettings((draft) => {
      draft.p = profile;
      draft.g = ownGoals;
      draft.water = waterGoal;
    });
    if (isStart) {
      updateDay(today(), (day) => {
        day.kg = profile.kg;
      });
    }
    find('main').scrollTop = 0;
    showToast(t(isStart ? 'Your diary is ready.' : 'Goals saved.'));
  },
};

/* ---------- Settings ---------- */

const settingsActions = {
  setMode(mode) {
    setPreference('mode', mode);
    render();
  },

  setTheme(theme) {
    setPreference('theme', theme);
    setPreference('season', 'off');
    render();
  },

  setSeason(season) {
    setPreference('season', season);
    render();
  },

  toggleSeason() {
    setPreference('season', preferences.season === 'off' ? 'auto' : 'off');
    render();
  },

  toggleSeasonEffects() {
    setPreference('seasonEffects', !preferences.seasonEffects);
    render();
  },

  setAccent(colour) {
    setPreference('accent', colour);
    render();
  },

  setFont(font) {
    setPreference('font', font);
    render();
  },

  setLanguage(language) {
    setPreference('language', language);
    // Typed names and numbers would otherwise stay in the previous language
    state.fields = {};
    resetTimer();
    translatePage();
    render();
  },

  toggleSignals() {
    toggleSignals();
    render();
  },

  listen: previewAmbience,
  installApp,
  savePictures,
  downloadBackup,

  chooseBackup() {
    find('#backup-file').click();
  },
};

const ACTIONS = {
  ...navigationActions,
  ...chartActions,
  ...nutritionActions,
  ...habitActions,
  ...trainingActions,
  ...studyActions,
  ...timerActions,
  ...profileActions,
  ...settingsActions,
  ...accountActions,
};

/* ---------- Changed inputs ---------- */

/* Some inputs run these functions with every movement: data-live="name" */

const CHANGES = {
  foodAmount(input) {
    const grams = parseNumber(input.value);
    if (!grams) {
      render();
      return;
    }
    updateDay(state.date, (day) => {
      day.foods.find((food) => food.id === input.dataset.value).g = grams;
    });
  },

  strengthExercise(input) {
    state.strengthExercise = input.value;
    render();
  },

  ambience(input) {
    setPreference('ambience', input.value);
    if (state.view === 'settings') previewAmbience();
    updateSound();
  },

  backupFile(input) {
    const [file] = input.files;
    input.value = '';
    if (file) readBackup(file);
  },

  volume(input) {
    changeVolume(Number(input.value));
  },

  accent(input) {
    setPreference('accent', input.value);
  },

  accentChosen() {
    render();
  },

  category(input) {
    changeCategory(input.value);
  },

  planValue(input) {
    const value = parseFloat(input.value.replace(',', '.'));
    input.blur();
    if (value >= 0) changePlan(input.dataset.value, value);
    else updateTimer();
  },

  exerciseName() {
    clearFields('set-weight', 'set-reps');
    // Wait for a click that caused this change, because a render would swallow it
    setTimeout(() => {
      if (!document.activeElement?.closest('[data-action]')) render();
    }, 150);
  },
};
