/*
 * Light things that drift through the air: snow, leaves, petals and so on. Everything drifts
 * with the wind. Behind the page it also gives way to the pointer, gently and each in its own way:
 * a snowflake is carried along, a leaf turns, an egg starts to roll and a firefly goes dark.
 *
 * Lengths and speeds are measured in CSS pixels, or in the unit of the surface.
 *
 * fall         speed downwards per second, negative values rise
 * swing        how far a piece drifts to the sides on its own
 * windShare    speed that a steady wind gives it
 * lightness    speed that a strong draught of the pointer gives it
 * spins        turns slowly all the time
 * tumbles      turns over in the air, so that it is seen from the edge now and then
 * excited      what the pointer changes besides the speed: rolls, swells, flares or hides
 */
const PIECE_KINDS = {
  snow: { draw: drawFlake, fall: 26, swing: 22, windShare: 34, lightness: 400 },
  crystals: {
    draw: drawCrystal,
    fall: 17,
    swing: 26,
    windShare: 30,
    lightness: 370,
    spins: true,
  },
  leaves: {
    draw: drawLeaf,
    fall: 27,
    swing: 46,
    windShare: 40,
    lightness: 50,
    spins: true,
    tumbles: true,
  },
  petals: {
    draw: drawPetal,
    fall: 23,
    swing: 42,
    windShare: 36,
    lightness: 55,
    spins: true,
    tumbles: true,
  },
  eggs: {
    draw: drawEgg,
    fall: 19,
    swing: 24,
    windShare: 6,
    lightness: 24,
    spins: true,
    excited: 'rolls',
  },
  hearts: {
    draw: drawHeart,
    fall: -20,
    swing: 24,
    windShare: 14,
    lightness: 34,
    excited: 'swells',
  },
  stars: {
    draw: drawStar,
    fall: 14,
    swing: 16,
    windShare: 6,
    lightness: 20,
    twinkles: true,
    excited: 'flares',
  },
  fireflies: {
    draw: drawDisc,
    fall: -8,
    swing: 60,
    windShare: 3,
    lightness: 60,
    twinkles: true,
    excited: 'hides',
  },
  dust: {
    draw: drawDisc,
    fall: -3,
    swing: 34,
    windShare: 14,
    lightness: 50,
    twinkles: true,
  },
  embers: {
    draw: drawDisc,
    fall: -46,
    swing: 30,
    windShare: 26,
    lightness: 50,
    twinkles: true,
  },
  bubbles: {
    draw: drawBubble,
    fall: -38,
    swing: 14,
    windShare: 0,
    lightness: 30,
  },
};

/** Small flakes are dots in the distance, larger ones show their arms. */
function drawFlake(context, piece) {
  if (piece.radius > 3.2) drawCrystal(context);
  else drawDisc(context);
}

const PUSH_SECONDS = 0.3; // time in which a piece takes up the speed of the draught
const CALM_SECONDS = 1.3; // and in which it loses it again
const LONGEST_BREAK = 5; // seconds until a new piece comes for one that has left

/** `area` is { left, top, width, height }. */
function createPiece(kind, { area, colours, size: [smallest, largest], speed = 1 }) {
  const share = Math.random();
  return {
    x: area.left + Math.random() * area.width,
    y: area.top + Math.random() * area.height,
    radius: smallest + (largest - smallest) * share,
    // Large pieces seem nearer and move faster
    pace: (0.6 + 0.6 * share) * speed,
    phase: Math.random() * Math.PI * 2,
    turn: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 1.4,
    colour: colours[Math.floor(Math.random() * colours.length)],
    pushX: 0,
    pushY: 0,
    excitement: 0,
    restingSeconds: 0, // a new piece that has not come in yet
  };
}

function movePiece(piece, kind, area, air, seconds) {
  if (piece.restingSeconds > 0) {
    piece.restingSeconds -= seconds;
    return;
  }
  const { unit, time } = air;
  const [pushX, pushY] = air.push(piece.x, piece.y);
  const force = Math.min(1, Math.hypot(pushX, pushY));
  const approach = (value, wanted) => {
    const duration = force > 0.01 ? PUSH_SECONDS : CALM_SECONDS;
    return value + (wanted - value) * (1 - Math.exp(-seconds / duration));
  };
  piece.pushX = approach(piece.pushX, pushX * kind.lightness);
  piece.pushY = approach(piece.pushY, pushY * kind.lightness);
  piece.excitement = approach(piece.excitement, force);

  const swing = kind.swing * 0.35 * Math.cos(time * 0.35 + piece.phase);
  const speedX = (kind.windShare * air.wind + swing) * piece.pace + piece.pushX;
  const speedY = kind.fall * piece.pace + piece.pushY;
  piece.x += speedX * unit * seconds;
  piece.y += speedY * unit * seconds;
  if (!isInside(piece, area)) sendNewPiece(piece, kind, area, air);

  const pushedSpin = kind.excited === 'rolls' ? 4 : 1.2;
  const direction = piece.pushX < 0 ? -1 : 1;
  piece.turn += (piece.spin + direction * piece.excitement * pushedSpin) * seconds;
}

function isInside({ x, y }, { left, top, width, height }) {
  return x >= left && x <= left + width && y >= top && y <= top + height;
}

/**
 * What has left the area stays away. After a while a new piece comes in from where such things
 * come: from above, or from below if they rise, and in a steady wind also from its side.
 */
function sendNewPiece(piece, kind, area, { wind, isSteady }) {
  const sideways = Math.abs(kind.windShare * wind) * area.height;
  const upright = Math.abs(kind.fall) * area.width;
  const comesFromSide = isSteady && Math.random() * (sideways + upright) < sideways;
  piece.x = area.left + Math.random() * area.width;
  piece.y = area.top + Math.random() * area.height;
  if (comesFromSide) piece.x = wind > 0 ? area.left : area.left + area.width;
  else piece.y = kind.fall > 0 ? area.top : area.top + area.height;
  piece.pushX = 0;
  piece.pushY = 0;
  piece.excitement = 0;
  piece.restingSeconds = Math.random() * LONGEST_BREAK;
}

function wrap(value, start, length) {
  return start + ((((value - start) % length) + length) % length);
}

function drawPiece(context, piece, kind, time, opacity) {
  if (piece.restingSeconds > 0) return;
  const { x, y, radius, phase, excitement, colour } = piece;
  let size = radius;
  let strength = kind.twinkles ? 0.5 + 0.5 * Math.sin(time * 1.3 + phase * 3) : 1;
  if (kind.excited === 'swells') size *= 1 + 0.45 * excitement;
  if (kind.excited === 'flares') {
    size *= 1 + 0.6 * excitement;
    strength += (1 - strength) * excitement;
  }
  if (kind.excited === 'hides') strength *= 1 - excitement;

  context.save();
  context.translate(x, y);
  context.rotate(kind.spins ? piece.turn : 0.12 * Math.sin(time * 0.8 + phase));
  const visibleWidth = kind.tumbles ? 0.35 + 0.65 * Math.abs(Math.cos(time * 0.9 + phase)) : 1;
  context.scale(size * visibleWidth, size);
  context.globalAlpha = opacity * strength;
  context.fillStyle = colour;
  context.strokeStyle = colour;
  kind.draw(context, piece);
  context.restore();
}
