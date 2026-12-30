/*
 * Quiet effects of the seasonal themes: snow, leaves, petals and so on. They fall slowly over the
 * page on a canvas that lets all clicks through. There are only a few of them at a time.
 */

const EFFECT_FRAMES_PER_SECOND = 30;
const AREA_PER_PIECE = 42000; // square pixels of the window
const MOST_PIECES = 38;

/*
 * colours   for the dark and the light mode
 * size      smallest and largest radius in pixels
 * fall      speed in pixels per second, negative values rise
 * swing     how far a piece drifts to the sides, in pixels
 * draw      draws one piece around the origin with the radius 1
 */
const SEASON_EFFECTS = {
  snow: {
    colours: { dark: ['#ffffff'], light: ['#9db4cc', '#b4c6d8'] },
    size: [1.4, 3.6],
    fall: 26,
    swing: 22,
    opacity: 0.6,
    draw: drawFlake,
  },
  frost: {
    colours: { dark: ['#cfe9ff', '#ffffff'], light: ['#8fb3cf', '#a9c6dc'] },
    size: [4, 7],
    fall: 17,
    swing: 26,
    opacity: 0.5,
    density: 0.5,
    spins: true,
    draw: drawCrystal,
  },
  leaves: {
    colours: { dark: ['#e08a3c', '#c95f30', '#e3b04b'], light: ['#cf7a2c', '#b9532a', '#d29a34'] },
    size: [5, 8.5],
    fall: 27,
    swing: 46,
    opacity: 0.55,
    density: 0.5,
    spins: true,
    draw: drawLeaf,
  },
  petals: {
    colours: { dark: ['#f6b3c8', '#fbd3df'], light: ['#eaa0b8', '#f0b7c9'] },
    size: [3.5, 6],
    fall: 23,
    swing: 42,
    opacity: 0.6,
    density: 0.6,
    spins: true,
    draw: drawPetal,
  },
  eggs: {
    colours: {
      dark: ['#f3d36b', '#9fd6b4', '#f2a9bd', '#a9c4f0'],
      light: ['#e2bd45', '#7fc09a', '#e892ab', '#8eaee4'],
    },
    size: [4.5, 7],
    fall: 19,
    swing: 24,
    opacity: 0.5,
    density: 0.4,
    spins: true,
    draw: drawEgg,
  },
  hearts: {
    colours: { dark: ['#f2798f', '#f7a8b6'], light: ['#dd6f86', '#e995a6'] },
    size: [4, 7],
    fall: -20,
    swing: 24,
    opacity: 0.45,
    density: 0.45,
    draw: drawHeart,
  },
  bats: {
    colours: { dark: ['#8d78a8', '#75628f'], light: ['#8b7a9c', '#a294b0'] },
    size: [7, 11],
    fall: -14,
    swing: 130,
    opacity: 0.5,
    density: 0.25,
    draw: drawBat,
  },
  fireflies: {
    colours: { dark: ['#ffe08a'], light: ['#e0b040'] },
    size: [2, 3.4],
    fall: -8,
    swing: 60,
    opacity: 0.6,
    density: 0.7,
    twinkles: true,
    draw: drawFlake,
  },
  stars: {
    colours: { dark: ['#f3d583', '#ffffff'], light: ['#cda43c', '#a9b0c8'] },
    size: [3, 6],
    fall: 14,
    swing: 16,
    opacity: 0.6,
    density: 0.7,
    twinkles: true,
    draw: drawStar,
  },
};

const seasonDisplay = {
  canvas: null,
  key: '', // effect and mode that are shown
  effect: null,
  pieces: [],
  isRunning: false,
  lastFrameTime: 0,
};

/* ---------- Shapes ---------- */

function drawFlake(context) {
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

/* ---------- Movement ---------- */

function createPiece(effect) {
  const [smallest, largest] = effect.size;
  const share = Math.random();
  const colours = effect.colours[currentMode()];
  return {
    x: Math.random(), // shares of the window
    y: Math.random(),
    radius: smallest + (largest - smallest) * share,
    speed: effect.fall * (0.6 + 0.6 * share), // large pieces seem nearer and fall faster
    phase: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 1.4,
    colour: colours[Math.floor(Math.random() * colours.length)],
  };
}

function drawPiece(context, piece, time) {
  const { effect } = seasonDisplay;
  const { x, y, radius, phase, spin, colour } = piece;
  const MARGIN = 20;
  const height = innerHeight + 2 * MARGIN;
  const left = x * innerWidth + effect.swing * Math.sin(time * 0.35 + phase);
  const top = ((((y * height + piece.speed * time) % height) + height) % height) - MARGIN;
  const twinkle = effect.twinkles ? 0.5 + 0.5 * Math.sin(time * 1.3 + phase * 3) : 1;

  context.save();
  context.translate(left, top);
  context.rotate(effect.spins ? phase + spin * time : 0.12 * Math.sin(time * 0.8 + phase));
  context.scale(radius, radius);
  context.globalAlpha = effect.opacity * twinkle;
  context.fillStyle = colour;
  context.strokeStyle = colour;
  effect.draw(context, Math.sin(time * 7 + phase));
  context.restore();
}

function drawSeasonFrame(now) {
  if (!seasonDisplay.isRunning) return;
  requestAnimationFrame(drawSeasonFrame);
  if (now - seasonDisplay.lastFrameTime < 1000 / EFFECT_FRAMES_PER_SECOND - 4) return;
  seasonDisplay.lastFrameTime = now;
  if (timer.isOpen) return; // the timer covers the page

  const { canvas } = seasonDisplay;
  const pixelRatio = Math.min(devicePixelRatio || 1, 2);
  const [width, height] = [innerWidth, innerHeight].map((size) => Math.round(size * pixelRatio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext('2d');
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, innerWidth, innerHeight);
  seasonDisplay.pieces.forEach((piece) => drawPiece(context, piece, now / 1000));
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
  const effect = SEASON_EFFECTS[season.effect];
  const count = Math.min(MOST_PIECES, (innerWidth * innerHeight) / AREA_PER_PIECE);
  seasonDisplay.effect = effect;
  seasonDisplay.pieces = Array.from({ length: Math.round(count * (effect.density ?? 1)) }, () =>
    createPiece(effect),
  );
  if (!seasonDisplay.canvas) {
    seasonDisplay.canvas = document.createElement('canvas');
    seasonDisplay.canvas.className = 'season-effect';
    seasonDisplay.canvas.setAttribute('aria-hidden', 'true');
    document.body.append(seasonDisplay.canvas);
  }
  if (seasonDisplay.isRunning) return;
  seasonDisplay.isRunning = true;
  requestAnimationFrame(drawSeasonFrame);
}
