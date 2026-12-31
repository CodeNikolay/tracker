/*
 * The wind that moves snow, leaves and smoke. The seasonal effects behind the page and all pictures
 * of the timer share it. The pictures only know the wind, the effects also answer to the pointer,
 * see pointer.js.
 */

const FULL_TURN = 2 * Math.PI;

/** Smooth movement to and fro from -1 to 1. */
const oscillate = (time, period, phase = 0) => Math.sin((time / period) * FULL_TURN + phase);

/** Strength of the wind from about -0.2 to 1.6. It swells into gusts and calms down again. */
function windAt(time) {
  const breeze = 0.5 + 0.3 * Math.sin(time * 0.23) + 0.16 * Math.sin(time * 0.71 + 1.3);
  const gust = Math.max(0, Math.sin(time * 0.17 + 2) * Math.sin(time * 0.41)) ** 2;
  return breeze + 0.9 * gust;
}

/**
 * The air in a picture. `unit` is the length of a CSS pixel there. The wind mostly comes from the
 * left, so new pieces also come in from there. Nothing answers to the pointer.
 */
const pictureAir = (time, unit = 1) => ({
  time,
  unit,
  wind: windAt(time),
  isSteady: true,
  push: () => [0, 0],
});
