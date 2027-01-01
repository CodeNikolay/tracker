/*
 * The study timer: a picture, often with a hiking route, small in the page or filling the window.
 * Pictures and place names are drawn in picture.js, turnable 3D scenes in model-scene.js.
 */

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

/** A circle that fills up during the current study time or break. */
const progressRing = () => `
  <svg class="progress-ring" viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="18" />
    <circle class="progress" cx="20" cy="20" r="18" pathLength="100" />
  </svg>`;

function planStepper(field, label, unit = '') {
  const name = inSentence(label);
  return `
    <div class="stepper">
      <span>${t(label)}</span>
      <button class="icon-button" data-action="stepPlan" data-value="${field}:-1"
        aria-label="${t('Decrease {name}', { name })}">−</button>
      <input id="plan-${field}" data-change="planValue" data-value="${field}" inputmode="numeric"
        autocomplete="off" aria-label="${t(label)}${unit && ` ${t(unit)}`}" />
      <button class="icon-button" data-action="stepPlan" data-value="${field}:1"
        aria-label="${t('Increase {name}', { name })}">+</button>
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
            ${scene.model ? `<b>${icon('turn')}3D</b>` : ''}
            <span>${escapeHtml(t(scene.title))}</span>
          </button>`,
      );
      return `<h4>${t(group)}</h4>${buttons.join('')}`;
    })
    .join('');
}

function soundControls() {
  return `
    <div class="sound-controls">
      <label>
        ${t('Background sound')}
        <select id="timer-ambience" data-change="ambience">${ambienceOptions()}</select>
      </label>
      <input type="range" id="timer-volume" min="0" max="100" data-live="volume"
        aria-label="${t('Volume')}" />
    </div>`;
}

function timerPanel() {
  return `
    <section class="timer-panel" aria-label="${t('Timer settings')}">
      <div class="session-page">
        <div class="row spread nowrap">
          <span class="status"></span>
          <button class="icon-button" id="timer-hide-panel" data-action="toggleTimerPanel"
            aria-label="${t('Hide panel')}" title="${t('Hide panel')}">${icon('hide')}</button>
        </div>
        <div class="row spread nowrap">
          <div class="clock big-number" role="timer"></div>
          <div class="phase-progress">${progressRing()}<span class="percent"></span></div>
        </div>
        <div class="session-progress"></div>
        <p class="summary"></p>
        <div class="plan">
          ${planStepper('focus', 'Study time', 'in minutes')}
          ${planStepper('pause', 'Break', 'in minutes')}
          ${planStepper('rounds', 'Rounds')}
        </div>
        <label>
          ${t('Subject')}<select id="timer-category" data-change="category"></select>
        </label>
        <button class="scene-button" id="timer-scene-button" data-action="toggleSceneList">
          <img alt="" /><span></span>${icon('right')}
        </button>
        ${soundControls()}
        <div class="row nowrap">
          <button class="primary grow" id="timer-start" data-action="toggleSession"></button>
          <button class="glass" id="timer-end" data-action="endSession">
            ${t('End')}
          </button>
        </div>
      </div>
      <div class="scenes-page">
        <button class="back" id="timer-back" data-action="toggleSceneList">
          ${icon('left')}${t('Choose picture')}
        </button>
        <div class="scene-list">${sceneButtons()}</div>
      </div>
    </section>`;
}

function createTimer() {
  timer.element = document.createElement('div');
  timer.element.className = 'timer on-picture';
  timer.element.innerHTML = `
    ${timerPicture()}
    ${modelScene()}
    <div class="place-names" aria-hidden="true"></div>
    <button class="timer-surface" id="timer-surface" data-action="toggleTimerPanel"
      aria-label="${t('Open timer')}"></button>
    <p class="turn-hint" aria-hidden="true">${icon('turn')}${t('Drag to turn')}</p>
    <div class="timer-bar">
      <button class="timer-pill" data-action="toggleTimerPanel">
        <b class="clock"></b><span class="status"></span>
      </button>
      <button class="icon-button" id="timer-toggle" data-action="toggleSession">
        ${progressRing()}<span></span>
      </button>
      <button class="icon-button" id="timer-cancel" data-action="endSession"
        aria-label="${t('End session')}" title="${t('End session')}">${icon('stop')}</button>
    </div>
    ${timerPanel()}
    <div class="timer-buttons">
      <button class="icon-button" id="timer-mute" data-action="toggleAmbience"></button>
      <button class="icon-button" id="timer-close" data-action="closeTimer"
        aria-label="${t('Minimise timer')}" title="${t('Minimise')}">${icon('close')}</button>
    </div>`;
  addModelControls(inTimer('#timer-surface'));
  new ResizeObserver(() => updateTimer()).observe(timer.element);
}

/** Builds the timer again, which is necessary after a change of the language. */
function resetTimer() {
  timer.element?.remove();
  timer.element = null;
  timer.shownSceneId = '';
  removeModelScene();
  removePictureLife();
}

/** Puts the timer into the page after a new render. */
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
  const position = hasRoute(scene) ? routePosition(scene, phase, plan.rounds) : null;
  updatePicture(scene, plan.rounds, position);
  updateModelScene(scene, plan.rounds, position);
  playPicture();
  playModelScene();
  updateTexts({ scene, session, plan, phase, elapsed });
  updateControls({ session, plan, phase });
}

