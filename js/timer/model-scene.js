/*
 * Shows block worlds, floating islands and the snow globe as real 3D objects in the timer.
 *
 * Until a model is loaded, and in browsers without WebGL 2, the still picture of the same scene
 * is shown instead.
 */

const KEY_TURNS = {
  ArrowLeft: [-12, 0],
  ArrowRight: [12, 0],
  ArrowUp: [0, 6],
  ArrowDown: [0, -6],
};
const MAX_CONTEXT_LOSSES = 3;

const modelDisplay = {
  view: null, // see js/scene3d/view.js
  scene: null, // the scene whose model is shown
  route: null, // route of the model in three dimensions, if it has one
  places: [], // stops as { name, point }
  sizeKey: '', // changes when the scene has to be drawn at once
  contextLosses: 0,
};

const showsModel = () => Boolean(modelDisplay.scene);

function modelScene() {
  return `
    <div class="model-scene" aria-hidden="true">
      <div class="backdrop"></div>
      <canvas></canvas>
    </div>`;
}

/* ---------- Loading ---------- */

function modelView() {
  if (modelDisplay.view) return modelDisplay.view;
  if (modelDisplay.contextLosses >= MAX_CONTEXT_LOSSES) return null;
  const canvas = inTimer('.model-scene canvas');
  modelDisplay.view = createSceneView({
    canvas,
    backdrop: inTimer('.backdrop'),
    onDraw: labelModel,
  });
  canvas.addEventListener('webglcontextlost', () => replaceCanvas(canvas), { once: true });
  modelDisplay.view?.addDragging(inTimer('#timer-surface'));
  return modelDisplay.view;
}

/** The browser may take back the graphics memory. The model is then loaded into a new canvas. */
function replaceCanvas(canvas) {
  if (!canvas.isConnected) return;
  modelDisplay.contextLosses += 1;
  hideModel();
  modelDisplay.view = null;
  canvas.replaceWith(document.createElement('canvas'));
  timer.shownSceneId = '';
  updateTimer();
}

function hideModel() {
  modelDisplay.view?.clearModel();
  modelDisplay.scene = null;
  timer.element?.classList.remove('shows-model');
}

function showModel(scene) {
  hideModel();
  if (!scene.model) return;
  loadModel(scene.model)
    .then((model) => {
      // The user may have chosen another picture in the meantime
      if (timer.shownSceneId !== scene.id) return;
      const view = modelView();
      if (!view) return;
      modelDisplay.scene = scene;
      modelDisplay.route = model.route ?? null;
      timer.element.classList.add('shows-model');
      updateTimer(); // the places of the new scene have to be known before it is drawn
      view.setModel(model);
    })
    .catch(() => {
      // The still picture stays
    });
}

function removeModelScene() {
  hideModel();
  modelDisplay.view = null;
}

/* ---------- Updating ---------- */

function updateModelScene(scene, rounds, position) {
  if (!showsModel()) return;
  const { view, route } = modelDisplay;
  const stops = route ? routeStops(scene, rounds) : [];
  modelDisplay.places = stops.map((stop) => ({
    name: stop.name,
    point: pointOnRoute(route, stop.at),
  }));
  view.setMarks(modelDisplay.places.map((place) => place.point));
  view.setDot(route ? pointOnRoute(route, position) : null);
  view.setFreeArea(freeArea());

  // A new size is drawn at once, otherwise the old image would be stretched for a moment
  const { clientWidth, clientHeight } = timer.element;
  const sizeKey = [clientWidth, clientHeight, rounds, timer.isOpen].join();
  if (modelDisplay.sizeKey === sizeKey) return;
  modelDisplay.sizeKey = sizeKey;
  view.draw();
}

/** The small movements in the scene go on as long as it is shown, also during a pause. */
function playModelScene() {
  modelDisplay.view?.setPlaying(showsModel() && !prefersStillness());
}

/** Margins in which the object would be covered by the panel. */
function freeArea() {
  const area = { left: 0, top: 0, right: 0, bottom: 0 };
  const { classList } = timer.element;
  const isPanelShown = classList.contains('fullscreen') && !classList.contains('panel-hidden');
  if (!isPanelShown) return area;
  const panel = inTimer('.timer-panel');
  const isBelow = panel.offsetWidth > timer.element.clientWidth * 0.6;
  if (isBelow) return { ...area, bottom: panel.offsetHeight + 12 };
  return { ...area, left: panel.offsetLeft + panel.offsetWidth };
}

function labelModel() {
  if (!showsModel()) return;
  const { view, scene, places } = modelDisplay;
  const positions = places.map(({ name, point }) => ({ name, ...view.project(point) }));
  placeLabels(scene, positions);
}

/* ---------- Controls ---------- */

function addModelControls(surface) {
  surface.addEventListener('keydown', (event) => {
    if (!showsModel() || !KEY_TURNS[event.key]) return;
    event.preventDefault();
    modelDisplay.view.turnBy(...KEY_TURNS[event.key]);
  });

  surface.addEventListener(
    'wheel',
    (event) => {
      if (!showsModel() || !timer.isOpen) return;
      event.preventDefault();
      modelDisplay.view.zoomBy(Math.exp(-event.deltaY * 0.0012));
    },
    { passive: false },
  );
}
