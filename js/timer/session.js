/*
 * Study session: planning, elapsed time and logging of study time.
 *
 * The plan is `rounds` times study time with a break between two rounds. By default that is
 * three hours of study with three breaks, one at every checkpoint of the hiking route.
 *
 * A running session is saved in the document "timer":
 *   id, c (category), f / p / n (study minutes, break minutes, rounds),
 *   el (elapsed ms), run (start time in ms, 0 while paused),
 *   log (when it has been running so far: { from, to } in ms),
 *   cred (what is already logged: round -> [date, minutes])
 */

const MINUTE = 60 * 1000;

const DEFAULT_PLAN = { focus: 45, pause: 10, rounds: 4 };
const PLAN_LIMITS = { focus: [1, 240], pause: [0, 120], rounds: [1, 12] };

function currentSession() {
  const session = documents().timer;
  return session?.id ? session : null;
}

function saveSession(session) {
  documents().timer = session;
  saveDocument('timer');
}

const clearSession = () => saveSession({ id: '' });

/* ---------- Plan ---------- */

function sessionPlan(session = currentSession()) {
  const plan = session
    ? { focus: session.f, pause: session.p, rounds: session.n }
    : { ...DEFAULT_PLAN, ...settings().timerPlan };
  const phaseCount = plan.rounds * 2 - 1;
  const phases = Array.from({ length: phaseCount }, (_, index) => {
    const isFocus = index % 2 === 0;
    return (isFocus ? plan.focus : plan.pause) * MINUTE;
  });
  return { ...plan, phases, duration: sum(phases) };
}

function changePlan(field, value) {
  if (currentSession()) return;
  const [min, max] = PLAN_LIMITS[field];
  updateSettings((draft) => {
    draft.timerPlan = { ...draft.timerPlan, [field]: clamp(Math.round(value), min, max) };
  });
}

/** One step up or down, snapping to multiples of five minutes. */
function stepPlan(field, direction) {
  const step = field === 'rounds' ? 1 : 5;
  const value = sessionPlan()[field] / step;
  const next = direction > 0 ? Math.floor(value) + 1 : Math.ceil(value) - 1;
  changePlan(field, next * step);
}

/* ---------- Progress ---------- */

function elapsedTime(session) {
  if (!session) return 0;
  const sinceStart = session.run ? Math.max(0, Date.now() - session.run) : 0;
  return Math.min(sessionPlan(session).duration, session.el + sinceStart);
}

/** Where a session stands after `elapsed` ms. */
function currentPhase(elapsed, plan) {
  let start = 0;
  for (let index = 0; index < plan.phases.length; index += 1) {
    const length = plan.phases[index];
    if (elapsed < start + length) {
      return {
        index,
        round: Math.floor(index / 2),
        isFocus: index % 2 === 0,
        isFinished: false,
        fraction: (elapsed - start) / length,
        remaining: start + length - elapsed,
      };
    }
    start += length;
  }
  return {
    index: plan.phases.length,
    round: plan.rounds - 1,
    isFocus: true,
    isFinished: true,
    fraction: 1,
    remaining: 0,
  };
}

/** Study time in ms after `elapsed` ms, without breaks. While a session is paused nothing elapses. */
function studiedTime(elapsed, plan) {
  const studied = plan.phases.map((length, index) => {
    const start = sum(plan.phases.slice(0, index));
    return index % 2 === 0 ? clamp(elapsed - start, 0, length) : 0;
  });
  return sum(studied);
}

/* ---------- Start and end times ---------- */

/** All times in which the session has been running, as { from, to } in ms. */
function runningTimes(session) {
  const { log = [], run, el } = session;
  const sinceStart = elapsedTime(session) - el;
  return run && sinceStart > 0 ? [...log, { from: run, to: run + sinceStart }] : log;
}

/** The part of them that belongs to the elapsed time from `start` to `end`. */
function timesBetween(session, start, end) {
  const times = runningTimes(session);
  // A session that was started before times were recorded has gone on for longer than they say
  let position = elapsedTime(session) - sum(times.map(({ from, to }) => to - from));
  const parts = times.map(({ from, to }) => {
    const partStart = from + Math.max(0, start - position);
    const partEnd = from + Math.min(to - from, end - position);
    position += to - from;
    return { from: partStart, to: partEnd };
  });
  return parts.filter(({ from, to }) => to > from);
}

/** The session as it is saved when its clock stops. */
const stoppedSession = (session) => ({
  ...session,
  el: elapsedTime(session),
  run: 0,
  log: runningTimes(session),
});

/* ---------- Actions ---------- */

function startSession() {
  const { focus, pause, rounds } = sessionPlan();
  saveSession({
    id: createId(),
    c: selectedCategory(),
    f: focus,
    p: pause,
    n: rounds,
    run: Date.now(),
    el: 0,
    cred: {},
  });
}

function pauseSession() {
  saveSession(stoppedSession(currentSession()));
  logStudyTime({ includeCurrentRound: true });
}

function resumeSession() {
  saveSession({ ...currentSession(), run: Date.now() });
}

/** Ends the session and returns the logged minutes and a function that brings it back. */
function endSession() {
  pauseSession();
  const session = currentSession();
  const data = documents();
  const loggedMinutes = sum(Object.values(session.cred).map(([, minutes]) => minutes));
  clearSession();
  const undo = () => {
    if (data !== documents()) return;
    saveSession(session);
    render();
  };
  return { loggedMinutes, undo };
}

