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
