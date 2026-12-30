/*
 * Parts of a 2D picture that move as a whole: clouds, boats, balloons, animals, flags, trains.
 *
 * A part is cut out of the picture and stands in the sheet images/life/<id>-parts.webp. It has
 *   sprite   [left, top, width, height] in the sheet, in units of the picture
 *   corner   [x, y] of its upper left corner, measured from the point `at` around which it moves
 *   at       [x, y] of that point in the picture
 * SPRITE_MOTIONS[kind] returns the changes for a moment. Every value may be left out:
 *   { x, y, angle, scaleX, scaleY, opacity }
 *
 * Pixel pictures have a `grid`. Their parts only move in whole pixels and never turn.
 */

const PICTURE_WIDTH = 2560;

/** Moves along and comes back in from the other side after it has left the picture. */
function crossPicture(part, distance) {
  const [, , width] = part.sprite;
  const [first, last] = part.range ?? [-width, PICTURE_WIDTH + width];
  return wrap(part.at[0] + distance, first, last - first) - part.at[0];
}

/** Goes from one end of the range to the other and back. Returns the way and the direction. */
function patrol(part, distance) {
  const [first, last] = part.range;
  const length = last - first;
  const travelled = wrap(part.at[0] - first + distance, 0, 2 * length);
  const isReturning = travelled > length;
  const x = first + (isReturning ? 2 * length - travelled : travelled);
  return { x: x - part.at[0], direction: isReturning ? -1 : 1 };
}

const SPRITE_MOTIONS = {
  /** Clouds and distant ships. */
  drift(part, { time }) {
    return { x: crossPicture(part, part.speed * time) };
  },

  /** Something that lies on the water. `speed` lets it sail along as well. */
  bob(part, { time }, state) {
    const { height = 5, tilt = 1.6, period = 4.6, speed = 0 } = part;
    const { x = 0, direction = 1 } = speed ? patrol(part, speed * time) : {};
    return {
      x,
      y: height * oscillate(time, period, state.phase),
      angle: tilt * oscillate(time, period * 1.3, state.phase + 1) + state.lean * 6,
      scaleX: direction,
    };
  },

  /** Balloons and lanterns in the air. */
  float(part, { time }, state) {
    const { width = 16, height = 12, tilt = 2, period = 11 } = part;
    return {
      x: width * oscillate(time, period * 1.7, state.phase) + state.shiftX,
      y: height * oscillate(time, period, state.phase + 2) + state.shiftY,
      angle: tilt * oscillate(time, period * 0.8, state.phase) + state.lean * 9,
    };
  },

  /** Plants, signs and hanging things. They bend further in a gust. */
  sway(part, { time, air }, state) {
    const { angle = 1.4, period = 4 } = part;
    const swinging = oscillate(time, period, state.phase) + 0.4 * oscillate(time, period * 0.37);
    return { angle: angle * (0.45 + air.wind) * swinging + state.lean * angle * 5 };
  },

  /** Sails of a mill. `seconds` for one turn. */
  turn(part, { time }) {
    return { angle: (time / part.seconds) * 360 };
  },

  /** Hands or a needle that settles again and again. */
  settle(part, { time }, state) {
    const { angle = 7, period = 9 } = part;
    const share = (time / period + state.phase) % 1;
    return { angle: angle * Math.exp(-share * 4) * Math.sin(share * 26) + state.lean * 30 };
  },

  /** Sleeping animals. */
  breathe(part, { time }, state) {
    const { depth = 0.02, period = 3.6 } = part;
    const breath = oscillate(time, period, state.phase);
    return { scaleY: 1 + depth * breath, scaleX: 1 + depth * 0.4 * breath };
  },

  /** Sheep and cows: they graze, take a few steps and hop aside when they are startled. */
  graze(part, { time }, state) {
    const { roam = 26, period = 24 } = part;
    const share = time / period + state.phase;
    const stepping = Math.sin(share * FULL_TURN);
    const isWalking = Math.abs(Math.cos(share * FULL_TURN)) > 0.5;
    const step = isWalking ? Math.abs(Math.sin(time * 5)) * 2 : 0;
    const nod = isWalking ? 0 : 2.2 * oscillate(time, 2.6, state.phase);
    return {
      x: roam * stepping,
      y: -step - state.startled * 16 * Math.abs(Math.sin(time * 9)),
      angle: nod,
    };
  },

  /** People and vehicles that go to and fro in `range`. */
  walk(part, { time }, state) {
    const { x, direction } = patrol(part, (part.speed ?? 14) * time);
    const step = part.isRolling ? 0 : Math.abs(Math.sin(time * 4 + state.phase)) * 2;
    return { x, y: -step, scaleX: part.keepsSide ? 1 : direction };
  },

  /** Trains and cable cars on a `track` of points, see trackPlace(). */
  ride(part, { time }) {
    return trackPlace(part, time);
  },

  /** Two states in turn, for lights that blink and the sails of a mill made of pixels. */
  blink(part, { time }) {
    return { opacity: Math.floor(time / part.seconds) % 2 === part.turn ? 1 : 0 };
  },

  /** Lights that change their brightness. */
  shine(part, { time }, state) {
    const { least = 0.55, period = 5 } = part;
    const share = 0.5 + 0.5 * oscillate(time, period, state.phase);
    return { opacity: least + (1 - least) * share };
  },
};

