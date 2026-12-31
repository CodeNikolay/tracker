/*
 * Things that move with the wind, shared by the seasonal effects behind the page and the pictures
 * of the timer: the wind itself, shapes, falling and drifting pieces, animals. The pictures only
 * know the wind, the effects also answer to the pointer, see season-effects.js.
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

/* ========== Shapes ========== */

/* Shapes of the things that drift through the air. Each is drawn around the origin, radius 1. */

function drawDisc(context) {
  context.beginPath();
  context.arc(0, 0, 1, 0, Math.PI * 2);
  context.fill();
}

function drawCrystal(context) {
  context.lineWidth = 0.17;
  context.lineCap = 'round';
  context.beginPath();
  for (let arm = 0; arm < 6; arm += 1) {
    context.rotate(Math.PI / 3);
    context.moveTo(0, 0);
    context.lineTo(0, -1);
    context.moveTo(-0.28, -0.88);
    context.lineTo(0, -0.6);
    context.lineTo(0.28, -0.88);
  }
  context.stroke();
}

function drawLeaf(context) {
  context.beginPath();
  context.moveTo(0, -1);
  context.bezierCurveTo(0.8, -0.5, 0.7, 0.4, 0, 0.8);
  context.bezierCurveTo(-0.7, 0.4, -0.8, -0.5, 0, -1);
  context.fill();
  context.lineWidth = 0.13;
  context.beginPath();
  context.moveTo(0, 0.7);
  context.lineTo(0.1, 1.25);
  context.stroke();
}

function drawPetal(context) {
  context.beginPath();
  context.moveTo(0, 1);
  context.bezierCurveTo(-0.95, 0.35, -0.7, -0.8, -0.12, -0.9);
  context.lineTo(0, -0.68);
  context.lineTo(0.12, -0.9);
  context.bezierCurveTo(0.7, -0.8, 0.95, 0.35, 0, 1);
  context.fill();
}

function drawEgg(context) {
  context.beginPath();
  context.moveTo(0, -1);
  context.bezierCurveTo(0.6, -1, 0.85, -0.05, 0.75, 0.35);
  context.bezierCurveTo(0.6, 1, -0.6, 1, -0.75, 0.35);
  context.bezierCurveTo(-0.85, -0.05, -0.6, -1, 0, -1);
  context.fill();
  context.strokeStyle = '#ffffff';
  context.lineWidth = 0.16;
  context.beginPath();
  context.moveTo(-0.7, 0.05);
  context.lineTo(-0.35, 0.25);
  context.lineTo(0, 0.05);
  context.lineTo(0.35, 0.25);
  context.lineTo(0.7, 0.05);
  context.stroke();
}

function drawHeart(context) {
  context.beginPath();
  context.moveTo(0, 0.95);
  context.bezierCurveTo(-1.5, -0.1, -0.85, -1.15, 0, -0.45);
  context.bezierCurveTo(0.85, -1.15, 1.5, -0.1, 0, 0.95);
  context.fill();
}

/** `beat` goes from -1 to 1 while the wings move down and up. */
function drawBat(context, beat) {
  const tip = -0.15 - beat * 0.45;
  context.beginPath();
  context.moveTo(0, 0.32);
  for (const side of [1, -1]) {
    const x = (value) => value * side;
    if (side === -1) context.moveTo(0, 0.32);
    context.quadraticCurveTo(x(0.25), 0.05, x(0.5), 0.25);
    context.quadraticCurveTo(x(0.7), 0, x(1), tip + 0.2);
    context.quadraticCurveTo(x(0.75), tip - 0.15, x(0.18), -0.12);
    context.lineTo(x(0.13), -0.4);
    context.lineTo(0, -0.24);
  }
  context.fill();
}

function drawStar(context) {
  context.beginPath();
  for (let point = 0; point < 8; point += 1) {
    const radius = point % 2 ? 0.26 : 1;
    const angle = (point * Math.PI) / 4;
    context.lineTo(Math.sin(angle) * radius, -Math.cos(angle) * radius);
  }
  context.closePath();
  context.fill();
}

