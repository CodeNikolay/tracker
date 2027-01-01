/*
 * A 3D scene that can be turned: camera, dragging with inertia and drawing. While the scene plays
 * it is drawn all the time, otherwise only when something has changed. Used by the study timer.
 */

const PITCH_LIMITS = [6, 64]; // degrees above the horizon
const ZOOM_LIMITS = [0.7, 2.6];
const DEGREES_PER_PIXEL = 0.32;
const INERTIA = 0.93; // speed that is left after one frame
const MAX_PIXEL_RATIO = 2;
const SLIDE_DURATION = 380; // ms, the same as --panel-motion in css/timer.css
const FRAMES_PER_SECOND = 30; // while the scene plays

const WIND_SPEED = 3.4; // in 1/72 of the radius of the scene per second

const LIGHT_COLOURS = {
  dot: [1, 0.86, 0.32],
  dotCore: [1, 0.98, 0.86],
  dotEdge: [0.32, 0.17, 0.06],
  station: [1, 0.97, 0.88],
  glass: [0.86, 0.94, 1],
};

/** `onDraw` is called after every drawing, for example to move labels. */
function createSceneView({ canvas, backdrop, onDraw }) {
  const renderer = createRenderer(canvas);
  if (!renderer) return null;

  const view = { yaw: 0, pitch: 30, zoom: 1 };
  const speed = { yaw: 0, pitch: 0 };
  // Part of the canvas that is not covered by the panel, in CSS pixels
  let freeArea = { left: 0, top: 0, right: 0, bottom: 0 };
  let areaMove = null; // { from, to, startTime } while the object slides to another place
  let model = null;
  let marks = []; // positions of the stations
  let dotPosition = null;
  let camera = null;
  let isDragging = false;
  let isFrameRequested = false;
  let isPlaying = false;
  let playedSeconds = 0;
  let blown = 0; // how far the wind has carried things so far
  let lastFrameTime = 0;

  /* ---------- Camera ---------- */

  function directionToCamera({ yaw, pitch }) {
    const [yawAngle, pitchAngle] = [yaw, pitch].map((degrees) => (degrees * Math.PI) / 180);
    return [
      Math.sin(yawAngle) * Math.cos(pitchAngle),
      -Math.cos(yawAngle) * Math.cos(pitchAngle),
      Math.sin(pitchAngle),
    ];
  }

  /** Distance from which the whole object fits into the free area, from whatever side. */
  function fittingDistance(freeWidth, freeHeight) {
    const halfHeight = Math.tan(FIELD_OF_VIEW / 2) * (freeHeight / canvas.clientHeight);
    const halfWidth = halfHeight * (freeWidth / freeHeight);
    const pitch = (model.view.pitch * Math.PI) / 180;
    const [cosine, sine] = [Math.cos(pitch), Math.sin(pitch)];

    // For a ring of the object: its widest points, its nearest and its farthest point
    const distances = model.outline.flatMap(({ reach, height }) => [
      reach / halfWidth + height * sine,
      Math.abs(height * cosine - reach * sine) / halfHeight + height * sine + reach * cosine,
      Math.abs(height * cosine + reach * sine) / halfHeight + height * sine - reach * cosine,
    ]);
    return Math.max(...distances) * 1.06;
  }

  function moveFreeArea() {
    if (!areaMove) return;
    const { from, to, startTime } = areaMove;
    const progress = clamp((performance.now() - startTime) / SLIDE_DURATION, 0, 1);
    const eased = 1 - (1 - progress) ** 3;
    freeArea = {};
    for (const side in to) freeArea[side] = from[side] + (to[side] - from[side]) * eased;
    if (progress === 1) areaMove = null;
    else requestDraw();
  }

  function updateCamera() {
    moveFreeArea();
    const { clientWidth, clientHeight } = canvas;
    const freeWidth = Math.max(80, clientWidth - freeArea.left - freeArea.right);
    const freeHeight = Math.max(80, clientHeight - freeArea.top - freeArea.bottom);
    const distance = fittingDistance(freeWidth, freeHeight) / view.zoom;
    const direction = directionToCamera(view);
    const position = model.center.map((value, axis) => value + direction[axis] * distance);

    const near = Math.max(distance - model.radius * 2, distance * 0.05);
    const projection = perspectiveMatrix(
      FIELD_OF_VIEW,
      clientWidth / clientHeight,
      near,
      distance + model.radius * 2.5,
    );
    // Moves the centre of the picture into the middle of the free area
    projection[8] = (freeArea.right - freeArea.left) / clientWidth;
    projection[9] = (freeArea.top - freeArea.bottom) / clientHeight;

    const matrix = multiplyMatrices(projection, lookAtMatrix(position, model.center));
    const pixelsPerUnit = canvas.height / (2 * Math.tan(FIELD_OF_VIEW / 2) * distance);
    camera = { position, matrix, pixelsPerUnit };
  }

  /* ---------- Drawing ---------- */

  function spots() {
    const pixelRatio = canvas.width / canvas.clientWidth;
    const scale = pixelRatio * clamp(canvas.clientHeight / 700, 0.6, 1.25);
    const lamps = model.glows.map((lamp) => ({
      at: lamp.at,
      size: lamp.size,
      color: lamp.color,
      opacity: (model.lampStrength ?? 0.4) * lampBrightness(lamp, playedSeconds),
      softness: 1,
      lift: 0.002,
    }));
    const stations = marks.map((at) => ({
      at,
      radius: 6 * scale,
      color: LIGHT_COLOURS.station,
      opacity: 0.95,
      hiddenOpacity: 0.25,
      softness: 0.25,
    }));
    const globes = [model.globe].filter(Boolean).map(({ at, radius }) => ({
      at,
      size: radius * 1.005,
      color: LIGHT_COLOURS.glass,
      opacity: 0.8,
      softness: 1,
      isGlass: true,
    }));
    if (!dotPosition) return [...lamps, ...globes, ...stations];

    const dotLayer = (radius, color, opacity, softness, lift) => ({
      at: dotPosition,
      radius: radius * scale,
      color,
      opacity,
      hiddenOpacity: opacity * 0.4,
      softness,
      lift,
    });
    return [
      ...lamps,
      ...globes,
      ...stations,
      dotLayer(34, LIGHT_COLOURS.dot, 0.75, 1, 0.0008),
      dotLayer(11, LIGHT_COLOURS.dotEdge, 0.6, 0.2, 0.001),
      dotLayer(9, LIGHT_COLOURS.dot, 1, 0.15, 0.0012),
      dotLayer(4.5, LIGHT_COLOURS.dotCore, 1, 0.3, 0.0014),
    ];
  }

  function draw() {
    if (!model || !canvas.clientWidth || !canvas.clientHeight) return;
    const pixelRatio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const width = Math.round(canvas.clientWidth * pixelRatio);
    const height = Math.round(canvas.clientHeight * pixelRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    updateCamera();
    renderer.draw({ camera, spots: spots(), time: playedSeconds, blown });
    onDraw?.();
  }

  function requestDraw() {
    if (isFrameRequested) return;
    isFrameRequested = true;
    requestAnimationFrame(() => {
      isFrameRequested = false;
      continueTurning();
      draw();
    });
  }

  /** Draws the moving parts as long as the scene plays and can be seen. */
  function playNextFrame(now) {
    if (!isPlaying) return;
    requestAnimationFrame(playNextFrame);
    const elapsed = now - lastFrameTime;
    if (elapsed < 1000 / FRAMES_PER_SECOND - 4) return;
    lastFrameTime = now;
    const step = Math.min(elapsed, 100) / 1000;
    playedSeconds += step;
    if (!model || !isVisible()) return;
    blown += windAt(playedSeconds) * WIND_SPEED * step;
    if (!isFrameRequested) draw();
  }

  /** Position of a point in CSS pixels. */
  function projectPoint(point) {
    const [x, y, , w] = transformPoint(camera.matrix, point);
    return {
      x: ((x / w + 1) / 2) * canvas.clientWidth,
      y: ((1 - y / w) / 2) * canvas.clientHeight,
    };
  }

  function isVisible() {
    const { top, bottom, height } = canvas.getBoundingClientRect();
    return height > 0 && bottom > 0 && top < innerHeight;
  }

  function continueTurning() {
    if (isDragging) return;
    if (Math.hypot(speed.yaw, speed.pitch) < 0.02) return;
    turnBy(speed.yaw, speed.pitch);
    speed.yaw *= INERTIA;
    speed.pitch *= INERTIA;
  }

  /* ---------- Turning ---------- */

  function turnBy(yaw, pitch) {
    view.yaw = (view.yaw + yaw) % 360;
    view.pitch = clamp(view.pitch + pitch, ...PITCH_LIMITS);
    requestDraw();
  }

  function zoomBy(factor) {
    view.zoom = clamp(view.zoom * factor, ...ZOOM_LIMITS);
    requestDraw();
  }

  /** Lets the user turn the scene by dragging on `surface`. A click without moving stays a click. */
  function addDragging(surface) {
    const CLICK_TOLERANCE = 5;
    const pointers = new Map();
    let travelled = 0;
    let lastMoveTime = 0;

    const spread = () => {
      const [first, second] = [...pointers.values()];
      return Math.hypot(first.x - second.x, first.y - second.y);
    };

    surface.addEventListener('pointerdown', (event) => {
      if (!model) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) travelled = 0;
      isDragging = true;
      speed.yaw = 0;
      speed.pitch = 0;
    });

    surface.addEventListener('pointermove', (event) => {
      const last = pointers.get(event.pointerId);
      if (!last || !model) return;
      const [x, y] = [event.clientX - last.x, event.clientY - last.y];
      travelled += Math.hypot(x, y);
      if (travelled < CLICK_TOLERANCE) return;
      surface.setPointerCapture(event.pointerId);

      const spreadBefore = pointers.size === 2 ? spread() : 0;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (spreadBefore) {
        zoomBy(spread() / spreadBefore);
        return;
      }
      speed.yaw = -x * DEGREES_PER_PIXEL;
      speed.pitch = y * DEGREES_PER_PIXEL * 0.7;
      lastMoveTime = event.timeStamp;
      turnBy(speed.yaw, speed.pitch);
    });

    const release = (event) => {
      if (!pointers.delete(event.pointerId) || pointers.size) return;
      isDragging = false;
      if (event.timeStamp - lastMoveTime > 80) {
        speed.yaw = 0;
        speed.pitch = 0;
      }
      requestDraw();
    };
    surface.addEventListener('pointerup', release);
    surface.addEventListener('pointercancel', release);

    // Runs before the general click handler of the page
    surface.addEventListener('click', (event) => {
      if (model && travelled >= CLICK_TOLERANCE) event.stopPropagation();
      travelled = 0;
    });
  }

  /* ---------- Interface ---------- */

  return {
    addDragging,
    turnBy,
    zoomBy,
    draw,
    requestDraw,

    setModel(nextModel) {
      model = nextModel;
      Object.assign(view, model.view, { zoom: 1 });
      speed.yaw = 0;
      speed.pitch = 0;
      renderer.setModel(model);
      fillBackdrop(backdrop, model.backdrop);
      draw();
    },

    clearModel() {
      model = null;
    },

    /** Starts or stops the small movements in the scene. They go on where they stopped. */
    setPlaying(shouldPlay) {
      if (shouldPlay === isPlaying) return;
      isPlaying = shouldPlay;
      if (!isPlaying) return;
      lastFrameTime = performance.now();
      requestAnimationFrame(playNextFrame);
    },

    hasModel: () => Boolean(model),

    setMarks(nextMarks) {
      marks = nextMarks;
    },

    /** `position` is null in scenes without a route. */
    setDot(position) {
      const hasMoved = position?.join() !== dotPosition?.join();
      dotPosition = position;
      if (hasMoved) requestDraw();
    },

    /** The object slides into the middle of the new area, like the panel next to it. */
    setFreeArea(area) {
      const current = areaMove?.to ?? freeArea;
      if (Object.keys(area).every((side) => area[side] === current[side])) return;
      const canSlide = model && !prefersStillness();
      areaMove = canSlide ? { from: freeArea, to: area, startTime: performance.now() } : null;
      if (!canSlide) freeArea = area;
      requestDraw();
    },

    project: projectPoint,
  };
}

