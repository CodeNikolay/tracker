/* Small helpers for text, numbers and dates. Dates are strings such as "2026-05-31". */

const find = (selector) => document.querySelector(selector);

const clone = (value) => JSON.parse(JSON.stringify(value));

const createId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const sum = (values) => values.reduce((total, value) => total + value, 0);

const average = (values) => (values.length ? sum(values) / values.length : 0);

/* ---------- Text and numbers ---------- */

function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, (character) => `&#${character.charCodeAt()};`);
}

function formatNumber(value, decimals = 0) {
  return (Number(value) || 0).toLocaleString(locale(), { maximumFractionDigits: decimals });
}

/** A number as the value of an input field, without separators for thousands. */
function editableNumber(value) {
  return usesDecimalComma() ? String(value).replace('.', ',') : String(value);
}

/**
 * Reads numbers the way they are written in the chosen language, "1,250.5" or "1.250,5", and
 * accepts both decimal signs. Anything unusable becomes 0.
 */
function parseNumber(input) {
  const text = String(input ?? '').trim();
  const [thousands, decimal] = usesDecimalComma() ? ['.', ','] : [',', '.'];
  const groups = new RegExp(`^[1-9]\\d{0,2}(\\${thousands}\\d{3})+(\\${decimal}\\d+)?$`);
  const plainText = groups.test(text) ? text.replaceAll(thousands, '') : text;
  const number = parseFloat(plainText.replace(',', '.'));
  return number >= 0 && number < 100000 ? number : 0;
}

function plural(count, singular, pluralForm) {
  return `${formatNumber(count)} ${t(count === 1 ? singular : pluralForm)}`;
}

function formatDuration(totalMinutes) {
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  if (!hours) return `${minutes} min`;
  return minutes ? `${hours} h ${minutes} min` : `${hours} h`;
}

/* ---------- Dates ---------- */

const twoDigits = (number) => String(number).padStart(2, '0');

function toDateString(date) {
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

function parseDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

const today = () => toDateString(new Date());

function addDays(dateString, count) {
  const date = parseDate(dateString);
  date.setDate(date.getDate() + count);
  return toDateString(date);
}

function mondayOf(dateString) {
  const daysSinceMonday = (parseDate(dateString).getDay() + 6) % 7;
  return addDays(dateString, -daysSinceMonday);
}

function weekOf(dateString) {
  const monday = mondayOf(dateString);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/** The last `count` days including today. */
function lastDays(count) {
  return Array.from({ length: count }, (_, index) => addDays(today(), index - count + 1));
}

const SHORT_DATE = { day: 'numeric', month: 'numeric' };
const LONG_DATE = { weekday: 'long', day: 'numeric', month: 'long' };

function formatDate(dateString, options = SHORT_DATE) {
  return parseDate(dateString).toLocaleDateString(locale(), options);
}
