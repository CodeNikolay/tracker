/*
 * Quiet effects of the seasonal themes: snow, leaves, petals, bats and so on. They move on a canvas
 * behind the content of the page and drift with the wind. Only here something answers to the
 * pointer, and only gently. There are only a few pieces at a time. How each kind moves is described
 * in js/motion.js.
 */

const AREA_PER_PIECE = 21000; // square pixels of the window
const MOST_PIECES = 76;

/*
 * pieces    kind of the falling pieces, see PIECE_KINDS
 * flyers    kind of the animals, see FLYER_KINDS
 * colours   for the dark and the light mode
 * size      smallest and largest radius in pixels
 * density   share of the usual number
 */
const SEASON_EFFECTS = {
  crystals: {
    pieces: 'crystals',
    colours: { dark: ['#cfe9ff', '#ffffff'], light: ['#8fb3cf', '#a9c6dc'] },
    size: [3.5, 8],
    opacity: 0.6,
    density: 0.9,
  },
  leaves: {
    pieces: 'leaves',
    colours: { dark: ['#e08a3c', '#c95f30', '#e3b04b'], light: ['#cf7a2c', '#b9532a', '#d29a34'] },
    size: [5, 8.5],
    opacity: 0.6,
    density: 0.55,
  },
  petals: {
    pieces: 'petals',
    colours: { dark: ['#f6b3c8', '#fbd3df'], light: ['#eaa0b8', '#f0b7c9'] },
    size: [3.5, 6],
    opacity: 0.65,
    density: 0.7,
  },
  eggs: {
    pieces: 'eggs',
    colours: {
      dark: ['#f3d36b', '#9fd6b4', '#f2a9bd', '#a9c4f0'],
      light: ['#e2bd45', '#7fc09a', '#e892ab', '#8eaee4'],
    },
    size: [4.5, 7],
    opacity: 0.55,
    density: 0.45,
  },
  hearts: {
    pieces: 'hearts',
    colours: { dark: ['#f2798f', '#f7a8b6'], light: ['#dd6f86', '#e995a6'] },
    size: [4, 7],
    opacity: 0.5,
    density: 0.5,
  },
  bats: {
    flyers: 'bat',
    colours: { dark: ['#8d78a8', '#75628f'], light: ['#8b7a9c', '#a294b0'] },
    size: [8, 14],
    opacity: 0.7,
    density: 0.16,
  },
  fireflies: {
    pieces: 'fireflies',
    colours: { dark: ['#ffe08a'], light: ['#e0b040'] },
    size: [2, 3.4],
    opacity: 0.7,
    density: 0.75,
  },
  stars: {
    pieces: 'stars',
    colours: { dark: ['#f3d583', '#ffffff'], light: ['#cda43c', '#a9b0c8'] },
    size: [3, 6],
    opacity: 0.65,
    density: 0.75,
  },
};

const seasonDisplay = {
  canvas: null,
  key: '', // effect and mode that are shown
  effect: null,
  colours: [],
  pieces: [],
  flyers: [],
  isRunning: false,
  lastFrameTime: 0,
};

/* ---------- Movement ---------- */

const EFFECT_MARGIN = 24; // pixels outside the window, there pieces disappear for good

const effectArea = () => ({
  left: -EFFECT_MARGIN,
  top: -EFFECT_MARGIN,
  width: innerWidth + 2 * EFFECT_MARGIN,
  height: innerHeight + 2 * EFFECT_MARGIN,
});

/** Fills the window with the pieces or animals of an effect. */
function fillEffect(effect) {
  const area = effectArea();
  const colours = effect.colours[currentMode()];
  const usualCount = Math.min(MOST_PIECES, (innerWidth * innerHeight) / AREA_PER_PIECE);
  const count = Math.round(usualCount * effect.density);
  const isAnimal = Boolean(effect.flyers);

  seasonDisplay.effect = effect;
  seasonDisplay.pieces = Array.from({ length: isAnimal ? 0 : count }, () =>
    createPiece(PIECE_KINDS[effect.pieces], { area, colours, size: effect.size }),
  );
  seasonDisplay.flyers = Array.from({ length: isAnimal ? count : 0 }, (_, index) => {
    const [smallest, largest] = effect.size;
    const flyer = createFlyer(FLYER_KINDS[effect.flyers], {
      x: Math.random() * innerWidth,
      y: (0.06 + 0.8 * Math.random()) * innerHeight,
      size: smallest + (largest - smallest) * Math.random(),
      heading: index % 2 ? 1 : -1,
    });
    return { ...flyer, colour: colours[index % colours.length] };
  });
}

function drawFlyingBat(context, bat, time) {
  const banking = clamp(bat.speedX / 260, -0.5, 0.5);
  context.save();
  context.translate(bat.x, bat.y);
  context.rotate(banking + 0.1 * Math.sin(time * 3 + bat.phase));
  context.scale(bat.size, bat.size);
  context.globalAlpha = seasonDisplay.effect.opacity;
  context.fillStyle = bat.colour;
  drawBat(context, wingPosition(bat, time));
  context.restore();
}

function drawSeasonFrame(now) {
  if (!seasonDisplay.isRunning) return;
  requestAnimationFrame(drawSeasonFrame);
  const elapsed = now - seasonDisplay.lastFrameTime;
  seasonDisplay.lastFrameTime = now;
  if (timer.isOpen) return; // the timer covers the page

  const { canvas, effect, pieces, flyers } = seasonDisplay;
  const pixelRatio = Math.min(devicePixelRatio || 1, 2);
  const [width, height] = [innerWidth, innerHeight].map((size) => Math.round(size * pixelRatio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext('2d');
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, innerWidth, innerHeight);

  const time = now / 1000;
  const seconds = Math.min(elapsed, 100) / 1000;
  moveDraught(seconds);
  const air = pageAir(time);
  const area = effectArea();
  for (const piece of pieces) {
    const kind = PIECE_KINDS[effect.pieces];
    movePiece(piece, kind, area, air, seconds);
    drawPiece(context, piece, kind, time, effect.opacity);
  }
  for (const bat of flyers) {
    moveFlyer(bat, FLYER_KINDS[effect.flyers], area, air, seconds);
    if (bat.restingSeconds <= 0) drawFlyingBat(context, bat, time);
  }
}

/* ---------- Interface ---------- */

/** Starts, changes or removes the effect, depending on the settings and the date. */
function updateSeasonEffect() {
  const season = currentSeason();
  const { matches: prefersStillness } = matchMedia('(prefers-reduced-motion: reduce)');
  const isShown = season && preferences.seasonEffects && !prefersStillness;
  const key = isShown ? `${season.effect}-${currentMode()}` : '';
  if (seasonDisplay.key === key) return;
  seasonDisplay.key = key;

  if (!isShown) {
    seasonDisplay.isRunning = false;
    seasonDisplay.canvas?.remove();
    seasonDisplay.canvas = null;
    return;
  }
  fillEffect(SEASON_EFFECTS[season.effect]);
  if (!seasonDisplay.canvas) {
    seasonDisplay.canvas = document.createElement('canvas');
    seasonDisplay.canvas.className = 'season-effect';
    seasonDisplay.canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(seasonDisplay.canvas);
  }
  if (seasonDisplay.isRunning) return;
  seasonDisplay.isRunning = true;
  requestAnimationFrame(drawSeasonFrame);
}

/* ========== Pointer ========== */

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
