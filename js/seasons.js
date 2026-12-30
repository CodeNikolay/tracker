/*
 * Seasonal themes: colours for a time of the year and a quiet effect such as falling snow.
 *
 * This file runs before preferences.js, which chooses the colours. They are in css/themes.css,
 * the effects are drawn in season-effects.js. The first season in the list whose time has come
 * wins, so short occasions stand before the long seasons.
 */

const DAY_LENGTH = 24 * 60 * 60 * 1000;

/** Easter Sunday of a year (Gregorian calendar, method by Gauss with the later corrections). */
function easterSunday(year) {
  const century = Math.floor(year / 100);
  const lunarCorrection =
    (15 + century - Math.floor(century / 4) - Math.floor((8 * century + 13) / 25)) % 30;
  const sundayCorrection = (4 + century - Math.floor(century / 4)) % 7;
  const moon = (19 * (year % 19) + lunarCorrection) % 30;
  const isLate = moon === 29 || (moon === 28 && year % 19 > 10);
  const fullMoon = isLate ? moon - 1 : moon;
  const weekday = (2 * (year % 4) + 4 * (year % 7) + 6 * fullMoon + sundayCorrection) % 7;
  return new Date(year, 2, 22 + fullMoon + weekday);
}

/** Checks a date against two days such as '10-25' and '10-31'. The time may span New Year. */
function isBetween(date, firstDay, lastDay) {
  const day = [date.getMonth() + 1, date.getDate()]
    .map((number) => String(number).padStart(2, '0'))
    .join('-');
  if (firstDay <= lastDay) return day >= firstDay && day <= lastDay;
  return day >= firstDay || day <= lastDay;
}

function isEasterTime(date) {
  const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysUntilEaster = Math.round((easterSunday(date.getFullYear()) - midnight) / DAY_LENGTH);
  return daysUntilEaster <= 14 && daysUntilEaster >= -1;
}

/* The swatches show background and accent, as in THEMES. */
const SEASONS = [
  {
    id: 'new-year',
    name: 'New Year',
    effect: 'stars',
    isNow: (date) => isBetween(date, '12-31', '01-01'),
    dark: ['#1b1c2e', '#e6bf5c'],
    light: ['#f7f7fc', '#8a6414'],
  },
  {
    id: 'christmas',
    name: 'Christmas time',
    effect: 'crystals',
    isNow: (date) => isBetween(date, '12-01', '01-06'),
    dark: ['#1e1b1a', '#ef7466'],
    light: ['#f9f7f7', '#b3352c'],
  },
  {
    id: 'valentine',
    name: 'Valentine’s Day',
    effect: 'hearts',
    isNow: (date) => isBetween(date, '02-10', '02-14'),
    dark: ['#2a191d', '#f2798f'],
    light: ['#fdf5f5', '#b8324e'],
  },
  {
    id: 'easter',
    name: 'Easter',
    effect: 'eggs',
    isNow: isEasterTime,
    dark: ['#1d2219', '#e8c658'],
    light: ['#f9faf1', '#7a6512'],
  },
  {
    id: 'halloween',
    name: 'Halloween',
    effect: 'bats',
    isNow: (date) => isBetween(date, '10-25', '10-31'),
    dark: ['#1f1928', '#f79238'],
    light: ['#f9f6fb', '#b2540a'],
  },
  {
    id: 'winter',
    name: 'Winter',
    effect: 'crystals',
    isNow: (date) => isBetween(date, '12-01', '02-29'),
    dark: ['#17202b', '#8cc8ec'],
    light: ['#f3f8fc', '#2a6f9c'],
  },
  {
    id: 'spring',
    name: 'Spring',
    effect: 'petals',
    isNow: (date) => isBetween(date, '03-01', '05-31'),
    dark: ['#1f221c', '#f09ab6'],
    light: ['#f8faf4', '#ad3f68'],
  },
  {
    id: 'summer',
    name: 'Summer',
    effect: 'fireflies',
    isNow: (date) => isBetween(date, '06-01', '08-31'),
    dark: ['#17232a', '#f6bd4a'],
    light: ['#fbf9f0', '#8f5f08'],
  },
  {
    id: 'autumn',
    name: 'Autumn',
    effect: 'leaves',
    isNow: (date) => isBetween(date, '09-01', '11-30'),
    dark: ['#241b15', '#ea8f45'],
    light: ['#fbf7f0', '#a8511a'],
  },
];

const seasonOfDate = (date) => SEASONS.find((season) => season.isNow(date));
