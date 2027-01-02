/*
 * Study session: planning, elapsed time and logging of study time.
 *
 * The plan is `rounds` times study time with a break between two rounds. By default that is
 * three hours of study with three breaks, one at every checkpoint of the hiking route. Breaks count
 * as study time too.
 *
 * A running session is saved in the document "timer":
 *   id, c (category), f / p / n (study minutes, break minutes, rounds),
 *   el (elapsed ms), run (start time in ms, 0 while paused),
 *   log (when it has been running so far: { from, to } in ms),
 *   cred (what is already logged: round -> [date, minutes, category])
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
  return !phase.isFinished && entryId === roundEntryId(session, phase.round);
}

/**
 * Adds finished rounds to the study diary, and on request the current one too. The break after a
 * round counts as study time and belongs to its entry, only paused time does not count. A round is
 * therefore logged when its break begins and once more when the break is over. Every round has a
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
    const isLastRound = round === plan.rounds - 1;
    const roundLength = focusLength + (isLastRound ? 0 : plan.pause * MINUTE);
    const roundStart = round * (plan.focus + plan.pause) * MINUTE;
    const studied = Math.min(roundLength, elapsed - roundStart);
    const minutes = Math.floor(studied / MINUTE);
    const [loggedDate, loggedMinutes = 0, loggedCategory] = credits[round] || [];

    const isBreakOver = studied >= roundLength;
    const isBreakNew = studied >= focusLength && loggedMinutes < plan.focus;
    const isDue = isBreakOver || isBreakNew || includeCurrentRound;
    if (!isDue || minutes < 1 || minutes === loggedMinutes) continue;

    const roundEnd = roundStart + studied;
    const endedAt = session.run ? session.run + roundEnd - session.el : Date.now();
    const date = loggedDate || toDateString(new Date(endedAt));
    const category = loggedCategory ?? session.c;
    const at = timesBetween(session, roundStart, roundEnd);
    writeStudyEntry(date, {
      id: roundEntryId(session, round),
      c: category,
      min: minutes,
      b: Math.max(0, minutes - plan.focus),
      ...(at.length && { at }),
    });
    credits[round] = [date, minutes, category];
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

/* ---------- Entries from before breaks counted ---------- */

const LONGEST_STUDY_BREAK = PLAN_LIMITS.pause[1]; // minutes

/**
 * Entries of rounds as a list of { key, entry, next }, `next` being the entry of the following round
 * of the same session. Entries by hand have no number of a round at the end of their id.
 */
function loggedRounds() {
  const rounds = new Map();
  for (const key of Object.keys(ownData).filter((id) => id.startsWith('d-'))) {
    for (const entry of ownData[key].learn || []) {
      const [, sessionId, round] = /^(.+)-(\d+)$/.exec(entry.id) ?? [];
      if (sessionId) rounds.set(entry.id, { key, entry, sessionId, round: Number(round) });
    }
  }
  return [...rounds.values()].map((item) => ({
    ...item,
    next: rounds.get(`${item.sessionId}-${item.round + 1}`)?.entry,
  }));
}

/** Minutes from the end of an entry to the start of the next one, null if the times are unknown. */
function breakBetween({ entry, next }) {
  if (!entry.at?.length || !next.at?.length) return null;
  const minutes = Math.round((next.at[0].from - entry.at.at(-1).to) / MINUTE);
  return minutes >= 0 && minutes <= LONGEST_STUDY_BREAK ? minutes : null;
}

/**
 * Adds the breaks to entries that were logged without them, recognisable by the missing field `b`.
 * A break is as long as the shortest time between two rounds of the session, because a pause can
 * only make it longer. Without known times it is the break of the current plan. Whatever was
 * changed has `b` afterwards, so nothing is added twice. Returns whether anything changed.
 */
function addBreaksToOldEntries() {
  if (state.isDemo) return false;
  const oldRounds = loggedRounds().filter(
    ({ entry, next, sessionId }) =>
      next && entry.b === undefined && sessionId !== ownData.timer?.id,
  );
  const usualBreak = ownData.cfg?.timerPlan?.pause ?? DEFAULT_PLAN.pause;
  const breakOfSession = new Map();
  for (const round of oldRounds) {
    const minutes = breakBetween(round);
    if (minutes === null) continue;
    const shortest = breakOfSession.get(round.sessionId) ?? LONGEST_STUDY_BREAK;
    breakOfSession.set(round.sessionId, Math.min(shortest, minutes));
  }

  const changedKeys = new Set();
  for (const { key, entry, sessionId } of oldRounds) {
    const minutes = breakOfSession.get(sessionId) ?? usualBreak;
    const changed = { ...entry, min: entry.min + minutes, b: minutes };
    if (entry.at?.length) {
      const { to } = entry.at.at(-1);
      changed.at = [...entry.at, { from: to, to: to + minutes * MINUTE }];
    }
    ownData[key] = {
      ...ownData[key],
      learn: ownData[key].learn.map((existing) => (existing.id === entry.id ? changed : existing)),
    };
    changedKeys.add(key);
  }
  changedKeys.forEach(saveDocument);
  return changedKeys.size > 0;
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