/* ---------- Category ---------- */

function selectedCategory() {
  const category = currentSession()?.c || state.studyCategory;
  return studyCategories().includes(category) ? category : studyCategories()[0];
}

function changeCategory(category) {
  state.studyCategory = category;
  const session = currentSession();
  if (!session) return;

  // Time already logged for the current round moves to the new category
  const phase = currentPhase(elapsedTime(session), sessionPlan(session));
  const credits = { ...session.cred };
  if (phase.isFocus && credits[phase.round]) credits[phase.round] = [credits[phase.round][0], -1];
  saveSession({ ...session, c: category, cred: credits });
  if (logStudyTime({ includeCurrentRound: true }) && state.view === 'study') render();
}

/* ---------- Logging ---------- */

const roundEntryId = (session, round) => `${session.id}-${round}`;

/** The entry of a round that is not over yet is written again and again, so it cannot be edited. */
function isStillGrowing(entryId) {
  const session = currentSession();
  if (!session) return false;
  const phase = currentPhase(elapsedTime(session), sessionPlan(session));
  return phase.isFocus && !phase.isFinished && entryId === roundEntryId(session, phase.round);
}

/**
 * Adds finished rounds to the study diary, and on request the current one too. Every round has a
 * fixed entry id, so it is never logged twice. Returns whether anything changed.
 */
function logStudyTime({ includeCurrentRound }) {
  const session = currentSession();
  if (!session) return false;

  const plan = sessionPlan(session);
  const elapsed = elapsedTime(session);
  const focusLength = plan.focus * MINUTE;
  const credits = { ...session.cred };
  let hasChanged = false;

  for (let round = 0; round < plan.rounds; round += 1) {
    const roundStart = round * (plan.focus + plan.pause) * MINUTE;
    const studied = Math.min(focusLength, elapsed - roundStart);
    const isComplete = studied >= focusLength;
    const minutes = Math.floor(studied / MINUTE);
    const [loggedDate, loggedMinutes] = credits[round] || [];
    const isDue = isComplete || includeCurrentRound;
    if (!isDue || minutes < 1 || minutes === loggedMinutes) continue;

    const endedAt =
      isComplete && session.run ? session.run + roundStart + focusLength - session.el : Date.now();
    const date = loggedDate || toDateString(new Date(endedAt));
    const at = timesBetween(session, roundStart, roundStart + studied);
    const entry = { id: roundEntryId(session, round), c: session.c, min: minutes };
    writeStudyEntry(date, at.length ? { ...entry, at } : entry);
    credits[round] = [date, minutes];
    hasChanged = true;
  }

  if (hasChanged) saveSession({ ...session, cred: credits });
  return hasChanged;
}

function writeStudyEntry(date, entry) {
  const day = clone(dayEntry(date));
  const otherEntries = (day.learn || []).filter((existing) => existing.id !== entry.id);
  day.learn = [...otherEntries, entry];
  documents()[dayKey(date)] = day;
  saveDocument(dayKey(date));
}

/* ========== Trail ========== */

/*
 * The hiking route of the current picture and the position of the dot on it.
 *
 * Positions on the route are fractions of its length, from 0 (start) to 1 (summit). The stations
 * are real places in the picture, so the sections between them differ in length.
 *
 * Scenes in which nobody travels anywhere, such as the reading room, have no route.
 */

const DEFAULT_SCENE = 'camp-at-dusk';

const sceneWithId = (id) => SCENES.find((scene) => scene.id === id);

const currentScene = () => sceneWithId(settings().scene) ?? sceneWithId(DEFAULT_SCENE);

const hasRoute = (scene) => Boolean(scene.route);

/** A point on a route of points with two or three coordinates. */
function pointOnRoute(route, position) {
  const lastIndex = route.length - 1;
  const exactIndex = clamp(position, 0, 1) * lastIndex;
  const index = Math.min(Math.floor(exactIndex), lastIndex - 1);
  const fraction = exactIndex - index;
  const next = route[index + 1];
  return route[index].map((value, axis) => value + (next[axis] - value) * fraction);
}

/**
 * Where the dot stands after `round` finished rounds. Every break belongs to a checkpoint. With
 * fewer breaks than checkpoints some are passed without a stop, with more breaks the additional
 * ones lie between two checkpoints and have no name.
 */
function stopAfterRound(scene, round, rounds) {
  const { stations } = scene;
  const lastStation = stations.length - 1;
  const exactStation = (round / rounds) * lastStation;
  if (rounds <= lastStation || Number.isInteger(exactStation)) {
    return stations[Math.round(exactStation)];
  }
  const before = stations[Math.floor(exactStation)];
  const after = stations[Math.ceil(exactStation)];
  const fraction = exactStation - Math.floor(exactStation);
  return { name: null, at: before.at + (after.at - before.at) * fraction };
}

function routePosition(scene, phase, rounds) {
  const arrival = stopAfterRound(scene, phase.round + 1, rounds).at;
  if (!phase.isFocus) return arrival;
  const departure = stopAfterRound(scene, phase.round, rounds).at;
  return departure + (arrival - departure) * phase.fraction;
}

/** All stops on the route: the named stations plus unnamed breaks between them. */
function routeStops(scene, rounds) {
  const extraStops = Array.from({ length: rounds - 1 }, (_, index) =>
    stopAfterRound(scene, index + 1, rounds),
  ).filter((stop) => !stop.name);
  return [...scene.stations, ...extraStops];
}
