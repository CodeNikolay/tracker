/* Draws the still pictures of the timer with the marks of the route and the dot. */

/* Every picture covers 2560 x 1500 units around a core of 1920 x 1080 that is always visible. */
const CORE = { width: 1920, height: 1080 };
const PICTURE = { left: -320, top: -210, width: 2560, height: 1500 };

const picturePath = (scene) => `images/${scene.id}.webp`;
const previewPath = (scene) => `images/${scene.id}-small.webp`;

function timerPicture() {
  return `
    <svg class="scene" viewBox="0 0 ${CORE.width} ${CORE.height}" aria-hidden="true">
      <defs>
        <radialGradient id="dot-glow">
          <stop offset="0" stop-color="#fff0a8" />
          <stop offset="0.18" stop-color="#ffd94f" stop-opacity="0.85" />
          <stop offset="0.5" stop-color="#ffc62e" stop-opacity="0.3" />
          <stop offset="1" stop-color="#ffc62e" stop-opacity="0" />
        </radialGradient>
      </defs>
      <image class="preview" width="${CORE.width}" height="${CORE.height}" />
      <image class="picture" x="${PICTURE.left}" y="${PICTURE.top}"
        width="${PICTURE.width}" height="${PICTURE.height}" />
      <g class="marks"></g>
      <g class="dot">
        <circle class="glow" r="46" fill="url(#dot-glow)" />
        <circle r="11" fill="#4a2a12" opacity="0.55" />
        <circle r="9" fill="#ffe466" />
        <circle r="4.5" fill="#fffbe0" />
      </g>
    </svg>`;
}

function showPicture(scene) {
  inTimer('.preview').setAttribute('href', previewPath(scene));
  inTimer('.picture').setAttribute('href', picturePath(scene));
}

/** `position` is the share of the route that the dot has covered, null without a route. */
function updatePicture(scene, rounds, position) {
  if (!hasRoute(scene)) {
    fitPicture(scene);
    drawMarks(scene, [], 1);
    placeLabels(scene, []);
    return;
  }
  const [x, y] = pointOnRoute(scene.route, position);
  const view = fitPicture(scene, { x, y });
  if (!view) return;
  const { left, top, pixelsPerUnit } = view;

  const dotScale = Math.max(1, 0.6 / pixelsPerUnit);
  inTimer('.dot').setAttribute(
    'transform',
    `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${dotScale.toFixed(2)})`,
  );

  const stops = routeStops(scene, rounds);
  drawMarks(scene, stops, dotScale);
  if (showsModel()) return;
  const places = stops.map((stop) => {
    const [stopX, stopY] = pointOnRoute(scene.route, stop.at);
    return {
      name: stop.name,
      x: (stopX - left) * pixelsPerUnit,
      y: (stopY - top) * pixelsPerUnit,
    };
  });
  placeLabels(scene, places);
}

/**
 * Chooses the visible part of the picture so that it fills the window without bars. Normally the
 * whole core is visible. Only extreme shapes such as an upright phone show less; the view then
 * follows the dot, or shows the middle in scenes without a route.
 */
function fitPicture(scene, dot) {
  const { clientWidth, clientHeight } = timer.element;
  if (!clientWidth || !clientHeight) return null;

  const showWholeCore = Math.min(clientWidth / CORE.width, clientHeight / CORE.height);
  const fillWindow = Math.max(clientWidth / PICTURE.width, clientHeight / PICTURE.height);
  const pixelsPerUnit = Math.max(showWholeCore, fillWindow);

  function visibleStart(visibleSize, coreSize, coordinates, current, pictureStart, pictureSize) {
    const [first, last] = [Math.min(...coordinates), Math.max(...coordinates)];
    let centre = coreSize / 2;
    if (visibleSize < coreSize * 0.97 && hasRoute(scene)) {
      const routeFits = last - first + 160 < visibleSize;
      centre = routeFits ? (first + last) / 2 : current;
    }
    const end = pictureStart + pictureSize - visibleSize;
    return clamp(centre - visibleSize / 2, pictureStart, end);
  }

  const width = clientWidth / pixelsPerUnit;
  const height = clientHeight / pixelsPerUnit;
  const xs = (scene.route ?? []).map(([x]) => x);
  const ys = (scene.route ?? []).map(([, y]) => y);
  const left = visibleStart(width, CORE.width, xs, dot?.x, PICTURE.left, PICTURE.width);
  const top = visibleStart(height, CORE.height, ys, dot?.y, PICTURE.top, PICTURE.height);
  const viewBox = [left, top, width, height].map((value) => value.toFixed(2)).join(' ');
  inTimer('.scene').setAttribute('viewBox', viewBox);
  return { left, top, pixelsPerUnit };
}

/** The marks change rarely, so they are only drawn again when something is different. */
function drawMarks(scene, stops, dotScale) {
  const group = inTimer('.marks');
  const key = [scene.id, stops.length, dotScale.toFixed(3)].join();
  if (group.dataset.key === key) return;
  group.dataset.key = key;
  group.innerHTML = stops
    .map((stop) => {
      const [x, y] = pointOnRoute(scene.route, stop.at);
      return `<circle cx="${x}" cy="${y}" r="${(stop.name ? 8 : 5) * dotScale}" />`;
    })
    .join('');
}
