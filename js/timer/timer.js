/* The study timer: a picture with a hiking route, small on the study page or filling the window. */

/* Every picture covers 2560 x 1500 units around a core of 1920 x 1080 that is always visible. */
const CORE = { width: 1920, height: 1080 };
const PICTURE = { left: -320, top: -210, width: 2560, height: 1500 };

const LABEL_GAP = 22;
const FLY_DURATION = 560;

const timer = {
  element: null,
  isOpen: false,
  isFlying: false,
  shownSceneId: '',
};

const inTimer = (selector) => timer.element.querySelector(selector);
const allInTimer = (selector) => timer.element.querySelectorAll(selector);

/* ---------- Building ---------- */

function planStepper(field, label, unit = '') {
  const name = label.toLowerCase();
  return `
    <div class="stepper">
      <span>${label}</span>
      <button class="icon-button" data-action="stepPlan" data-value="${field}:-1"
        aria-label="Decrease ${name}">−</button>
      <input id="plan-${field}" data-change="planValue" data-value="${field}" inputmode="numeric"
        autocomplete="off" aria-label="${label}${unit}" />
      <button class="icon-button" data-action="stepPlan" data-value="${field}:1"
        aria-label="Increase ${name}">+</button>
    </div>`;
}

function sceneButtons() {
  const groups = [...new Set(SCENES.map((scene) => scene.group))];
  return groups
    .map((group) => {
      const buttons = SCENES.filter((scene) => scene.group === group).map(
        (scene) => `
          <button data-action="chooseScene" data-value="${scene.id}">
            <img src="${previewPath(scene)}" alt="" loading="lazy" />
            <span>${escapeHtml(scene.title)}</span>
          </button>`,
      );
      return `<h4>${group}</h4>${buttons.join('')}`;
    })
    .join('');
}

const picturePath = (scene) => `images/${scene.id}.webp`;
const previewPath = (scene) => `images/${scene.id}-small.webp`;