/* ========== Sky ========== */

/*
 * The sky behind a 3D scene: a colour gradient with stars, moon and clouds. It stands still, only
 * the object in front of it turns.
 *
 * backdrop: { top, bottom, glow, stars, clouds, orb: { colour, x, y, radius, isCrescent } }
 */

const SKY = { width: 1800, height: 1000 };

function backdropStars(count) {
  const random = createRandom(11);
  const star = () => {
    const y = random() * 760;
    const radius = 0.7 + random() ** 3 * 1.7;
    const opacity = (0.25 + random() * 0.7) * (1 - y / 900);
    return `
      <circle cx="${(random() * SKY.width).toFixed(0)}" cy="${y.toFixed(0)}"
        r="${radius.toFixed(1)}" fill="#fff6e4" opacity="${opacity.toFixed(2)}" />`;
  };
  return Array.from({ length: Math.round(count * 0.6) }, star).join('');
}

function backdropClouds() {
  const places = [
    [250, 190, 0.9],
    [560, 330, 0.55],
    [1190, 130, 0.6],
    [1500, 330, 1],
    [130, 560, 0.7],
  ];
  const shape = 'M-98 24a28 28 0 0 1 4-56a46 46 0 0 1 84-20a36 36 0 0 1 58 18a29 29 0 0 1 42 58z';
  return places
    .map(
      ([x, y, scale]) => `
        <path d="${shape}" transform="translate(${x} ${y}) scale(${scale})" fill="#fff"
          opacity="0.82" />`,
    )
    .join('');
}

