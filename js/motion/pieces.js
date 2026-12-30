/*
 * Light things that drift through the air: snow, leaves, petals and so on. Everything answers to
 * the wind and to the pointer in its own way: a snowflake is blown away at once, a leaf tumbles,
 * an egg only starts to roll and a firefly darts off and goes dark.
 *
 * Lengths and speeds are measured in CSS pixels, or in the unit of the surface.
 *
 * fall         speed downwards per second, negative values rise
 * swing        how far a piece drifts to the sides on its own
 * windShare    speed that a steady wind gives it
 * lightness    speed that a strong draught of the pointer gives it
 * calming      seconds until it has lost that speed again
 * spins        turns slowly all the time
 * tumbles      turns over in the air, so that it is seen from the edge now and then
 * excited      what the pointer changes besides the speed: rolls, swells, flares or hides
 */
const PIECE_KINDS = {
  snow: { draw: drawFlake, fall: 26, swing: 22, windShare: 34, lightness: 620, calming: 0.9 },
  crystals: {
    draw: drawCrystal,
    fall: 17,
    swing: 26,
    windShare: 30,
    lightness: 560,
    calming: 1,
    spins: true,
  },
  leaves: {
    draw: drawLeaf,
    fall: 27,
    swing: 46,
    windShare: 40,
    lightness: 430,
    calming: 0.7,
    spins: true,
    tumbles: true,
  },
  petals: {
    draw: drawPetal,
    fall: 23,
    swing: 42,
    windShare: 36,
    lightness: 480,
    calming: 0.8,
    spins: true,
    tumbles: true,
  },
  eggs: {
    draw: drawEgg,
    fall: 19,
    swing: 24,
    windShare: 6,
    lightness: 170,
    calming: 0.5,
    spins: true,
    excited: 'rolls',
  },
  hearts: {
    draw: drawHeart,
    fall: -20,
    swing: 24,
    windShare: 14,
    lightness: 260,
    calming: 0.8,
    excited: 'swells',
  },
  stars: {
    draw: drawStar,
    fall: 14,
    swing: 16,
    windShare: 6,
    lightness: 150,
    calming: 0.8,
    twinkles: true,
    excited: 'flares',
  },
  fireflies: {
    draw: drawDisc,
    fall: -8,
    swing: 60,
    windShare: 3,
    lightness: 520,
    calming: 0.35,
    twinkles: true,
    excited: 'hides',
  },
  dust: {
    draw: drawDisc,
    fall: -3,
    swing: 34,
    windShare: 14,
    lightness: 380,
    calming: 1.2,
    twinkles: true,
  },
  embers: {
    draw: drawDisc,
    fall: -46,
    swing: 30,
    windShare: 26,
    lightness: 420,
    calming: 0.6,
    twinkles: true,
  },
  bubbles: {
    draw: drawBubble,
    fall: -38,
    swing: 14,
    windShare: 0,
    lightness: 210,
    calming: 0.5,
  },
};

/** Small flakes are dots in the distance, larger ones show their arms. */
function drawFlake(context, piece) {
  if (piece.radius > 3.2) drawCrystal(context);
  else drawDisc(context);
}

/**
 * `area` is { left, top, width, height }. Pieces that leave it on one side come in again on the
 * other side.
 */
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
  };
}

function movePiece(piece, kind, area, air, seconds) {
  const { unit, time } = air;
  const [draughtX, draughtY] = air.push(piece.x, piece.y);
  const draught = Math.hypot(draughtX, draughtY);
  const answer = Math.min(1, seconds * 9);
  piece.pushX += draughtX * kind.lightness * answer;
  piece.pushY += draughtY * kind.lightness * answer;
  const kept = Math.exp(-seconds / kind.calming);
  piece.pushX *= kept;
  piece.pushY *= kept;
  piece.excitement = Math.max(
    piece.excitement * Math.exp(-seconds / 0.9),
    Math.min(1, draught * 2),
  );

  const swing = kind.swing * 0.35 * Math.cos(time * 0.35 + piece.phase);
  const speedX = (kind.windShare * air.wind + swing) * piece.pace + piece.pushX;
  const speedY = kind.fall * piece.pace + piece.pushY;
  piece.x = wrap(piece.x + speedX * unit * seconds, area.left, area.width);
  piece.y = wrap(piece.y + speedY * unit * seconds, area.top, area.height);

  const pushedSpin = kind.excited === 'rolls' ? 9 : 2.5;
  const direction = piece.pushX < 0 ? -1 : 1;
  piece.turn += (piece.spin + direction * piece.excitement * pushedSpin) * seconds;
}

function wrap(value, start, length) {
  return start + ((((value - start) % length) + length) % length);
}

function drawPiece(context, piece, kind, time, opacity) {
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