function timerScene() {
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
      <g class="labels"></g>
      <g class="dot">
        <circle class="glow" r="46" fill="url(#dot-glow)" />
        <circle r="11" fill="#4a2a12" opacity="0.55" />
        <circle r="9" fill="#ffe466" />
        <circle r="4.5" fill="#fffbe0" />
      </g>
    </svg>`;
}

function timerPanel() {
  return `
    <section class="timer-panel" aria-label="Timer settings">
      <div class="session-page">
        <div class="row spread nowrap">
          <span class="status"></span>
          <button class="icon-button" id="timer-hide-panel" data-action="toggleTimerPanel"
            aria-label="Hide panel" title="Hide panel">${icon('hide')}</button>
        </div>
        <div class="clock big-number" role="timer"></div>
        <div class="session-progress"></div>
        <p class="summary"></p>
        <div class="plan">
          ${planStepper('focus', 'Study time', ' in minutes')}
          ${planStepper('pause', 'Break', ' in minutes')}
          ${planStepper('rounds', 'Rounds')}
        </div>
        <label>Subject<select id="timer-category" data-change="category"></select></label>
        <button class="scene-button" id="timer-scene-button" data-action="toggleSceneList">
          <img alt="" /><span></span>${icon('right')}
        </button>
        <div class="row nowrap">
          <button class="primary grow" id="timer-start" data-action="toggleSession"></button>
          <button class="glass" id="timer-end" data-action="endSession">End</button>
        </div>
      </div>
      <div class="scenes-page">
        <button class="back" id="timer-back" data-action="toggleSceneList">
          ${icon('left')}Choose picture
        </button>
        <div class="scene-list">${sceneButtons()}</div>
      </div>
    </section>`;
}

function createTimer() {
  timer.element = document.createElement('div');
  timer.element.className = 'timer';
  timer.element.innerHTML = `
    ${timerScene()}
    <button class="timer-surface" id="timer-surface" data-action="toggleTimerPanel"
      aria-label="Open timer"></button>
    <button class="timer-pill" data-action="toggleTimerPanel">
      <b class="clock"></b><span class="status"></span>
    </button>
    ${timerPanel()}
    <button class="glass icon-button" id="timer-close" data-action="closeTimer"
      aria-label="Minimise timer" title="Minimise">${icon('close')}</button>`;
  new ResizeObserver(() => updateTimer()).observe(timer.element);
}

/** Puts the timer into the study page after a new render. */
function mountTimer() {
  if (!timer.element) createTimer();
  const slot = find('#timer-slot');
  if (slot && !timer.isOpen && !timer.isFlying) slot.append(timer.element);
  if (slot || timer.isOpen) updateTimer();
}

/* ---------- Updating ---------- */

function updateTimer() {
  if (!timer.element?.isConnected) return;
  const scene = currentScene();
  const session = currentSession();
  const plan = sessionPlan(session);
  const elapsed = elapsedTime(session);
  const phase = currentPhase(elapsed, plan);

  showScene(scene);
  const position = pointOnRoute(scene, routePosition(scene, phase, plan.rounds));
  const pixelsPerUnit = fitPicture(scene, position);
  if (!pixelsPerUnit) return;
  drawRoute(scene, plan.rounds, position, pixelsPerUnit);
  updateTexts({ scene, session, plan, phase, elapsed });
  updateControls({ session, plan, phase });
}

function showScene(scene) {
  if (timer.shownSceneId === scene.id) return;
  timer.shownSceneId = scene.id;
  inTimer('.preview').setAttribute('href', previewPath(scene));
  inTimer('.picture').setAttribute('href', picturePath(scene));
  inTimer('.scene-button img').src = previewPath(scene);
  inTimer('.scene-button span').textContent = scene.title;
  allInTimer('.scene-list button').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.value === scene.id);
  });
}

/**
 * Chooses the visible part of the picture so that it fills the window without bars. Normally the
 * whole core is visible. Only extreme shapes such as an upright phone show less; the view then
 * follows the dot. Returns the number of pixels per unit.
 */
function fitPicture(scene, position) {
  const { clientWidth, clientHeight } = timer.element;
  if (!clientWidth || !clientHeight) return 0;

  const showWholeCore = Math.min(clientWidth / CORE.width, clientHeight / CORE.height);
  const fillWindow = Math.max(clientWidth / PICTURE.width, clientHeight / PICTURE.height);
  const pixelsPerUnit = Math.max(showWholeCore, fillWindow);

  function visibleStart(visibleSize, coreSize, coordinates, current, pictureStart, pictureSize) {
    const [first, last] = [Math.min(...coordinates), Math.max(...coordinates)];
    let centre = coreSize / 2;
    if (visibleSize < coreSize * 0.97) {
      const routeFits = last - first + 160 < visibleSize;
      centre = routeFits ? (first + last) / 2 : current;
    }
    const end = pictureStart + pictureSize - visibleSize;
    return clamp(centre - visibleSize / 2, pictureStart, end);
  }

  const width = clientWidth / pixelsPerUnit;
  const height = clientHeight / pixelsPerUnit;
  const xs = scene.route.map(([x]) => x);
  const ys = scene.route.map(([, y]) => y);
  const left = visibleStart(width, CORE.width, xs, position.x, PICTURE.left, PICTURE.width);
  const top = visibleStart(height, CORE.height, ys, position.y, PICTURE.top, PICTURE.height);
  const viewBox = [left, top, width, height].map((value) => value.toFixed(2)).join(' ');
  inTimer('.scene').setAttribute('viewBox', viewBox);
  return pixelsPerUnit;
}

function drawRoute(scene, rounds, position, pixelsPerUnit) {
  const dotScale = Math.max(1, 0.6 / pixelsPerUnit);
  const { x, y } = position;
  inTimer('.dot').setAttribute(
    'transform',
    `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${dotScale.toFixed(2)})`,
  );

  // Marks and labels change rarely, so they are only drawn again when something is different
  const showsLabels = timer.isOpen && timer.element.clientWidth > 700;
  const marksKey = [scene.id, rounds, showsLabels, pixelsPerUnit.toFixed(3)].join();
  const marksGroup = inTimer('.marks');
  if (marksGroup.dataset.key === marksKey) return;
  marksGroup.dataset.key = marksKey;

  const marks = routeMarks(scene, rounds);
  marksGroup.innerHTML = marks
    .map(({ x, y, name }) => `<circle cx="${x}" cy="${y}" r="${(name ? 8 : 5) * dotScale}" />`)
    .join('');
  inTimer('.labels').innerHTML = showsLabels
    ? marks.filter((mark) => mark.name).map((mark) => routeLabel(mark, pixelsPerUnit)).join('')
    : '';
}

function routeLabel({ x, y, name }, pixelsPerUnit) {
  const fontSize = Math.max(20, 15 / pixelsPerUnit);
  const isNearRightEdge = x > CORE.width * 0.8;
  const labelX = isNearRightEdge ? x - LABEL_GAP : x + LABEL_GAP;
  const anchor = isNearRightEdge ? 'end' : 'start';
  return `
    <text x="${labelX}" y="${y + fontSize * 0.32}" font-size="${fontSize}"
      text-anchor="${anchor}">${escapeHtml(name)}</text>`;
}

/* ---------- Texts and controls ---------- */

function setText(selector, text) {
  allInTimer(selector).forEach((element) => {
    if (element.textContent !== text) element.textContent = text;
  });
}

function clockText(milliseconds) {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const minutesAndSeconds = `${twoDigits(minutes)}:${twoDigits(totalSeconds % 60)}`;
  return hours ? `${hours}:${minutesAndSeconds}` : minutesAndSeconds;
}

function statusText({ scene, session, plan, phase }) {
  if (phase.isFinished) return `${scene.stations.at(-1).name} reached`;
  if (!session) return 'Ready';
  const stop = stopAfterRound(scene, phase.round + 1, plan.rounds);
  const breakText = stop.name ? `Break: ${stop.name}` : 'Break';
  const text = phase.isFocus ? `Study time ${phase.round + 1} of ${plan.rounds}` : breakText;
  return session.run ? text : `${text}, paused`;
}

function summaryText({ session, plan, phase, elapsed }) {
  const studyTime = formatDuration(plan.focus * plan.rounds);
  if (phase.isFinished) return `${studyTime} studied`;
  if (session) return `${formatDuration(Math.ceil((plan.duration - elapsed) / MINUTE))} left in total`;
  const breakCount = plan.rounds - 1;
  if (!breakCount || !plan.pause) return `${studyTime} of study`;
  return `${studyTime} of study, ${plural(breakCount, 'break', 'breaks')}`;
}

function updateTexts(view) {
  setText('.clock', view.phase.isFinished ? 'Done' : clockText(view.phase.remaining));
  setText('.status', statusText(view));
  setText('.summary', summaryText(view));
}

function startButtonText(session, phase) {
  if (phase.isFinished) return 'New session';
  if (!session) return 'Start';
  return session.run ? 'Pause' : 'Resume';
}

function updateControls({ session, plan, phase }) {
  updateSessionProgress(plan, phase);
  timer.element.classList.toggle('has-session', Boolean(session));
  setText('#timer-start', startButtonText(session, phase));
  inTimer('#timer-end').hidden = !session || phase.isFinished;

  for (const field of Object.keys(DEFAULT_PLAN)) {
    const input = inTimer(`#plan-${field}`);
    const unit = field === 'rounds' ? '' : ' min';
    if (document.activeElement !== input) input.value = `${plan[field]}${unit}`;
  }
  updateCategorySelect();
}