function showScene(scene) {
  if (timer.shownSceneId === scene.id) return;
  timer.shownSceneId = scene.id;
  showPicture(scene);
  showModel(scene);
  timer.element.classList.toggle('has-route', hasRoute(scene));
  inTimer('.scene-button img').src = previewPath(scene);
  inTimer('.scene-button span').textContent = t(scene.title);
  allInTimer('.scene-list button').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.value === scene.id);
  });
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
  if (phase.isFinished) {
    if (!hasRoute(scene)) return t('Session complete');
    return t('{place} reached', { place: t(scene.stations.at(-1).name) });
  }
  if (!session) return t('Ready');
  const stop = hasRoute(scene) && stopAfterRound(scene, phase.round + 1, plan.rounds);
  const breakText = stop.name ? `${t('Break')}: ${t(stop.name)}` : t('Break');
  const roundText = t('Study time {round} of {rounds}', {
    round: phase.round + 1,
    rounds: plan.rounds,
  });
  const text = phase.isFocus ? roundText : breakText;
  return session.run ? text : `${text}, ${t('paused')}`;
}

function summaryText({ session, plan, phase, elapsed }) {
  const time = formatDuration(plan.focus * plan.rounds);
  if (phase.isFinished) return t('{time} studied', { time });
  if (session) {
    const studyLeft = plan.focus * plan.rounds * MINUTE - studiedTime(elapsed, plan);
    return t('{time} of study left', { time: formatDuration(Math.ceil(studyLeft / MINUTE)) });
  }
  const studyText = t('{time} of study', { time });
  const breakCount = plan.rounds - 1;
  if (!breakCount || !plan.pause) return studyText;
  return `${studyText}, ${plural(breakCount, 'break', 'breaks')}`;
}

function updateTexts(view) {
  setText('.clock', view.phase.isFinished ? t('Done') : clockText(view.phase.remaining));
  setText('.status', statusText(view));
  setText('.summary', summaryText(view));
}

function startButtonText(session, phase) {
  if (phase.isFinished) return t('New session');
  if (!session) return t('Start');
  return t(session.run ? 'Pause' : 'Resume');
}

function updateControls({ session, plan, phase }) {
  updateSessionProgress(plan, phase);
  updateProgressRings(phase);
  timer.element.classList.toggle('has-session', Boolean(session));
  setText('#timer-start', startButtonText(session, phase));
  inTimer('#timer-end').hidden = !session || phase.isFinished;
  inTimer('#timer-cancel').hidden = !session || phase.isFinished;
  updateToggleButton(session, phase);

  for (const field of Object.keys(DEFAULT_PLAN)) {
    const input = inTimer(`#plan-${field}`);
    const unit = field === 'rounds' ? '' : ' min';
    if (document.activeElement !== input) input.value = `${plan[field]}${unit}`;
  }
  updateCategorySelect();
  updateSoundControls();
}

/** The button for start, pause and resume next to the clock on the picture. */
function updateToggleButton(session, phase) {
  const button = inTimer('#timer-toggle');
  const label = startButtonText(session, phase);
  if (button.title === label) return;
  button.title = label;
  button.setAttribute('aria-label', label);
  button.querySelector('span').innerHTML = icon(
    session?.run && !phase.isFinished ? 'pause' : 'play',
  );
}

function updateSoundControls() {
  const isMuted = preferences.ambience === 'off';
  const button = inTimer('#timer-mute');
  if (button.dataset.key !== String(isMuted)) {
    const label = t(isMuted ? 'Turn background sound on' : 'Turn background sound off');
    button.dataset.key = isMuted;
    button.innerHTML = icon(isMuted ? 'mute' : 'sound');
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  inTimer('#timer-ambience').value = preferences.ambience;
  inTimer('#timer-volume').value = preferences.volume;
  styleSelects(timer.element);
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

function updateProgressRings(phase) {
  const percent = phase.fraction * 100;
  timer.element.classList.toggle('on-break', !phase.isFocus);
  allInTimer('.progress-ring .progress').forEach((circle) => {
    circle.style.strokeDashoffset = 100 - percent;
  });
  setText('.percent', `${Math.floor(percent)}%`);
}

function updateCategorySelect() {
  const select = inTimer('#timer-category');
  const categories = studyCategories();
  const key = categories.join('|');
  if (select.dataset.key !== key) {
    select.dataset.key = key;
    select.innerHTML = categories
      .map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(t(name))}</option>`)
      .join('');
  }
  select.value = selectedCategory();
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
  inTimer('#timer-surface').setAttribute('aria-label', t('Show or hide panel'));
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
    inTimer('#timer-surface').setAttribute('aria-label', t('Open timer'));
    find('#timer-slot')?.append(timer.element);
    updateTimer();
    inTimer('#timer-surface').focus({ preventScroll: true });
  };

  timer.element.classList.remove('fullscreen');
  timer.element.classList.add('panel-hidden');
  updateTimer();
  const slot = find('#timer-slot');
  if (slot) flyTimer(windowBox(), elementBox(slot), finish);
  else finish();
}

/* ---------- Clock ---------- */

function tick() {
  updateSound();
  const session = currentSession();
  if (!session?.run) return;
  if (remoteStorage?.mayBeOutdated?.()) {
    // The session may be paused on another device, and that time must not be logged as study time
    if (!timer.isFlying) updateTimer();
    return;
  }
  let hasLogged = logStudyTime({ includeCurrentRound: false });
  const { duration } = sessionPlan(session);
  if (elapsedTime(session) >= duration) {
    saveSession({ ...currentSession(), run: 0, el: duration });
    hasLogged = true;
  }
  const showsStudyTime = ['study', 'dashboard'].includes(state.view);
  if (hasLogged && showsStudyTime) render();
  else if (!timer.isFlying) updateTimer();
}

setInterval(tick, 500);
