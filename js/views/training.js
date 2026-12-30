/* Training: logging sets and sport, the selected day, progress and recent sessions. */

const RECENT_SESSION_COUNT = 8;

const selectedPlan = (day) => (TRAINING_PLANS[day.plan] ? day.plan : state.plan);

const selectedExercise = (day) =>
  originalName(
    state.fields['set-exercise'] ?? TRAINING_PLANS[selectedPlan(day)][0],
    Object.keys(EXERCISES),
  );

/** The strongest set of the last earlier session with this exercise. */
function previousBestSet(exercise) {
  const earlierDates = savedDates()
    .filter((date) => date < state.date)
    .reverse();
  for (const date of earlierDates) {
    const sets = (dayEntry(date).sets || []).filter((set) => set.e === exercise);
    if (sets.length) {
      const best = sets.reduce((strongest, set) =>
        estimatedMaximum(set) > estimatedMaximum(strongest) ? set : strongest,
      );
      return { date, set: best };
    }
  }
  return null;
}

function dataList(id, names) {
  const options = names.map((name) => `<option>${t(name)}</option>`);
  return `<datalist id="${id}">${options.join('')}</datalist>`;
}

function choiceChips(action, names, selectedName) {
  const chips = names.map(
    (name) => `
      <button class="chip" data-action="${action}" data-value="${name}"
        aria-pressed="${name === selectedName}">${t(name)}</button>`,
  );
  return `<div class="chips">${chips.join('')}</div>`;
}

/* ---------- Logging ---------- */

function logSetCard(day) {
  const plan = selectedPlan(day);
  const exercise = selectedExercise(day);
  const previous = previousBestSet(exercise);
  const hint = previous
    ? t('Last time on {date}: {weight} kg × {reps}', {
        date: formatDate(previous.date),
        weight: formatNumber(previous.set.kg, 1),
        reps: previous.set.r,
      })
    : t('No earlier set for this exercise');
  const muscleGroupOptions = MUSCLE_GROUPS.map((group) => [group, t(group)]);
  const muscleGroupField = `
    <label class="full-row">
      ${t('Muscle group')}${selectField('set-muscle-group', muscleGroupOptions, 'Chest')}
    </label>`;

  return `
    <section class="card stack">
      <h2>${t('Log a set')}</h2>
      ${choiceChips('choosePlan', Object.keys(TRAINING_PLANS), plan)}
      ${choiceChips('chooseExercise', TRAINING_PLANS[plan], exercise)}
      <div class="field-grid">
        <label class="full-row">
          ${t('Exercise')}
          <input ${fieldAttributes('set-exercise', t(exercise))} list="exercise-names"
            data-change="exerciseName" autocomplete="off" />
        </label>
        ${dataList('exercise-names', Object.keys(EXERCISES))}
        ${EXERCISES[exercise] ? '' : muscleGroupField}
        ${numberField({
          id: 'set-weight',
          label: t('Weight (kg)'),
          value: previous?.set.kg,
          enterAction: 'addSet',
        })}
        ${numberField({
          id: 'set-reps',
          label: t('Reps'),
          value: previous?.set.r,
          enterAction: 'addSet',
        })}
      </div>
      <div class="row spread">
        <small>${hint}</small>
        <button class="primary" data-action="addSet">${t('Save set')}</button>
      </div>
      ${sportForm()}
    </section>`;
}

function sportForm() {
  return `
    <div class="card-section stack">
      <h3>${t('Other sport')}</h3>
      <div class="field-grid">
        ${textField({
          id: 'sport-name',
          label: t('Sport'),
          value: t('Running'),
          attributes: 'list="sport-names"',
        })}
        ${dataList('sport-names', SPORTS)}
        ${numberField({ id: 'sport-minutes', label: t('Minutes'), enterAction: 'addSport' })}
        ${numberField({
          id: 'sport-kilometres',
          label: t('Kilometres (optional)'),
          enterAction: 'addSport',
        })}
      </div>
      <button class="secondary" data-action="addSport">${t('Save sport')}</button>
    </div>`;
}

/* ---------- Selected day ---------- */

function setChip(set) {
  const weight = formatNumber(set.kg, 1);
  const reps = formatNumber(set.r);
  const label = t('Delete {name}', { name: `${t(set.e)}, ${weight} kg × ${reps}` });
  return `
    <button class="chip" data-action="deleteSet" data-value="${escapeHtml(set.id)}"
      aria-label="${escapeHtml(label)}">
      ${weight} kg × ${reps}<span class="muted" aria-hidden="true">✕</span>
    </button>`;
}