/**
 * Place on a track at a moment. `lead` moves a carriage ahead of the others. The vehicle needs
 * `seconds` for the way, then rests for `pause` seconds. It `returns` the same way or starts again.
 *
 * A railway through a landscape has a `depth`: ways up and down the picture lead into the distance.
 * They count that many times as long, and a carriage that travels there is seen from its end.
 * `shown` limits a part to a stretch of the track, as shares [from, to]. So a train can run in front
 * of a hill first and then behind it.
 */
function trackPlace(part, time) {
  const { track, seconds, pause = 0, lead = 0, returns = false, offset = 0 } = part;
  const cycle = seconds + pause;
  const moment = time + offset;
  const travelling = Math.min(1, (moment % cycle) / seconds);
  const isWayBack = returns && Math.floor(moment / cycle) % 2 === 1;
  const eased = returns ? travelling * travelling * (3 - 2 * travelling) : travelling;
  const share = isWayBack ? 1 - eased : eased;

  part.lengths ??= trackLengths(track, part.depth);
  const total = part.lengths.at(-1);
  const distance = clamp(share * total + lead, 0, total);
  const next = Math.max(
    1,
    part.lengths.findIndex((length) => length >= distance),
  );
  const [from, to] = [track[next - 1], track[next]];
  const stretch = part.lengths[next] - part.lengths[next - 1] || 1;
  const within = (distance - part.lengths[next - 1]) / stretch;
  const [deltaX, deltaY] = [to[0] - from[0], to[1] - from[1]];
  const sizeAt = (point) => point[2] ?? 1;
  const size = sizeAt(from) + (sizeAt(to) - sizeAt(from)) * within;
  const isBehindEnd = share * total + lead < 0 || share * total + lead > total;

  const [firstShown, lastShown] = part.shown ?? [0, 1];
  const isOutside = distance < firstShown * total || distance > lastShown * total;

  const looksLeft = deltaX < 0;
  const steepest = part.depth ? 12 : 90;
  const steepness = (Math.atan2(deltaY, Math.abs(deltaX)) * 180) / Math.PI;
  const slope = clamp(steepness, -steepest, steepest);
  const heading = Math.atan2(deltaY * (part.depth ?? 0), deltaX);
  const visibleLength = Math.max(0.3, Math.abs(Math.cos(heading)));
  return {
    x: from[0] + deltaX * within - part.at[0],
    y: from[1] + deltaY * within - part.at[1],
    angle: part.staysLevel ? 0 : slope * (looksLeft ? -1 : 1),
    scaleX: size * visibleLength * (looksLeft && !part.keepsSide ? -1 : 1),
    scaleY: size,
    opacity: isBehindEnd || isOutside ? 0 : 1,
  };
}

/** Lengths of the way up to every point. With a `depth` in units of the vehicle's size there. */
function trackLengths(track, depth) {
  const lengths = [0];
  for (let index = 1; index < track.length; index += 1) {
    const [from, to] = [track[index - 1], track[index]];
    const [deltaX, deltaY] = [to[0] - from[0], to[1] - from[1]];
    const length = depth
      ? (2 * Math.hypot(deltaX, deltaY * depth)) / (from[2] + to[2])
      : Math.hypot(deltaX, deltaY);
    lengths.push(lengths[index - 1] + length);
  }
  return lengths;
}

