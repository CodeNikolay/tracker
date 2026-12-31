/*
 * Sound of the study timer: a background sound while a session runs, cosy music during its breaks
 * and short signals when it starts, when it is paused, when a break begins and when a break ends.
 *
 * Browsers slow down the timers of background tabs. The next signal is therefore planned on the
 * clock of the audio system as soon as its time is known.
 */

const FADE_IN = 3; // seconds
const FADE_OUT = 0.9;

/* Notes of a signal: [seconds after its start, frequency in Hz, length in seconds] */
const SIGNALS = {
  start: [
    [0, 523, 0.5],
    [0.16, 784, 0.9],
  ],
  // The start signal backwards, when the user presses pause
  pause: [
    [0, 784, 0.5],
    [0.16, 523, 0.9],
  ],
  // A falling chime
  breakBegins: [
    [0, 784, 1.1],
    [0.26, 659, 1.1],
    [0.52, 523, 1.7],
  ],
  // Three short, equal sounds
  breakEnds: [
    [0, 698, 0.2],
    [0.3, 698, 0.2],
    [0.6, 698, 0.2],
  ],
  finished: [
    [0, 523, 1.2],
    [0.18, 659, 1.2],
    [0.36, 784, 1.2],
    [0.54, 1047, 2.2],
  ],
};

const sound = {
  context: null,
  output: null, // volume of the background sound
  ambience: null, // { id, stop }
  signal: null, // the next signal: { index, time, oscillators }
  previewTimeout: null, // set while a sound is tried out in the settings without a running session
};

/* ---------- Audio system ---------- */

/** Creates the audio system. Browsers only let it play after the user has clicked something. */
function audioContext() {
  if (sound.context) return sound.context;
  const AudioSystem = window.AudioContext || window.webkitAudioContext;
  if (!AudioSystem) return null;
  sound.context = new AudioSystem();
  sound.context.addEventListener('statechange', updateSound);
  return sound.context;
}

function wakeSound() {
  if (!currentSession() || sound.context?.state === 'running') return;
  audioContext()?.resume();
}

document.addEventListener('pointerdown', wakeSound);
document.addEventListener('keydown', wakeSound);

/* ---------- Signals ---------- */

function playSignal(name, delay = 0) {
  const context = audioContext();
  if (!context || !preferences.signals) return [];
  context.resume();
  const volume = 0.06 + (preferences.volume / 100) * 0.2;
  const start = context.currentTime + Math.max(0.03, delay);
  return SIGNALS[name].flatMap(([offset, frequency, length]) => {
    const note = { time: start + offset, attack: 0.012, length };
    return [
      playNote(context, context.destination, { ...note, frequency, volume }),
      playNote(context, context.destination, {
        ...note,
        frequency: frequency * 2,
        volume: volume * 0.22,
      }),
    ];
  });
}

/** Which signal is heard at the end of a phase. */
function signalAfter(phase, plan) {
  if (phase.index === plan.phases.length - 1) return 'finished';
  if (!phase.isFocus) return 'breakEnds';
  return plan.pause ? 'breakBegins' : 'breakEnds';
}

/** Plans the signal at the end of the current phase, also again if its time has changed. */
function planSignal(plan, phase) {
  const TOLERANCE = 1; // seconds
  const { currentTime } = sound.context;
  const time = currentTime + phase.remaining / 1000;
  const isPlanned =
    sound.signal?.index === phase.index && Math.abs(sound.signal.time - time) < TOLERANCE;
  if (isPlanned) return;
  cancelSignal();
  sound.signal = {
    index: phase.index,
    time,
    oscillators: playSignal(signalAfter(phase, plan), time - currentTime),
  };
}

/** Cancels the planned signal, but not one whose time has come. */
function cancelSignal() {
  const isStillAhead = sound.signal && sound.signal.time > sound.context.currentTime + 0.6;
  if (isStillAhead) sound.signal.oscillators.forEach((oscillator) => oscillator.stop());
  sound.signal = null;
}

function toggleSignals() {
  setPreference('signals', !preferences.signals);
  cancelSignal();
  updateSound();
  if (preferences.signals) playSignal('breakEnds');
}

