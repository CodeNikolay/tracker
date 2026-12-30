/*
 * The air that moves snow, leaves, smoke and animals: wind with gusts, and the draught that the
 * mouse or a finger leaves behind. The season effects and all pictures of the timer share it.
 */

const FULL_TURN = 2 * Math.PI;

/** Smooth movement to and fro from -1 to 1. */
const oscillate = (time, period, phase = 0) => Math.sin((time / period) * FULL_TURN + phase);

const DRAUGHT = {
  radius: 170, // CSS pixels around the pointer
  fastest: 1400, // pixels per second that count as the strongest movement
  fading: 0.22, // seconds until the draught has mostly settled after the pointer has stopped
};

const pointerAir = { x: -9999, y: -9999, speedX: 0, speedY: 0, lastMove: 0 };

/** Strength of the wind from about -0.2 to 1.6. It swells into gusts and calms down again. */
function windAt(time) {
  const breeze = 0.5 + 0.3 * Math.sin(time * 0.23) + 0.16 * Math.sin(time * 0.71 + 1.3);
  const gust = Math.max(0, Math.sin(time * 0.17 + 2) * Math.sin(time * 0.41)) ** 2;
  return breeze + 0.9 * gust;
}

function trackPointer(event) {
  const seconds = (event.timeStamp - pointerAir.lastMove) / 1000;
  const isFirstMove = seconds > 0.25 || seconds <= 0;
  if (!isFirstMove) {
    const share = 0.35;
    const measuredX = (event.clientX - pointerAir.x) / seconds;
    const measuredY = (event.clientY - pointerAir.y) / seconds;
    pointerAir.speedX += (measuredX - pointerAir.speedX) * share;
    pointerAir.speedY += (measuredY - pointerAir.speedY) * share;
  }
  pointerAir.x = event.clientX;
  pointerAir.y = event.clientY;
  pointerAir.lastMove = event.timeStamp;
}

document.addEventListener('pointermove', trackPointer, { passive: true });

/** How strong the draught is now, from 0 to 1. */
function draughtStrength(now = performance.now()) {
  const { speedX, speedY, lastMove } = pointerAir;
  const quietSeconds = Math.max(0, (now - lastMove) / 1000 - 0.04);
  const speed = Math.min(Math.hypot(speedX, speedY), DRAUGHT.fastest) / DRAUGHT.fastest;
  return Math.sqrt(speed) * Math.exp(-quietSeconds / DRAUGHT.fading);
}

/**
 * The air as one surface sees it. `toSurface(x, y)` turns window coordinates into those of the
 * surface and `unit` is the length of a CSS pixel there.
 */
function surfaceAir(time, toSurface = (x, y) => [x, y], unit = 1) {
  const [pointerX, pointerY] = toSurface(pointerAir.x, pointerAir.y);
  const strength = draughtStrength();
  const speed = Math.hypot(pointerAir.speedX, pointerAir.speedY) || 1;
  const along = [pointerAir.speedX / speed, pointerAir.speedY / speed];
  const radius = DRAUGHT.radius * unit;

  return {
    time,
    unit,
    wind: windAt(time),

    /** Direction and strength (0 to 1) in which the pointer pushes something at this place. */
    push(x, y, reach = 1) {
      if (strength < 0.02) return [0, 0];
      const [awayX, awayY] = [x - pointerX, y - pointerY];
      const distance = Math.hypot(awayX, awayY);
      if (distance > radius * reach) return [0, 0];
      const force = strength * (1 - distance / (radius * reach));
      const directionX = awayX / (distance || 1) + along[0] * 0.8;
      const directionY = awayY / (distance || 1) + along[1] * 0.8;
      return [directionX * force, directionY * force];
    },
  };
}