function drawBubble(context) {
  context.lineWidth = 0.22;
  context.beginPath();
  context.arc(0, 0, 0.88, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.arc(-0.35, -0.35, 0.2, 0, Math.PI * 2);
  context.fill();
}

/** A bird from afar. `beat` goes from -1 to 1 while the wings move down and up. */
function drawBird(context, beat) {
  const tip = -0.3 - beat * 0.55;
  context.lineWidth = 0.2;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(-1, tip);
  context.quadraticCurveTo(-0.5, tip * 0.6 - 0.4, 0, 0);
  context.quadraticCurveTo(0.5, tip * 0.6 - 0.4, 1, tip);
  context.stroke();
}

/* ========== Pieces ========== */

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

/* ========== Animals ========== */

/*
 * Animals that move on their own: bats, birds and fish. They follow their own course. Behind
 * the page they avoid the pointer in the manner of their kind and find back afterwards.
 *
 * speed      usual speed per second, in units of the surface
 * hurry      how many times faster it avoids the pointer
 * restless   how often per second a new direction is taken, bats zigzag and fish hardly do
 * agility    how quickly it turns to the new direction, share per second
 * calmDown   seconds until a frightened animal is calm again
 * beats      wing beats per second when calm and in flight
 */

const FLYER_KINDS = {
  bat: {
    speed: 74,
    hurry: 1.9,
    restless: 2.2,
    agility: 5,
    calmDown: 1.5,
    beats: [2.6, 6.5],
  },
  bird: {
    speed: 34,
    hurry: 1.8,
    restless: 0.18,
    agility: 2.4,
    calmDown: 2.2,
    beats: [1.1, 4.2],
  },
  fish: {
    speed: 26,
    hurry: 1.8,
    restless: 0.14,
    agility: 4,
    calmDown: 0.9,
    beats: [0.8, 3],
  },
};

/** `heading` is 1 for animals that travel to the right and -1 for the others. */
function createFlyer(kind, { x, y, size, heading = 1 }) {
  return {
    x,
    y,
    size,
    heading,
    homeY: y,
    speedX: kind.speed * heading,
    speedY: 0,
    climb: 0, // vertical part of the current direction, -1 to 1
    pace: 0.8 + Math.random() * 0.4,
    restingSeconds: 0, // time until it comes in again after it has left
    fear: 0,
    fleeX: 0,
    fleeY: 0,
    beat: Math.random() * Math.PI * 2,
    phase: Math.random() * Math.PI * 2,
  };
}

/** `range` is { left, width, top, height }. An animal that has left it comes back after a while. */
function moveFlyer(flyer, kind, range, air, seconds) {
  if (flyer.restingSeconds > 0) {
    flyer.restingSeconds -= seconds;
    return;
  }
  const { unit } = air;
  const [awayX, awayY] = air.push(flyer.x, flyer.y);
  const fright = Math.hypot(awayX, awayY);
  if (fright > 0.03) {
    flyer.fear = Math.min(1, flyer.fear + fright * 4 * seconds);
    flyer.fleeX = awayX / fright;
    flyer.fleeY = awayY / fright;
  }
  flyer.fear *= Math.exp(-seconds / kind.calmDown);

  // A bat changes its mind several times per second, a bird only now and then
  const restlessness = kind.restless * (1 + flyer.fear * 1.5);
  if (Math.random() < restlessness * seconds) flyer.climb = Math.random() * 2 - 1;
  const backHome = clamp((flyer.homeY - flyer.y) / (90 * unit), -1, 1);
  const wander = clamp(flyer.climb * 0.8 + backHome * 0.9, -1, 1);

  const calm = 1 - Math.min(1, flyer.fear * 1.6);
  const speed = kind.speed * flyer.pace * (1 + flyer.fear * (kind.hurry - 1));
  const steadiness = 1 / (1 + kind.restless);
  const wantedX = speed * (calm * flyer.heading + (1 - calm) * flyer.fleeX);
  const climbing = calm * wander * (0.75 - 0.5 * steadiness);
  const dodging = (1 - calm) * (flyer.fleeY + flyer.climb * 0.7 * (1 - steadiness));
  const wantedY = speed * (climbing + dodging);
  const turning = 1 - Math.exp(-kind.agility * (1 + flyer.fear * 2) * seconds);
  flyer.speedX += (wantedX - flyer.speedX) * turning;
  flyer.speedY += (wantedY - flyer.speedY) * turning;

  flyer.x += flyer.speedX * unit * seconds;
  const hasLeft = flyer.x < range.left || flyer.x > range.left + range.width;
  if (hasLeft) returnLater(flyer, kind, range);
  flyer.y += flyer.speedY * unit * seconds;
  flyer.y = clamp(flyer.y, range.top, range.top + range.height);

  const [calmBeats, hastyBeats] = kind.beats;
  const beats = calmBeats + (hastyBeats - calmBeats) * flyer.fear;
  flyer.beat += beats * Math.PI * 2 * seconds;
}

/** Sends an animal back after a few seconds, from either side and at another height. */
function returnLater(flyer, kind, { left, width }) {
  flyer.restingSeconds = 1 + Math.random() * 6;
  flyer.heading = Math.random() < 0.5 ? 1 : -1;
  flyer.x = flyer.heading > 0 ? left : left + width;
  flyer.y = flyer.homeY;
  flyer.speedX = kind.speed * flyer.heading;
  flyer.speedY = 0;
  flyer.fear = 0;
}

/** Position of the wings from -1 to 1. A calm animal stops now and then to glide. */
function wingPosition(flyer, time) {
  const isGliding = flyer.fear < 0.1 && Math.sin(time * 0.5 + flyer.phase) > 0.45;
  return isGliding ? 0.35 : Math.sin(flyer.beat);
}
