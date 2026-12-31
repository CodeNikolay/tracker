/*
 * Shows the 2D pictures of the timer: the picture itself, a canvas with everything that moves in it
 * (see js/scene2d/) and on top of it the marks of the route with the dot. Until the movements are
 * loaded, and for people who prefer less motion, the picture stands still.
 */

/* Every picture covers 2560 x 1500 units around a core of 1920 x 1080 that is always visible. */
const CORE = { width: 1920, height: 1080 };
const PICTURE = { left: -320, top: -210, width: 2560, height: 1500 };

/* What is needed to move the picture that is shown. */
const pictureLife = {
  view: null, // see js/scene2d/view.js
};

const prefersStillness = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const picturePath = (scene) => `images/${scene.id}.webp`;
const previewPath = (scene) => `images/${scene.id}-small.webp`;

function timerPicture() {
  return `
    <svg class="scene" viewBox="0 0 ${CORE.width} ${CORE.height}" aria-hidden="true">
      <image class="preview" width="${CORE.width}" height="${CORE.height}" />
      <image class="picture" x="${PICTURE.left}" y="${PICTURE.top}"
        width="${PICTURE.width}" height="${PICTURE.height}" />
    </svg>
    <canvas class="picture-life" aria-hidden="true"></canvas>
    <svg class="scene way" viewBox="0 0 ${CORE.width} ${CORE.height}" aria-hidden="true">
      <defs>
        <radialGradient id="dot-glow">
          <stop offset="0" stop-color="#fff0a8" />
          <stop offset="0.18" stop-color="#ffd94f" stop-opacity="0.85" />
          <stop offset="0.5" stop-color="#ffc62e" stop-opacity="0.3" />
          <stop offset="1" stop-color="#ffc62e" stop-opacity="0" />
        </radialGradient>
      </defs>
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
  showPictureLife(scene);
}

/** Replaces the still picture by the moving one as soon as everything is loaded. */
function showPictureLife(scene) {
  pictureLife.view ??= createPictureView(inTimer('.picture-life'));
  pictureLife.view.clearPicture();
  if (scene.model || prefersStillness()) return;
  loadMovingPicture(scene.id)
    .then((picture) => {
      // The user may have chosen another picture in the meantime
      if (timer.shownSceneId !== scene.id) return;
      inTimer('.picture').setAttribute('href', picture.backPath);
      pictureLife.view.setPicture(picture);
      updateTimer();
    })
    .catch(() => {
      // The still picture stays
    });
}

/** Something moves as long as the picture is shown, also during a pause. */
function playPicture() {
  const canPlay = !showsModel() && !prefersStillness();
  pictureLife.view?.setPlaying(canPlay && pictureLife.view.hasPicture());
}

function removePictureLife() {
  pictureLife.view?.setPlaying(false);
  pictureLife.view = null;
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

  const isHidden = (scene.hidden ?? []).some(([from, to]) => position > from && position < to);
  inTimer('.dot').classList.toggle('hidden-dot', isHidden);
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
  allInTimer('.scene').forEach((svg) => svg.setAttribute('viewBox', viewBox));
  pictureLife.view?.setVisiblePart({
    left: left - PICTURE.left,
    top: top - PICTURE.top,
    pixelsPerUnit,
  });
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

/* ========== Names of the places ========== */

/* Names of the places on the route. They lie as small signs above the picture. */

const LABEL_GAP = 16; // pixels between a place and its sign
const LABEL_EDGE = 10; // smallest distance to the edge of the window
const LABEL_MIN_WIDTH = 700; // no names on smaller pictures
const LABEL_SIDES = ['right', 'left', 'top', 'bottom'];

const showsLabels = () => timer.isOpen && timer.element.clientWidth > LABEL_MIN_WIDTH;

/** `places` is a list of { name, x, y } in pixels. Places without a name get no sign. */
function placeLabels(scene, places) {
  const container = inTimer('.place-names');
  const isShown = showsLabels();
  container.hidden = !isShown;
  if (!isShown) return;

  const namedPlaces = places.filter((place) => place.name);
  if (container.dataset.scene !== scene.id) {
    container.dataset.scene = scene.id;
    container.innerHTML = namedPlaces
      .map((place) => `<span data-side="right">${escapeHtml(t(place.name))}</span>`)
      .join('');
  }

  const labels = [...container.children];
  const sizes = labels.map((label) => [label.offsetWidth, label.offsetHeight]);
  const usedBoxes = namedPlaces.map(({ x, y }) => boxAround(x, y, 7));
  labels.forEach((label, index) => {
    const place = namedPlaces[index];
    const { side, box } = bestSide(place, sizes[index], usedBoxes, label.dataset.side);
    usedBoxes.push(box);
    label.dataset.side = side;
    label.style.transform = `translate(${box.left.toFixed(1)}px, ${box.top.toFixed(1)}px)`;
  });
}

const boxAround = (x, y, size) => ({
  left: x - size,
  top: y - size,
  right: x + size,
  bottom: y + size,
});

/** Tries the current side first, so that a sign does not jump while the scene is turned. */
function bestSide(place, size, usedBoxes, currentSide) {
  const sides = [currentSide, ...LABEL_SIDES.filter((side) => side !== currentSide)];
  const options = sides.map((side) => {
    const box = labelBox(place, size, side);
    return { side, box, overlap: sum(usedBoxes.map((used) => overlapArea(box, used))) };
  });
  return options.reduce((best, option) => (option.overlap < best.overlap ? option : best));
}

function labelBox({ x, y }, [width, height], side) {
  const [left, top] = {
    right: [x + LABEL_GAP, y - height / 2],
    left: [x - LABEL_GAP - width, y - height / 2],
    top: [x - width / 2, y - LABEL_GAP - height],
    bottom: [x - width / 2, y + LABEL_GAP],
  }[side];
  const { clientWidth, clientHeight } = timer.element;
  const insideLeft = clamp(left, LABEL_EDGE, clientWidth - width - LABEL_EDGE);
  const insideTop = clamp(top, LABEL_EDGE, clientHeight - height - LABEL_EDGE);
  return {
    left: insideLeft,
    top: insideTop,
    right: insideLeft + width,
    bottom: insideTop + height,
  };
}

function overlapArea(first, second) {
  const width = Math.min(first.right, second.right) - Math.max(first.left, second.left);
  const height = Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
  return Math.max(0, width) * Math.max(0, height);
}