function updateSessionProgress(plan, phase) {
  const container = inTimer('.session-progress');
  const key = plan.phases.join();
  if (container.dataset.key !== key) {
    container.dataset.key = key;
    container.innerHTML = plan.phases
      .map((length) => `<span style="flex: ${length / MINUTE}"><i></i></span>`)
      .join('');
  }
  container.querySelectorAll('i').forEach((bar, index) => {
    let percent = 0;
    if (index < phase.index) percent = 100;
    if (index === phase.index) percent = phase.fraction * 100;
    bar.style.width = `${percent}%`;
  });
}

function updateCategorySelect() {
  const select = inTimer('#timer-category');
  const categories = studyCategories();
  const key = categories.join('|');
  if (select.dataset.key !== key) {
    select.dataset.key = key;
    select.innerHTML = categories.map((name) => `<option>${escapeHtml(name)}</option>`).join('');
  }
  select.value = selectedCategory();
  styleSelects(timer.element);
}

/* ---------- Opening and closing ---------- */

/** Moves the timer between two boxes, so the picture grows from the page to the full window. */
function flyTimer(fromBox, toBox, onEnd) {
  const { style } = timer.element;
  const moveTo = ([left, top, width, height]) => {
    Object.assign(style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
  };
  let hasEnded = false;
  const finish = () => {
    if (hasEnded) return;
    hasEnded = true;
    timer.isFlying = false;
    timer.element.removeAttribute('style');
    onEnd();
  };

  timer.isFlying = true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    finish();
    return;
  }

  const startTime = performance.now();
  const drawFrame = (now) => {
    if (hasEnded) return;
    const progress = clamp((now - startTime) / FLY_DURATION, 0, 1);
    const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (2 - 2 * progress) ** 3 / 2;
    moveTo(fromBox.map((value, index) => value + (toBox[index] - value) * eased));
    if (progress < 1) requestAnimationFrame(drawFrame);
    else finish();
  };
  moveTo(fromBox);
  requestAnimationFrame(drawFrame);
  setTimeout(finish, FLY_DURATION + 340); // in case the browser pauses animation frames
}