/* ---------- Background sound ---------- */

/** Choices for a dropdown. "match" fits the sound to the picture. */
function ambienceOptions() {
  const names = Object.entries(AMBIENCES)
    .filter(([id]) => id !== BREAK_AMBIENCE)
    .map(([id, { name }]) => [id, name]);
  return [['match', 'Matches the picture'], ...names, ['off', 'Off']]
    .map(([id, name]) => {
      const attribute = id === preferences.ambience ? ' selected' : '';
      return `<option value="${id}"${attribute}>${t(name)}</option>`;
    })
    .join('');
}

let ambienceBeforeMute = 'match';

function toggleAmbience() {
  const { ambience } = preferences;
  if (ambience !== 'off') ambienceBeforeMute = ambience;
  setPreference('ambience', ambience === 'off' ? ambienceBeforeMute : 'off');
  updateSound();
}

/** Id of the background sound for the current picture and settings, or null for silence. */
function wantedAmbience(isBreak = false) {
  const { ambience } = preferences;
  if (ambience === 'off') return null;
  if (isBreak) return BREAK_AMBIENCE;
  return AMBIENCES[ambience] ? ambience : currentScene().sound;
}

/** Between silence and full volume, with finer steps at the quiet end. */
const ambienceVolume = () => (preferences.volume / 100) ** 1.6 * 1.7;

function startAmbience(id) {
  const { context } = sound;
  const output = context.createGain();
  output.gain.setValueAtTime(0, context.currentTime);
  output.gain.linearRampToValueAtTime(ambienceVolume(), context.currentTime + FADE_IN);
  output.connect(context.destination);
  sound.output = output;
  sound.ambience = { id, stop: AMBIENCES[id].start(context, output) };
}

function stopAmbience() {
  if (!sound.ambience) return;
  const { output, context } = sound;
  const { stop } = sound.ambience;
  sound.ambience = null;
  output.gain.cancelScheduledValues(context.currentTime);
  output.gain.setTargetAtTime(0, context.currentTime, FADE_OUT / 4);
  setTimeout(() => {
    stop();
    output.disconnect();
  }, FADE_OUT * 1000);
}

function updateAmbience(id) {
  if ((sound.ambience?.id ?? null) === id) return;
  stopAmbience();
  if (id) startAmbience(id);
}

function changeVolume(volume) {
  setPreference('volume', volume);
  if (!sound.ambience) return;
  const { gain } = sound.output;
  gain.cancelScheduledValues(sound.context.currentTime);
  gain.setTargetAtTime(ambienceVolume(), sound.context.currentTime, 0.1);
}

/* ---------- Interface ---------- */

/** Brings the sound in line with the timer. Called with every change and twice per second. */
function updateSound() {
  const session = currentSession();
  const plan = sessionPlan(session);
  const phase = currentPhase(elapsedTime(session), plan);
  const isRunning = Boolean(session?.run) && !phase.isFinished;
  if (!isRunning) {
    // A paused session is silent, only the signal of the pause button may still fade away
    cancelSignal();
    if (!sound.previewTimeout) stopAmbience();
    return;
  }
  endPreview();
  if (sound.context?.state !== 'running') return;
  planSignal(plan, phase);
  updateAmbience(wantedAmbience(!phase.isFocus));
}

/** The start signal. It runs directly on the click, which allows the browser to play sound. */
function announceStart() {
  const context = audioContext();
  if (!context) return;
  context.resume().then(updateSound);
  playSignal('start');
}

/** Lets the user hear the chosen background sound for a few seconds in the settings. */
function previewAmbience() {
  const PREVIEW_LENGTH = 9000;
  const context = audioContext();
  if (!context || currentSession()?.run) return;
  endPreview();
  sound.previewTimeout = setTimeout(() => {
    endPreview();
    updateSound();
  }, PREVIEW_LENGTH);
  context.resume().then(() => updateAmbience(wantedAmbience()));
}

function endPreview() {
  clearTimeout(sound.previewTimeout);
  sound.previewTimeout = null;
}
