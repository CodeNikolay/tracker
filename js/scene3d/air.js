/*
 * The air in a 3D scene: the wind carries snow and leaves along, and the pointer leaves puffs of
 * air behind that push small things aside and startle the birds.
 */

const MOST_PUFFS = 6;
const PUFF = {
  interval: 0.07, // seconds between two puffs while the pointer moves
  seconds: 2.4, // until things have drifted back
  rise: 0.16, // seconds until a puff is strongest
  weakest: 0.12, // draught that is needed for a puff
};
const WIND_SPEED = 3.4; // in 1/72 of the radius of the scene per second
const BIRD_ALARM = { radius: 150, seconds: 1.8 }; // CSS pixels, time until a bird calms down

function createSceneAir(canvas) {
  let puffs = []; // { x, y, alongX, alongY, strength, start } in CSS pixels of the canvas
  let lastPuff = -1;
  let blown = 0; // how far the wind has carried things so far

  function addPuff(seconds) {
    const strength = draughtStrength();
    if (strength < PUFF.weakest || seconds - lastPuff < PUFF.interval) return;
    const { left, top, right, bottom } = canvas.getBoundingClientRect();
    const { x, y, speedX, speedY } = pointerAir;
    if (x < left || x > right || y < top || y > bottom) return;

    const speed = Math.hypot(speedX, speedY) || 1;
    puffs.push({
      x: x - left,
      y: y - top,
      alongX: speedX / speed,
      alongY: speedY / speed,
      strength,
      start: seconds,
    });
    puffs = puffs.slice(-MOST_PUFFS);
    lastPuff = seconds;
  }

  /** How strongly a puff pushes at the moment: it swells quickly and fades slowly. */
  function puffForce({ strength, start }, seconds) {
    const age = seconds - start;
    const swell = Math.min(1, age / PUFF.rise);
    const fade = 1 - smoothStep(PUFF.rise, PUFF.seconds, age);
    return strength * swell * fade;
  }

  return {
    /** Moves the air on. `seconds` is the time that the scene has been playing. */
    step(seconds, elapsed) {
      blown += windAt(seconds) * WIND_SPEED * elapsed;
      puffs = puffs.filter(({ start }) => seconds - start < PUFF.seconds);
      addPuff(seconds);
    },

    blown: () => blown,

    /** Two lists of numbers for the shader: place, direction and force of every puff. */
    puffValues(seconds, pixelRatio) {
      const places = new Float32Array(MOST_PUFFS * 3);
      const directions = new Float32Array(MOST_PUFFS * 2);
      puffs.forEach((puff, index) => {
        const force = puffForce(puff, seconds);
        places.set([puff.x * pixelRatio, puff.y * pixelRatio, force], index * 3);
        directions.set([puff.alongX, puff.alongY], index * 2);
      });
      return { places, directions };
    },
  };
}

/**
 * Lets birds climb and flap harder when the pointer comes close. Body and wings of a bird are
 * separate parts with the same `phase` and share their alarm.
 */
function startleBirds(parts, { time, elapsed, toCanvas, canvas }) {
  const { left, top } = canvas.getBoundingClientRect();
  const strength = draughtStrength();
  const alarms = new Map();
  for (const part of parts) {
    if (part.motion !== 'fly') continue;
    const key = `${part.phase} ${part.seconds}`;
    if (!alarms.has(key)) {
      const calmer = Math.max(0, (part.alarm ?? 0) - elapsed / BIRD_ALARM.seconds);
      const place = toCanvas(flightPosition(part, time));
      const distance = Math.hypot(place.x + left - pointerAir.x, place.y + top - pointerAir.y);
      const isClose = distance < BIRD_ALARM.radius && strength > 0.1;
      const frightened = Math.min(1, (part.alarm ?? 0) + elapsed * 5);
      alarms.set(key, isClose ? frightened : calmer);
    }
    part.alarm = alarms.get(key);
  }
}
