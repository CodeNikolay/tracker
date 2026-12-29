/* Profile and goals. New users start their own diary here. */

const ACTIVITY_LEVELS = [
  [1.4, 'Mostly sitting, little exercise'],
  [1.55, 'Training 3 to 4 times a week'],
  [1.7, 'Training 5 to 6 times a week'],
  [1.9, 'Physical work and training'],
];

const WEIGHT_GOALS = [
  ['gain', 'Build muscle (+300 kcal)'],
  ['keep', 'Maintain weight'],
  ['cut', 'Lose fat (−400 kcal)'],
];

const hasOwnDiary = () => Boolean(ownData.cfg);

const isNewUser = () => state.isDemo && !hasOwnDiary();

function profileFields(profile) {
  const sexOptions = [
    ...(profile.s ? [] : [['', 'Please choose']]),
    ['m', 'Men'],
    ['w', 'Women'],
  ];
  return `
    <div class="field-grid">
      <label>Reference values for${selectField('profile-sex', sexOptions, profile.s || '')}</label>
      ${numberField({ id: 'profile-age', label: 'Age', value: profile.age })}
      ${numberField({ id: 'profile-height', label: 'Height (cm)', value: profile.cm })}
      ${numberField({ id: 'profile-weight', label: 'Weight (kg)', value: profile.kg })}
    </div>
    <div class="field-grid">
      <label>
        Daily life and exercise${selectField('profile-activity', ACTIVITY_LEVELS, profile.act)}
      </label>
      <label>Goal${selectField('profile-goal', WEIGHT_GOALS, profile.z)}</label>
    </div>`;
}

function ownGoalFields() {
  const { g: ownGoals = [], water } = settings();
  const goals = dailyGoals();
  const fields = NUTRIENTS.map(({ name, unit }, index) =>
    numberField({
      id: `goal-${index}`,
      label: `${name} (${unit})`,
      value: ownGoals[index] || '',
      placeholder: formatNumber(goals.nutrients[index], 1),
    }),
  );
  const waterField = numberField({
    id: 'goal-water',
    label: 'Water (ml)',
    value: water || '',
    placeholder: formatNumber(DEFAULT_WATER_GOAL),
  });
  return `
    <details>
      <summary>Set individual goals yourself</summary>
      <div class="stack">
        <p class="muted">Empty fields are calculated. The grey value currently applies.</p>
        <div class="field-grid">${fields.join('')}${waterField}</div>
      </div>
    </details>`;
}

function profileView() {
  const isNew = isNewUser();
  const profile = isNew
    ? { act: DEFAULT_PROFILE.act, z: DEFAULT_PROFILE.z }
    : dailyGoals().profile;
  const introduction = isNew
    ? 'These details are used to calculate your daily needs. You then start with an empty diary.'
    : 'Your daily goals are based on these details.';
  const sampleDataButton = `
    <button class="secondary" data-action="toggleSampleData">
      ${state.isDemo ? 'Back to my data' : 'View sample data'}
    </button>`;
  return `
    <div>
      <h1>Profile and goals</h1>
      <p class="muted">${introduction}</p>
    </div>
    <section class="card stack">
      ${profileFields(profile)}
      ${isNew ? '' : ownGoalFields()}
      <div class="row">
        <button class="primary" data-action="saveProfile">
          ${isNew ? 'Start your own diary' : 'Save'}
        </button>
        ${hasOwnDiary() ? sampleDataButton : ''}
      </div>
      <small>
        Basal metabolic rate after Mifflin-St Jeor. Protein 1.8 g per kg body weight (2 g when
        losing fat). Vitamins and minerals are guide values for adults, based on DGE (German
        Nutrition Society) and EFSA.
      </small>
    </section>`;
}
