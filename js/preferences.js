/*
 * Settings of this device: appearance, language and sound. They are kept apart from the diary,
 * so they also work with sample data. This file runs before the page is drawn, so that it
 * appears in the right colours at once.
 */

const PREFERENCES_KEY = 'my-tracker-preferences';

const DEFAULT_PREFERENCES = {
  mode: 'system', // system, light or dark
  theme: 'claude',
  season: 'auto', // seasonal theme: auto (by date), the id of a season or off
  seasonEffects: true, // falling snow, leaves and so on
  accent: '', // own accent colour, empty for the colour of the theme
  font: 'classic',
  language: '', // en or de, empty for the language of the browser
  ambience: 'match', // background sound of the timer, see js/timer/ambience.js
  volume: 50,
  signals: true, // sounds when the timer starts, pauses and continues
};

/* The colours themselves are in css/themes.css. The swatches show background and accent. */
const THEMES = [
  { id: 'claude', name: 'Claude', dark: ['#1c1b19', '#f08a58'], light: ['#faf9f5', '#c0603d'] },
  { id: 'ocean', name: 'Ocean', dark: ['#14202b', '#58aee6'], light: ['#f3f8fc', '#1f73ae'] },
  { id: 'forest', name: 'Forest', dark: ['#17211a', '#62bd86'], light: ['#f4f9f4', '#2c7a4b'] },
  { id: 'lavender', name: 'Lavender', dark: ['#1f1b2c', '#ab95ee'], light: ['#f8f6fd', '#6d52bd'] },
  { id: 'rose', name: 'Rose', dark: ['#271a1f', '#ee85a4'], light: ['#fdf5f7', '#b53d65'] },
  { id: 'graphite', name: 'Graphite', dark: ['#1b1c1e', '#a9b9d6'], light: ['#f7f7f8', '#46566f'] },
];

/* `families` is the part of the Google Fonts address, empty for fonts of the system */
const FONTS = [
  {
    id: 'classic',
    name: 'Classic',
    heading: "'Source Serif 4', Georgia, serif",
    text: 'Inter, system-ui, sans-serif',
    families: 'Inter:wght@400;500;600&family=Source+Serif+4:opsz,wght@8..60,400;8..60,500',
  },
  {
    id: 'modern',
    name: 'Modern',
    heading: 'Outfit, system-ui, sans-serif',
    text: 'Inter, system-ui, sans-serif',
    families: 'Inter:wght@400;500;600',
  },
  {
    id: 'rounded',
    name: 'Rounded',
    heading: 'Nunito, system-ui, sans-serif',
    text: 'Nunito, system-ui, sans-serif',
    families: 'Nunito:wght@400;500;600',
  },
  {
    id: 'elegant',
    name: 'Elegant',
    heading: "'Playfair Display', Georgia, serif",
    text: "'Source Sans 3', system-ui, sans-serif",
    families: 'Playfair+Display:wght@400;500&family=Source+Sans+3:wght@400;500;600',
  },
  {
    id: 'legible',
    name: 'Easy to read',
    heading: "'Atkinson Hyperlegible', system-ui, sans-serif",
    text: "'Atkinson Hyperlegible', system-ui, sans-serif",
    families: 'Atkinson+Hyperlegible:wght@400;700',
  },
  {
    id: 'system',
    name: 'System',
    heading: 'system-ui, sans-serif',
    text: 'system-ui, sans-serif',
    families: '',
  },
];

const systemPrefersDark = matchMedia('(prefers-color-scheme: dark)');

const preferences = readPreferences();

function readPreferences() {
  try {
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(localStorage.getItem(PREFERENCES_KEY)) };
  } catch (error) {
    return { ...DEFAULT_PREFERENCES };
  }
}

function setPreference(name, value) {
  preferences[name] = value;
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  } catch (error) {
    // The setting then applies until the page is closed
  }
  applyAppearance();
}

/* ---------- Appearance ---------- */

function currentMode() {
  if (preferences.mode !== 'system') return preferences.mode;
  return systemPrefersDark.matches ? 'dark' : 'light';
}

const chosenTheme = () => THEMES.find((theme) => theme.id === preferences.theme) || THEMES[0];

/** The season whose colours and effect are shown, undefined if seasonal themes are off. */
function currentSeason() {
  if (preferences.season === 'off') return undefined;
  return SEASONS.find((season) => season.id === preferences.season) || seasonOfDate(new Date());
}

const hasOwnColours = (season) => Boolean(season?.dark);

/** What the colours come from: the season, or the chosen theme if the season has none. */
const currentTheme = () => (hasOwnColours(currentSeason()) ? currentSeason() : chosenTheme());

const currentFont = () => FONTS.find((font) => font.id === preferences.font) || FONTS[0];

function applyAppearance() {
  const root = document.documentElement;
  const mode = currentMode();
  root.dataset.mode = mode;
  root.dataset.theme = currentTheme().id;
  applyOwnAccent(root, mode);
  // The frame of the window and the status bar of a phone take the colour of the page
  const themeColour = document.querySelector('meta[name="theme-color"]');
  if (themeColour) [themeColour.content] = currentTheme()[mode];

  const font = currentFont();
  root.style.setProperty('--heading-font', font.heading);
  root.style.setProperty('--text-font', font.text);
  loadFont(font);
}

/** Loads the font from Google Fonts. Without internet the system font is used. */
function loadFont({ id, families }) {
  const elementId = `font-${id}`;
  if (!families || document.getElementById(elementId)) return;
  const link = document.createElement('link');
  link.id = elementId;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${families}&display=swap`;
  document.head.append(link);
}

/* ---------- Own accent colour ---------- */

const MINIMUM_CONTRAST = 3.2; // of the accent colour on the cards

function applyOwnAccent(root, mode) {
  const names = ['--accent', '--main', '--on-accent'];
  names.forEach((name) => root.style.removeProperty(name));
  if (!/^#[0-9a-f]{6}$/i.test(preferences.accent)) return;

  const accent = readableAccent(preferences.accent, mode);
  const textColour = contrast(accent, '#ffffff') > 4 ? '#ffffff' : '#15110e';
  [accent, accent, textColour].forEach((value, index) => {
    root.style.setProperty(names[index], value);
  });
}

/** Lightens or darkens a colour step by step until it stands out from the cards. */
function readableAccent(colour, mode) {
  const [card, target] = mode === 'dark' ? ['#1f1f1f', 255] : ['#ffffff', 0];
  let channels = colourChannels(colour);
  for (let step = 0; step < 20 && contrast(toHex(channels), card) < MINIMUM_CONTRAST; step += 1) {
    channels = channels.map((value) => value + (target - value) * 0.1);
  }
  return toHex(channels);
}

const colourChannels = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

const toHex = (channels) =>
  `#${channels.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;

function luminance(hex) {
  const [red, green, blue] = colourChannels(hex).map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first, second) {
  const [darker, lighter] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

systemPrefersDark.addEventListener('change', applyAppearance);
applyAppearance();
