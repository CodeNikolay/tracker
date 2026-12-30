/*
 * What moves in the 3D scenes: flames, animals, people, boats, windmills.
 *
 * Models list their moving parts in `parts`. Each part is a group of faces with a kind of motion
 * from MOTIONS and its measures. All motions are functions of the time in seconds. They return a
 * matrix that moves the part from the place where it stands in the model.
 */

const AXIS_ACROSS = [0, 1, 0]; // moving parts look along the x axis
const AXIS_ALONG = [1, 0, 0];
const AXIS_UP = [0, 0, 1];

/** Restless movement between about -1 and 1, like fire. */
const flicker = (time, phase = 0) =>
  0.5 * Math.sin(time * 8.3 + phase) +
  0.3 * Math.sin(time * 13.9 + phase * 2.3) +
  0.2 * Math.sin(time * 22.7 + phase * 3.1);

/** Soft change from 0 to 1 between two values. */
function smoothStep(start, end, value) {
  const share = clamp((value - start) / (end - start), 0, 1);
  return share * share * (3 - 2 * share);
}

/** Moves a part from `at` to `position` and turns it to `heading`, both seen from above. */
function placedAt(part, position, heading, ...ownMovements) {
  return combineMatrices(
    translationMatrix(position),
    rotationMatrix(AXIS_UP, heading),
    translationMatrix(part.at.map((value) => -value)),
    ...ownMovements,
  );
}

/** Swings an arm or a leg around its joint. `part.leg` is 1 or -1 for the two sides. */
const legSwing = (part, angle) =>
  matrixAround(part.hip, rotationMatrix(AXIS_ACROSS, angle * part.leg));

/* ---------- Walking ---------- */

function pathLength(path) {
  return sum(path.slice(1).map((point, index) => Math.hypot(...subtract(point, path[index]))));
}

function pointOnPath(path, distance) {
  let start = distance;
  for (let index = 1; index < path.length; index += 1) {
    const length = Math.hypot(...subtract(path[index], path[index - 1]));
    if (start <= length || index === path.length - 1) {
      const share = clamp(start / length, 0, 1);
      return path[index - 1].map((value, axis) => value + (path[index][axis] - value) * share);
    }
    start -= length;
  }
  return path[0];
}

/** Direction of the path at a place, seen from above. */
function pathHeading(path, distance, length) {
  const step = length * 0.04;
  const before = pointOnPath(path, Math.max(0, distance - step));
  const after = pointOnPath(path, Math.min(length, distance + step));
  return Math.atan2(after[1] - before[1], after[0] - before[0]);
}

/**
 * Walks along `path`, rests, turns round, walks back and rests again.
 * Returns the distance from the start, the heading and how strongly the legs move.
 */
function walkState({ path, speed, rest }, time) {
  const TURN_SECONDS = 1.1;
  const length = pathLength(path);
  const walkSeconds = length / speed;
  const halfCycle = rest + walkSeconds;
  // The first walk begins soon after the start
  const cycleTime = (time + rest * 0.65) % (halfCycle * 2);
  const isReturning = cycleTime >= halfCycle;
  const stageTime = cycleTime % halfCycle;
  const isResting = stageTime < rest;

  const covered = isResting ? 0 : (stageTime - rest) * speed;
  const distance = isReturning ? length - covered : covered;
  const forward = pathHeading(path, distance, length) + (isReturning ? Math.PI : 0);
  const turnLeft = 1 - smoothStep(rest - TURN_SECONDS, rest, stageTime);
  const pace = isResting
    ? 0
    : Math.min(1, covered / (speed * 0.4), (length - covered) / (speed * 0.4));
  return { distance, heading: forward - turnLeft * Math.PI, pace };
}

/* ---------- Flying ---------- */

const flightAngle = ({ seconds, phase, turn = 1 }, time) =>
  turn * (time / seconds) * FULL_TURN + phase;

/** Place of a bird on its circle. `alarm` (0 to 1) lets it climb, see startleBirds(). */
function flightPosition(part, time) {
  const { center, radii, phase, alarm = 0 } = part;
  const angle = flightAngle(part, time);
  const climb = radii[0] * 0.22 * smoothStep(0, 1, alarm);
  return [
    center[0] + radii[0] * Math.cos(angle),
    center[1] + radii[1] * Math.sin(angle),
    center[2] + radii[0] * 0.05 * Math.sin(2 * angle + phase) + climb,
  ];
}

/* ---------- All motions ---------- */