function backdropOrb({ colour, x, y, radius, isCrescent }) {
  if (!isCrescent) {
    return `
      <circle cx="${x}" cy="${y}" r="${radius * 1.8}" fill="${colour}" opacity="0.12" />
      <circle cx="${x}" cy="${y}" r="${radius * 1.35}" fill="${colour}" opacity="0.18" />
      <circle cx="${x}" cy="${y}" r="${radius}" fill="${colour}" />`;
  }
  const inner = radius * 0.84;
  return `
    <path d="M${x} ${y - radius}a${radius} ${radius} 0 1 0 ${radius} ${radius * 1.25}
      a${inner} ${inner} 0 0 1 ${-radius} ${-radius * 1.25}z" fill="${colour}" />`;
}

function backdropSky(backdrop) {
  return `
    <svg viewBox="0 0 ${SKY.width} ${SKY.height}" preserveAspectRatio="xMidYMid slice">
      ${backdrop.stars ? backdropStars(backdrop.stars) : ''}
      ${backdrop.orb ? backdropOrb(backdrop.orb) : ''}
      ${backdrop.clouds ? backdropClouds() : ''}
    </svg>`;
}

function fillBackdrop(element, backdrop) {
  const { top, middle, bottom, glow } = backdrop;
  const gradient = `linear-gradient(${[top, middle, bottom].filter(Boolean).join(', ')})`;
  const light = `radial-gradient(60% 55% at 50% 52%, ${glow}, transparent)`;
  element.style.background = glow ? `${light}, ${gradient}` : gradient;
  element.innerHTML = backdropSky(backdrop);
}
