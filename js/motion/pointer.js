/*
 * The gentle draught that the mouse or a finger leaves behind. Only the seasonal effects behind the
 * page answer to it, the pictures of the timer do not.
 */

const DRAUGHT = {
  radius: 150, // CSS pixels around the pointer
  fastest: 700, // pixels per second that count as the strongest movement
  swelling: 0.18, // seconds until the draught follows a movement
  fading: 0.5, // seconds until it has mostly settled again
};

const pointer = { x: -9999, y: -9999, lastX: null, lastY: null };
const draught = { strength: 0, alongX: 0, alongY: 0 };

function trackPointer(event) {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
}

document.addEventListener('pointermove', trackPointer, { passive: true });

/** Lets the draught follow the pointer. It changes evenly, however jerky the hand moves. */
function moveDraught(seconds) {
  const movedX = pointer.x - (pointer.lastX ?? pointer.x);
  const movedY = pointer.y - (pointer.lastY ?? pointer.y);
  const isFirstMove = pointer.lastX === null || pointer.lastX < -9000;
  pointer.lastX = pointer.x;
  pointer.lastY = pointer.y;
  if (isFirstMove || seconds <= 0) return;

  const speed = Math.hypot(movedX, movedY) / seconds;
  const wanted = Math.min(1, speed / DRAUGHT.fastest);
  const duration = wanted > draught.strength ? DRAUGHT.swelling : DRAUGHT.fading;
  const share = 1 - Math.exp(-seconds / duration);
  draught.strength += (wanted - draught.strength) * share;
  if (!speed) return;
  draught.alongX += (movedX / seconds / speed - draught.alongX) * share;
  draught.alongY += (movedY / seconds / speed - draught.alongY) * share;
}

/** Direction and strength (0 to 1) in which the pointer pushes something at this place. */
function pushOfPointer(x, y) {
  if (draught.strength < 0.01) return [0, 0];
  const [awayX, awayY] = [x - pointer.x, y - pointer.y];
  const distance = Math.hypot(awayX, awayY);
  if (distance > DRAUGHT.radius) return [0, 0];
  // Without an edge: the force begins softly at the radius
  const force = draught.strength * (1 - (distance / DRAUGHT.radius) ** 2) ** 2;
  const directionX = (0.7 * awayX) / Math.max(distance, 20) + 0.5 * draught.alongX;
  const directionY = (0.7 * awayY) / Math.max(distance, 20) + 0.5 * draught.alongY;
  return [directionX * force, directionY * force];
}

/** The air behind the page. The wind turns now and then, so that nothing gathers on one side. */
const pageAir = (time) => ({
  time,
  unit: 1,
  wind: windAt(time) - 0.6,
  isSteady: false,
  push: pushOfPointer,
});
