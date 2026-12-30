/*
 * Texts in the chosen language.
 *
 * The English text is the key: t('Save') returns "Speichern" in German. Values go into braces:
 * t('{count} of {total} days', { count, total }). Saved entries keep their English names, for
 * example of foods and exercises; they are only translated when they are shown.
 */

const LANGUAGES = [
  { id: 'en', name: 'English', locale: 'en-GB' },
  { id: 'de', name: 'Deutsch', locale: 'de-DE' },
];

const DICTIONARIES = { de: { ...GERMAN_NAMES, ...GERMAN } };

function currentLanguage() {
  if (preferences.language) return preferences.language;
  return (navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en';
}

const locale = () => LANGUAGES.find((language) => language.id === currentLanguage()).locale;

const usesDecimalComma = () => currentLanguage() === 'de';

function t(text, values = {}) {
  const dictionary = DICTIONARIES[currentLanguage()];
  const translation =
    dictionary && Object.hasOwn(dictionary, text) ? dictionary[text] : String(text ?? '');
  return translation.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}

/** A name in the middle of a sentence. German nouns keep their capital letter. */
const inSentence = (name) => (currentLanguage() === 'de' ? t(name) : t(name).toLowerCase());

/** The saved name for what the user typed: "Kniebeugen" becomes "Squat". */
function originalName(text, names) {
  const typed = text.trim().toLowerCase();
  return names.find((name) => [name, t(name)].some((known) => known.toLowerCase() === typed)) || text;
}

/** Texts of index.html itself. */
function translatePage() {
  document.documentElement.lang = currentLanguage();
  document.querySelectorAll('[data-label]').forEach((element) => {
    element.setAttribute('aria-label', t(element.dataset.label));
  });
}
