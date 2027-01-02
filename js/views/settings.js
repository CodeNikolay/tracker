/* Settings of this device: appearance, language and sound of the timer. */

const MODES = [
  ['system', 'Like the browser'],
  ['light', 'Light'],
  ['dark', 'Dark'],
];

const ACCENT_SUGGESTIONS = ['#e8743b', '#d9527c', '#8b6fe0', '#3f8fdb', '#2f9e8f', '#c99a2e'];

function segmentedChoice(action, options, selected, label) {
  const buttons = options.map(
    ([value, text]) => `
      <button data-action="${action}" data-value="${value}" aria-pressed="${value === selected}">
        ${text}
      </button>`,
  );
  return `<div class="segmented" role="group" aria-label="${label}">${buttons.join('')}</div>`;
}

/* ---------- Appearance ---------- */

/** A button for a theme or a season with its colours in dark and light. */
function themeChoice(theme, { action, isChosen, name = t(theme.name) }) {
  const { dark, light } = hasOwnColours(theme) ? theme : chosenTheme();
  const [darkCard, darkAccent] = dark;
  const [lightCard, lightAccent] = light;
  return `
    <button class="choice" data-action="${action}" data-value="${theme.id}"
      aria-pressed="${isChosen}">
      <span class="theme-sample" style="--sample-dark: ${darkCard}; --sample-light: ${lightCard}">
        <i style="background: ${darkAccent}"></i><i style="background: ${lightAccent}"></i>
      </span>
      <span>${name}</span>
    </button>`;
}

function themeChoices() {
  const isSeasonal = hasOwnColours(currentSeason());
  return THEMES.map((theme) =>
    themeChoice(theme, {
      action: 'setTheme',
      isChosen: !isSeasonal && theme.id === chosenTheme().id,
    }),
  ).join('');
}

function switchButton(action, isOn, label) {
  return `
    <button class="switch" role="switch" data-action="${action}" aria-checked="${isOn}">
      <i></i>${label}
    </button>`;
}

function seasonSetting() {
  const { season: choice, seasonEffects } = preferences;
  const isOn = choice !== 'off';
  const today = seasonOfDate(new Date());
  const byDate = themeChoice(
    { ...today, id: 'auto' },
    {
      action: 'setSeason',
      isChosen: choice === 'auto',
      name: t('By date: {season}', { season: t(today.name) }),
    },
  );
  const seasons = SEASONS.map((season) =>
    themeChoice(season, { action: 'setSeason', isChosen: season.id === choice }),
  );
  return `
    <div class="setting">
      <h3>${t('Seasonal themes')}</h3>
      <div class="row">
        ${switchButton('toggleSeason', isOn, t('Colours of the season'))}
        ${isOn ? switchButton('toggleSeasonEffects', seasonEffects, t('Effects such as falling snow')) : ''}
      </div>
      ${isOn ? `<div class="choices">${byDate}${seasons.join('')}</div>` : ''}
    </div>`;
}

function fontChoice(font) {
  return `
    <button class="choice" data-action="setFont" data-value="${font.id}"
      aria-pressed="${font.id === currentFont().id}">
      <span class="font-sample" style="font-family: ${escapeHtml(font.heading)}">Aa Bb 123</span>
      <span>${t(font.name)}</span>
    </button>`;
}

function accentChoice() {
  const { accent } = preferences;
  const themeAccent = currentTheme()[currentMode()][1];
  const dots = ACCENT_SUGGESTIONS.map(
    (colour) => `
      <button class="colour-dot" style="--dot: ${colour}" data-action="setAccent"
        data-value="${colour}" aria-label="${t('Accent colour {colour}', { colour })}"
        aria-pressed="${colour === accent}"></button>`,
  );
  return `
    <div class="colour-field">
      <button class="chip" data-action="setAccent" data-value="" aria-pressed="${!accent}">
        ${t('From the theme')}
      </button>
      ${dots.join('')}
      <input type="color" id="own-accent" value="${accent || themeAccent}" data-live="accent"
        data-change="accentChosen" aria-label="${t('Own accent colour')}" />
    </div>`;
}

function appearanceCard() {
  FONTS.forEach(loadFont); // so that every sample is shown in its own font
  const modes = MODES.map(([id, name]) => [id, t(name)]);
  return `
    <section class="card stack">
      <h2>${t('Appearance')}</h2>
      <div class="setting">
        <h3>${t('Brightness')}</h3>
        <div>${segmentedChoice('setMode', modes, preferences.mode, t('Brightness'))}</div>
      </div>
      <div class="setting">
        <h3>${t('Theme')}</h3>
        <div class="choices">${themeChoices()}</div>
      </div>
      ${seasonSetting()}
      <div class="setting">
        <h3>${t('Accent colour')}</h3>
        ${accentChoice()}
      </div>
      <div class="setting">
        <h3>${t('Font')}</h3>
        <div class="choices">${FONTS.map(fontChoice).join('')}</div>
      </div>
    </section>`;
}

/* ---------- Language and sound ---------- */

function languageCard() {
  const languages = LANGUAGES.map(({ id, name }) => [id, name]);
  return `
    <section class="card stack">
      <h2>${t('Language')}</h2>
      <div>${segmentedChoice('setLanguage', languages, currentLanguage(), t('Language'))}</div>
      <small>${t('Your own entries stay as you typed them.')}</small>
    </section>`;
}

function soundCard() {
  return `
    <section class="card stack">
      <h2>${t('Sound of the timer')}</h2>
      <div class="form-row">
        <label class="wide">
          ${t('Background sound')}
          <select id="ambience" data-change="ambience">${ambienceOptions()}</select>
        </label>
        <button class="secondary" data-action="listen">${t('Listen')}</button>
      </div>
      <label class="volume-field">
        ${t('Volume')}
        <input type="range" id="volume" min="0" max="100" value="${preferences.volume}"
          data-live="volume" />
      </label>
      <div class="chips">
        <button class="chip" data-action="toggleSignals" aria-pressed="${preferences.signals}">
          ${preferences.signals ? icon('check') : ''}${t('Signals at start, breaks and end')}
        </button>
      </div>
    </section>`;
}

function settingsView() {
  return `
    <div>
      <h1>${t('Settings')}</h1>
      <p class="muted">${t('They apply to this device.')}</p>
    </div>
    ${appearanceCard()}
    ${installationCard()}
    <div class="columns">${languageCard()}${soundCard()}</div>
    ${backupCard()}`;
}