function trainingDayCard(day) {
  const sets = day.sets || [];
  const isToday = state.date === today();
  const title = isToday ? t('Today') : formatDate(state.date, { day: 'numeric', month: 'long' });
  const exercises = [...new Set(sets.map((set) => set.e))];
  const setCount = plural(sets.length, 'set', 'sets');
  const volume = formatNumber(trainingVolume(day));

  const exerciseSections = exercises.map(
    (exercise) => `
      <div class="stack">
        <h3>${escapeHtml(t(exercise))}</h3>
        <div class="chips">
          ${sets.filter((set) => set.e === exercise).map(setChip).join('')}
        </div>
      </div>`,
  );
  const sportEntries = (day.sport || []).map((sport) => {
    const distance = sport.km ? ` · ${formatNumber(sport.km, 1)} km` : '';
    return `
      <div class="entry">
        <span>${escapeHtml(t(sport.n))}</span>
        <span class="muted">${formatNumber(sport.min)} min${distance}</span>
        ${deleteButton('deleteSport', sport.id, t(sport.n))}
      </div>`;
  });
  const emptyText = t('Nothing logged yet. Choose an exercise and save your first set.');

  return `
    <section class="card stack">
      <h2>${title}</h2>
      ${hasTraining(day) ? '' : `<p class="empty">${emptyText}</p>`}
      ${sets.length ? `<p class="muted">${t('{sets}, {volume} kg moved', { sets: setCount, volume })}</p>` : ''}
      ${exerciseSections.join('')}
      ${sportEntries.join('')}
      <div class="form-row card-section">
        ${numberField({
          id: 'body-weight',
          label: t('Body weight (kg)'),
          value: day.kg,
          enterAction: 'saveWeight',
        })}
        <button class="secondary" data-action="saveWeight">${t('Save')}</button>
      </div>
    </section>`;
}

/* ---------- Progress ---------- */

function strengthExercisePicker() {
  const exercises = frequentExercises();
  if (!exercises.length) return '';
  const selected = state.strengthExercise || exercises[0];
  const options = exercises.map(
    (name) => `
      <option value="${escapeHtml(name)}" ${name === selected ? 'selected' : ''}>
        ${escapeHtml(t(name))}
      </option>`,
  );
  return `
    <select id="strength-exercise" data-change="strengthExercise"
      aria-label="${t('Exercise for strength progress')}">${options.join('')}</select>`;
}

function recentSession(date) {
  const day = dayEntry(date);
  const names = (day.sport || []).map((sport) => escapeHtml(t(sport.n)));
  if (day.sets?.length) names.unshift(escapeHtml(t(day.plan || 'Strength training')));
  const details = day.sets?.length
    ? `${plural(day.sets.length, 'set', 'sets')} · ${formatNumber(trainingVolume(day))} kg`
    : `${formatNumber(sum(day.sport.map((sport) => sport.min)))} min`;
  const dateText = formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' });
  return `
    <button class="session-row" data-action="selectDate" data-value="${date}">
      <span>${dateText}: ${names.join(' + ')}</span>
      <span class="muted">${details}</span>
    </button>`;
}

function recentSessionsCard() {
  const dates = savedDates()
    .filter((date) => hasTraining(dayEntry(date)))
    .reverse()
    .slice(0, RECENT_SESSION_COUNT);
  const emptyText = `<p class="empty">${t('Your saved sessions will appear here.')}</p>`;
  return `
    <section class="card">
      <h2>${t('Recent sessions')}</h2>
      ${dates.map(recentSession).join('') || emptyText}
    </section>`;
}

function trainingView() {
  const day = dayEntry(state.date);
  const trainingDays = weekOf(state.date).filter((date) => hasTraining(dayEntry(date))).length;
  const subtitle = `${t('This week')}: ${plural(trainingDays, 'training day', 'training days')}`;
  return `
    ${pageHeader(t('Training'), subtitle)}
    <div class="wide-columns">
      ${logSetCard(day)}
      ${trainingDayCard(day)}
    </div>
    <div class="row spread">
      <h2>${t('Progress')}</h2>
      <div class="row">
        ${strengthExercisePicker()}
        ${rangePicker()}
      </div>
    </div>
    <div class="columns">${['str', 'vol', 'mus', 'kg'].map((id) => chartCard(id)).join('')}</div>
    ${recentSessionsCard()}`;
}