/* ---------- Answer to the pointer ---------- */

const createSpriteState = () => ({
  phase: Math.random() * FULL_TURN,
  lean: 0, // how far the draught bends it, -1 to 1
  startled: 0, // fright of an animal, 0 to 1
  shiftX: 0, // balloons are pushed aside and come back
  shiftY: 0,
});

function pushSprite(part, state, { air, seconds }) {
  const [, , width, height] = part.sprite;
  const centreX = part.at[0] + part.corner[0] + width / 2;
  const centreY = part.at[1] + part.corner[1] + height / 2;
  const [pushX, pushY] = air.push(centreX, centreY, 1.3);
  const kept = Math.exp(-seconds / 0.7);
  state.lean = clamp(state.lean * kept + pushX * seconds * 5, -1, 1);
  state.startled = Math.max(state.startled * kept, Math.min(1, Math.hypot(pushX, pushY) * 3));
  const returning = Math.exp(-seconds / 2.5);
  state.shiftX = clamp(state.shiftX * returning + pushX * seconds * 260, -90, 90);
  state.shiftY = clamp(state.shiftY * returning + pushY * seconds * 200, -60, 60);
}

/* ---------- Drawing ---------- */

function drawSprite(context, part, state, frame) {
  pushSprite(part, state, frame);
  if (part.kind === 'wave') {
    drawWavingSprite(context, part, state, frame);
    return;
  }
  const { grid } = frame;
  const change = SPRITE_MOTIONS[part.kind](part, frame, state);
  const { x = 0, y = 0, angle = 0, scaleX = 1, scaleY = 1, opacity = 1 } = change;
  if (opacity <= 0) return;

  context.save();
  context.globalAlpha = opacity;
  const snap = (value) => (grid ? Math.round(value / grid) * grid : value);
  context.translate(part.at[0] + snap(x), part.at[1] + snap(y));
  if (grid) {
    context.scale(Math.sign(scaleX), 1);
  } else {
    context.rotate((angle * Math.PI) / 180);
    context.scale(scaleX, scaleY);
  }
  drawFromSheet(context, frame, part.sprite, part.corner);
  context.restore();
}

function drawFromSheet(context, { sheet, sheetScale }, [left, top, width, height], corner) {
  context.drawImage(
    sheet,
    left * sheetScale,
    top * sheetScale,
    width * sheetScale,
    height * sheetScale,
    corner[0],
    corner[1],
    width,
    height,
  );
}

/**
 * Flags, laundry and northern lights: drawn in strips that move one after the other. The strips
 * near the point `at` stay still. With `isCurtain` the strips also change their brightness.
 */
function drawWavingSprite(context, part, state, frame) {
  const { time, air, grid } = frame;
  const { height = 5, length = 90, seconds = 1.6, isCurtain = false } = part;
  const [left, top, width, spriteHeight] = part.sprite;
  const stripWidth = grid || Math.max(isCurtain ? 8 : 2, width / 60);
  const strength = isCurtain ? 1 : 0.4 + 0.8 * air.wind + Math.abs(state.lean) * 2;

  for (let start = 0; start < width; start += stripWidth) {
    const size = Math.min(stripWidth, width - start);
    const fromPivot = Math.abs(part.corner[0] + start + size / 2);
    const isHeld = isCurtain ? 1 : Math.min(1, fromPivot / (width * 0.6));
    const angle = (fromPivot / length - time / seconds) * FULL_TURN;
    const lift = height * strength * isHeld * Math.sin(angle);
    const shift = grid ? Math.round(lift / grid) * grid : lift;
    context.globalAlpha = isCurtain ? curtainBrightness(start, time, state.phase) : 1;
    drawFromSheet(
      context,
      frame,
      [left + start, top, size, spriteHeight],
      [part.at[0] + part.corner[0] + start, part.at[1] + part.corner[1] + shift],
    );
  }
  context.globalAlpha = 1;
}

function curtainBrightness(place, time, phase) {
  const slow = Math.sin(place / 230 - time * 0.33 + phase);
  const quick = Math.sin(place / 74 + time * 0.8 + phase * 2);
  return clamp(0.62 + 0.28 * slow + 0.16 * quick, 0.1, 1);
}