function elementBox(element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left, top, width, height];
}

const windowBox = () => [0, 0, innerWidth, innerHeight];

/** Keeps the keyboard focus inside the open timer. */
function lockPage(isLocked) {
  for (const element of [find('main'), find('#sidebar'), find('#sidebar-open')]) {
    element.inert = isLocked;
  }
}

function openTimer() {
  if (timer.isOpen || timer.isFlying) return;
  const startBox = elementBox(timer.element);
  timer.isOpen = true;
  hideTooltip();
  lockPage(true);
  find('#timer-dialog').classList.add('visible');
  find('#timer-dialog').append(timer.element);
  timer.element.classList.remove('panel-hidden', 'choosing-scene');
  timer.element.classList.add('open');
  inTimer('#timer-surface').setAttribute('aria-label', 'Show or hide panel');
  flyTimer(startBox, windowBox(), () => {
    timer.element.classList.add('fullscreen');
    updateTimer();
    inTimer('#timer-start').focus({ preventScroll: true });
  });
}

function closeTimer() {
  if (!timer.isOpen || timer.isFlying) return;
  const finish = () => {
    timer.element.classList.remove('open', 'choosing-scene', 'panel-hidden');
    find('#timer-dialog').classList.remove('visible');
    timer.isOpen = false;
    lockPage(false);
    inTimer('#timer-surface').setAttribute('aria-label', 'Open timer');
    find('#timer-slot')?.append(timer.element);
    updateTimer();
    inTimer('#timer-surface').focus({ preventScroll: true });
  };

  timer.element.classList.remove('fullscreen');
  timer.element.classList.add('panel-hidden');
  const slot = find('#timer-slot');
  if (slot) flyTimer(windowBox(), elementBox(slot), finish);
  else finish();
}

/* ---------- Clock ---------- */

function tick() {
  const session = currentSession();
  if (!session?.run) return;
  let hasLogged = logStudyTime({ includeCurrentRound: false });
  const { duration } = sessionPlan(session);
  if (elapsedTime(session) >= duration) {
    saveSession({ ...currentSession(), run: 0, el: duration });
    hasLogged = true;
  }
  if (hasLogged && state.view === 'study') render();
  else if (!timer.isFlying) updateTimer();
}

setInterval(tick, 500);