const MOTIONS = {
  /** A tongue of fire that grows, shrinks and bends. Its foot stays where it is. */
  flame({ at, phase }, time) {
    const height = 1 + 0.26 * flicker(time, phase);
    const width = 1 + 0.1 * flicker(time * 0.8, phase + 2);
    const bendX = 0.2 * flicker(time * 0.55, phase + 1);
    const bendY = 0.2 * flicker(time * 0.5, phase + 4);
    return matrixAround(at, [width, 0, 0, 0, 0, width, 0, 0, bendX, bendY, height, 0, 0, 0, 0, 1]);
  },

  /** A person or an animal that walks a little way now and then. */
  walk(part, time) {
    const { distance, heading, pace } = walkState(part, time);
    const position = pointOnPath(part.path, distance);
    const step = oscillate(time, 0.95);
    position[2] += (part.hop ?? 0.012) * Math.abs(step) * pace;
    if (!part.leg) return placedAt(part, position, heading);
    return placedAt(part, position, heading, legSwing(part, step * pace * 0.55));
  },

  /** Slides along a lying figure of eight: skaters, ducks and fish. */
  skate(part, time) {
    const { center, radii, seconds, phase = 0 } = part;
    const angle = (time / seconds) * FULL_TURN + phase;
    const position = [
      center[0] + radii[0] * Math.sin(angle),
      center[1] + radii[1] * Math.sin(2 * angle),
      center[2],
    ];
    const heading = Math.atan2(2 * radii[1] * Math.cos(2 * angle), radii[0] * Math.cos(angle));
    if (!part.leg) return placedAt(part, position, heading);
    return placedAt(part, position, heading, legSwing(part, oscillate(time, 2.6, phase) * 0.42));
  },

  /** Circles like a bird. Parts with `wing` flap, with short glides in between. */
  fly(part, time) {
    const { radii, phase, wing = 0, turn = 1, alarm = 0 } = part;
    const angle = flightAngle(part, time);
    const position = flightPosition(part, time);
    const heading = Math.atan2(
      turn * radii[1] * Math.cos(angle),
      -turn * radii[0] * Math.sin(angle),
    );
    const calmFlapping = smoothStep(-0.2, 0.5, oscillate(time, 5.5, phase * 5));
    const effort = Math.max(calmFlapping, alarm);
    const beat = oscillate(time, 0.62, phase * 9) + alarm * 0.5 * oscillate(time, 0.31, phase * 9);
    const flap = 0.12 + effort * 0.6 * beat;
    const roll = -0.22 * turn + wing * flap;
    return placedAt(
      part,
      position,
      heading,
      matrixAround(part.at, rotationMatrix(AXIS_ALONG, roll)),
    );
  },

  /** Jumps out of the water in a bow and stays below its surface afterwards. */
  leap(part, time) {
    const { at, length, height, seconds, every, phase } = part;
    const share = ((time + phase) % every) / seconds;
    if (share > 1) return VANISHED_MATRIX;
    const slope = (4 * height * (1 - 2 * share)) / length;
    const position = [
      at[0] + (share - 0.5) * length,
      at[1],
      at[2] + height * (4 * share * (1 - share) - 0.35),
    ];
    const tilt = rotationMatrix(AXIS_ACROSS, -Math.atan(slope));
    return placedAt(part, position, 0, matrixAround(at, tilt));
  },

  /** Rises and sinks: boats, clouds and small islands. */
  float({ at, height, seconds, phase = 0, tilt = 0, drift = [0, 0] }, time) {
    const aside = oscillate(time, seconds * 2.7, phase);
    const offset = [drift[0] * aside, drift[1] * aside, height * oscillate(time, seconds, phase)];
    const angle = (tilt * Math.PI) / 180;
    const roll = rotationMatrix(AXIS_ALONG, angle * oscillate(time, seconds * 1.3, phase + 1));
    return combineMatrices(translationMatrix(offset), matrixAround(at, roll));
  },

  /** Turns all the time: the sails of a windmill, a globe. */
  turn({ at, axis, seconds }, time) {
    return matrixAround(at, rotationMatrix(axis, (time / seconds) * FULL_TURN));
  },

  /** Swings to and fro: a swing, a hammock, a flag, the tail of a cat. */
  sway({ at, axis, degrees, seconds, phase = 0 }, time) {
    const angle = (degrees * Math.PI) / 180;
    return matrixAround(at, rotationMatrix(axis, angle * oscillate(time, seconds, phase)));
  },

  /** The body of a sleeping animal. */
  breathe({ at, amount, seconds }, time) {
    const breath = (amount * (1 + oscillate(time, seconds))) / 2;
    const [width, height] = [1 + breath * 0.4, 1 + breath];
    return matrixAround(at, [width, 0, 0, 0, 0, width, 0, 0, 0, 0, height, 0, 0, 0, 0, 1]);
  },

  /** Lifts the head every `every` seconds, looks to both sides and lies down again. */
  look({ at, degrees, lift, every }, time) {
    const stage = (time + every * 0.7) % every;
    const awake = smoothStep(0, 0.9, stage) * (1 - smoothStep(6, 7.2, stage));
    const side = smoothStep(1.2, 2, stage) * (1 - 2 * smoothStep(3.3, 4.3, stage));
    const angle = (degrees * Math.PI) / 180;
    const turn = rotationMatrix(AXIS_UP, angle * awake * side);
    return combineMatrices(translationMatrix([0, 0, lift * awake]), matrixAround(at, turn));
  },
};

/* Parts that leave their place throw no shadow, because the shadows are only drawn once */
const MOTIONS_WITHOUT_SHADOW = ['flame', 'walk', 'skate', 'fly', 'leap', 'turn'];

const throwsShadow = (part) => !MOTIONS_WITHOUT_SHADOW.includes(part.motion);

const partMatrix = (part, time) => MOTIONS[part.motion](part, time);

/* ---------- Light ---------- */

/** How much brighter or darker the surroundings of each fire are at the moment. */
const fireBrightness = (fires, time) => fires.map((_, index) => 0.24 * flicker(time, index * 1.9));

const LAMP_CHANGES = {
  fire: (time, phase) => 1 + 0.28 * flicker(time, phase),
  twinkle: (time, phase) => 0.62 + 0.38 * oscillate(time, 2.8, phase),
  beacon: (time) => 0.75 + 0.35 * oscillate(time, 5),
};

/** Brightness of a lamp, 1 for lamps that shine evenly. */
function lampBrightness({ at, flicker: change }, time) {
  if (!change) return 1;
  return LAMP_CHANGES[change](time, change === 'fire' ? 0 : at[0] * 7 + at[2] * 5);
}
