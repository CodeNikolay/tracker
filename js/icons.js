/* Outline icons on a 24 x 24 grid. */

const ICONS = {
  dashboard: 'M4 4h7v9H4zM15 4h5v5h-5zM15 13h5v7h-5zM4 17h7v3H4z',
  food: 'M7 3v7a2.5 2.5 0 0 1-3-2.500V3M7 10v11M10 3v4.500A2.500 2.500 0 0 1 7 10M17 13V3c-2.500 1-4 4-4 7v3zM17 13v8',
  check: 'M4 12.500 9 17.500 20 6.500',
  study: 'M4 5c3 0 6 .5 8 2 2-1.500 5-2 8-2v13c-3 0-6 .5-8 2-2-1.500-5-2-8-2zM12 7v13',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.500-6 8-6s8 2 8 6',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  left: 'M14 6l-6 6 6 6',
  right: 'M10 6l6 6-6 6',
  sidebar: 'M4 5h16v14H4zM9 5v14',
  table: 'M4 5h16v14H4zM4 10h16M10 5v14',
  hide: 'M3 3l18 18M10 6c5-1 9 2 11 6-.7 1.300-1.500 2.500-2.600 3.500M6 8c-1.300 1-2.300 2.400-3 4 2.500 5 8 7.500 13 5',
  down: 'M6 9l6 6 6-6',
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}" /></svg>`;
}
