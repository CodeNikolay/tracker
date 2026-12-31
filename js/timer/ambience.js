/*
 * Background sounds of the study timer. Everything is calculated in the browser, there are no
 * sound files.
 *
 * AMBIENCES[id].start(context, output) starts a sound and returns a function that ends it.
 * Nature sounds are long loops of filtered noise. Music and birds are planned a few seconds
 * ahead on the clock of the audio system, so they also continue in a background tab.
 */

const LOOP_SECONDS = 12;
const PLANNING_INTERVAL = 1000; // ms
const PLANNED_AHEAD = 8; // seconds, because background tabs run timers less often

const randomBetween = (low, high) => low + Math.random() * (high - low);

const pickRandom = (values) => values[Math.floor(Math.random() * values.length)];

/* ---------- Loops of noise ---------- */

/** Fills a stereo loop. `createSource()` returns a function that delivers the next sample. */
function createLoop(context, createSource, seconds = LOOP_SECONDS) {
  const length = Math.round(seconds * context.sampleRate);
  const overlap = Math.round(context.sampleRate * 0.5);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const samples = buffer.getChannelData(channel);
    const nextSample = createSource(context.sampleRate);
    for (let index = 0; index < length; index += 1) samples[index] = nextSample(index);
    // The start fades over into what follows the end, so that the seam cannot be heard
    for (let index = 0; index < overlap; index += 1) {
      const share = index / overlap;
      const following = nextSample(length + index);
      samples[index] = samples[index] * Math.sqrt(share) + following * Math.sqrt(1 - share);
    }
  }
  return buffer;
}

const whiteNoise = () => () => Math.random() * 2 - 1;

/** Softer than white noise, like steady rain. */
function pinkNoise() {
  const parts = [0, 0, 0];
  return () => {
    const white = Math.random() * 2 - 1;
    parts[0] = 0.99765 * parts[0] + white * 0.099046;
    parts[1] = 0.963 * parts[1] + white * 0.2965164;
    parts[2] = 0.57 * parts[2] + white * 1.0526913;
    return (parts[0] + parts[1] + parts[2] + white * 0.1848) * 0.16;
  };
}

/** Deep rumbling noise, like distant surf. */
function brownNoise() {
  let level = 0;
  return () => {
    level = (level + (Math.random() * 2 - 1) * 0.02) / 1.02;
    return level * 3.2;
  };
}

/** Short clicks at random times that fade away quickly: drops of rain. */
function crackle(perSecond, fadeSeconds) {
  return (sampleRate) => {
    const fade = Math.exp(-1 / (fadeSeconds * sampleRate));
    let level = 0;
    return () => {
      if (Math.random() < perSecond / sampleRate) level = Math.random() ** 3;
      level *= fade;
      return level * (Math.random() * 2 - 1);
    };
  };
}

/** Wheels on the joints of the rails: two soft double beats per second and a half. */
function railBeats(sampleRate) {
  const beatTimes = [0, 0.17, 0.75, 0.92];
  return (index) => {
    const time = (index / sampleRate) % 1.5;
    const beat = beatTimes.findLast((start) => time >= start);
    const age = time - beat;
    return Math.sin(age * 2 * Math.PI * 78) * Math.exp(-age * 26) * 0.6;
  };
}

/**
 * Plays a loop through filters. It is made from a `source` or comes ready from `createBuffer`.
 *
 * filters: [[type, frequency, quality]], swell: { every (seconds), depth } moves the volume
 */
function playLoop(context, output, loop) {
  const { source, createBuffer, seconds, filters = [], volume, swell, pan = 0 } = loop;
  const player = context.createBufferSource();
  player.buffer = createBuffer ? createBuffer(context) : createLoop(context, source, seconds);
  player.loop = true;

  let last = player;
  const connect = (node) => {
    last.connect(node);
    last = node;
  };
  for (const [type, frequency, quality = 0.7] of filters) {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = quality;
    connect(filter);
  }
  const gain = context.createGain();
  gain.gain.value = volume;
  connect(gain);
  if (pan) {
    const panner = context.createStereoPanner();
    panner.pan.value = pan;
    connect(panner);
  }
  last.connect(output);
  player.start(0, Math.random() * player.buffer.duration);

  const stops = [() => player.stop()];
  if (swell) {
    const wave = context.createOscillator();
    const depth = context.createGain();
    wave.frequency.value = 1 / swell.every;
    depth.gain.value = volume * swell.depth;
    wave.connect(depth).connect(gain.gain);
    wave.start();
    stops.push(() => wave.stop());
  }
  return () => stops.forEach((stop) => stop());
}

/* ---------- Fire ---------- */

const FIRE_SECONDS = 26;

/**
 * One crack of burning wood, added to both channels. A fibre tears within a fraction of a
 * millisecond, which gives a sharp but tiny edge. The log answers with a short, dull knock that
 * has no clear pitch. Nothing rings on, otherwise it would sound like plastic.
 */
function addCrack(channels, sampleRate, { start, strength, pan }) {
  const length = Math.round(sampleRate * 0.09);
  const edgeFade = Math.exp(-1 / (sampleRate * randomBetween(0.0003, 0.0011)));
  const grainFade = Math.exp(-1 / (sampleRate * randomBetween(0.002, 0.004 + strength * 0.008)));
  const knockFade = Math.exp(-1 / (sampleRate * randomBetween(0.006, 0.014)));
  // Weak cracks come from deep inside the embers and sound duller
  const softness = Math.exp(
    (-2 * Math.PI * randomBetween(2200, 4200 + strength * 4500)) / sampleRate,
  );
  const knockSoftness = Math.exp((-2 * Math.PI * randomBetween(170, 420)) / sampleRate);
  const knockVolume = randomBetween(2.5, 6) * strength;

  let [edge, grain, knock] = [1, 0.4, 1];
  let [bright, dullFirst, dullSecond] = [0, 0, 0];
  for (let index = 0; index < length; index += 1) {
    const noise = Math.random() * 2 - 1;
    const tear = noise * (edge + grain * Math.random() ** 2);
    bright = tear + (bright - tear) * softness;
    const push = noise * knock;
    dullFirst = push + (dullFirst - push) * knockSoftness;
    dullSecond = dullFirst + (dullSecond - dullFirst) * knockSoftness;
    const sample = strength * (bright + dullSecond * knockVolume);

    const position = (start + index) % channels[0].length; // the loop has no seam
    channels[0][position] += sample * Math.sqrt(0.5 - pan / 2);
    channels[1][position] += sample * Math.sqrt(0.5 + pan / 2);
    edge *= edgeFade;
    grain *= grainFade;
    knock *= knockFade;
  }
}

/**
 * The crackling of a wood fire. Cracks do not come evenly: a split runs on through the wood and
 * causes a quick series of smaller ones, then it is almost quiet for a moment. Most of them are
 * very faint, only a few are loud.
 */
function createCrackling(context) {
  const { sampleRate } = context;
  const buffer = context.createBuffer(2, FIRE_SECONDS * sampleRate, sampleRate);
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)];

  let time = 0;
  while (time < FIRE_SECONDS) {
    const isSeries = Math.random() < 0.38;
    const count = isSeries ? 3 + Math.floor(Math.random() * 12) : 1;
    const loudest = 0.05 + 0.75 * Math.random() ** 4;
    const pan = randomBetween(-0.55, 0.55);
    let crackTime = time;
    for (let index = 0; index < count; index += 1) {
      addCrack(channels, sampleRate, {
        start: Math.floor(crackTime * sampleRate),
        strength: index === 0 ? loudest : loudest * randomBetween(0.08, 0.6),
        pan: clamp(pan + randomBetween(-0.15, 0.15), -1, 1),
      });
      crackTime += 0.004 - Math.log(1 - Math.random()) * 0.035;
    }
    time += -Math.log(1 - Math.random()) * 0.15;
  }
  return buffer;
}

/** The draught of the flames: a deep flutter whose strength changes irregularly. */
function flutteringFlames(sampleRate) {
  const nextNoise = brownNoise();
  const follow = 1 / (sampleRate * 0.09);
  let strength = 0.6;
  let target = 0.6;
  return () => {
    if (Math.random() < 5 / sampleRate) target = randomBetween(0.25, 1);
    strength += (target - strength) * follow;
    return nextNoise() * strength;
  };
}

const playLoops = (loops) => (context, output) => {
  const stops = loops.map((loop) => playLoop(context, output, loop));
  return () => stops.forEach((stop) => stop());
};

/* ---------- Planned notes ---------- */

/** Calls `playNext(time)` early enough. It returns the seconds until the next call is due. */
function planAhead(context, playNext) {
  let nextTime = context.currentTime + 0.3;
  const plan = () => {
    if (nextTime < context.currentTime) nextTime = context.currentTime + 0.2;
    while (nextTime < context.currentTime + PLANNED_AHEAD) nextTime += playNext(nextTime);
  };
  plan();
  const interval = setInterval(plan, PLANNING_INTERVAL);
  return () => clearInterval(interval);
}

/** One note with a soft beginning and end. `glide` is the frequency at its end. */
function playNote(context, output, note) {
  const { time, frequency, glide, type = 'sine', attack, length, volume, pan = 0 } = note;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const panner = context.createStereoPanner();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, time);
  if (glide) oscillator.frequency.exponentialRampToValueAtTime(glide, time + length);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(volume, time + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
  panner.pan.value = pan;
  oscillator.connect(gain).connect(panner).connect(output);
  oscillator.start(time);
  oscillator.stop(time + length + 0.05);
  return oscillator;
}

/** Short whistles with pauses, from changing directions. */
function playBirds(context, output) {
  return planAhead(context, (time) => {
    const pitch = randomBetween(2100, 3600);
    const pan = randomBetween(-0.8, 0.8);
    const volume = randomBetween(0.008, 0.024);
    const count = 2 + Math.floor(Math.random() * 4);
    for (let index = 0; index < count; index += 1) {
      const frequency = pitch * randomBetween(0.94, 1.08);
      playNote(context, output, {
        time: time + index * randomBetween(0.13, 0.19),
        frequency,
        glide: frequency * pickRandom([0.82, 1.2, 1.32]),
        attack: 0.015,
        length: 0.12,
        volume,
        pan,
      });
    }
    return randomBetween(2.5, 8);
  });
}

/** Two crickets that chirp in turns. */
function playCrickets(context, output) {
  return planAhead(context, (time) => {
    const isFirst = Math.random() < 0.6;
    for (let index = 0; index < 4; index += 1) {
      playNote(context, output, {
        time: time + index * 0.055,
        frequency: isFirst ? 4300 : 3850,
        attack: 0.012,
        length: 0.045,
        volume: isFirst ? 0.011 : 0.007,
        pan: isFirst ? -0.5 : 0.6,
      });
    }
    return randomBetween(0.7, 1.5);
  });
}

/* ---------- Music ---------- */

const noteFrequency = (midiNumber) => 440 * 2 ** ((midiNumber - 69) / 12);

/* Slow chords and the notes that fit on top of them, as MIDI numbers */
const CHORDS = [
  { notes: [48, 55, 60, 64, 71], melody: [72, 74, 76, 79, 83] },
  { notes: [45, 52, 60, 64, 67], melody: [72, 76, 79, 81] },
  { notes: [41, 53, 57, 60, 64], melody: [72, 76, 77, 81] },
  { notes: [43, 55, 59, 62, 69], melody: [71, 74, 79, 81] },
];
const CHORD_SECONDS = 11;

/** The sound of a large, soft room. */
function createReverb(context, seconds) {
  const length = Math.round(seconds * context.sampleRate);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const samples = buffer.getChannelData(channel);
    for (let index = 0; index < length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / length) ** 3;
    }
  }
  const reverb = context.createConvolver();
  reverb.buffer = buffer;
  return reverb;
}

function playMusic(context, output) {
  const softener = context.createBiquadFilter();
  softener.type = 'lowpass';
  softener.frequency.value = 1500;
  const dry = context.createGain();
  dry.gain.value = 1.1;
  softener.connect(dry).connect(output);
  const room = context.createGain();
  room.gain.value = 1.8;
  softener.connect(createReverb(context, 4)).connect(room).connect(output);

  let chordIndex = 0;
  return planAhead(context, (time) => {
    const chord = CHORDS[chordIndex % CHORDS.length];
    chordIndex += 1;
    chord.notes.forEach((note, index) => {
      // Two slightly different voices make a note sound warm
      for (const detune of [0.9985, 1.0015]) {
        playNote(context, softener, {
          time: time + index * 0.12,
          frequency: noteFrequency(note) * detune,
          type: index ? 'triangle' : 'sine',
          attack: 3.5,
          length: CHORD_SECONDS + 4,
          volume: index ? 0.022 : 0.05,
          pan: (index - 2) * 0.25,
        });
      }
    });

    let noteTime = time + randomBetween(1.5, 3);
    while (noteTime < time + CHORD_SECONDS - 1) {
      playNote(context, softener, {
        time: noteTime,
        frequency: noteFrequency(pickRandom(chord.melody)),
        attack: 0.02,
        length: 3.2,
        volume: randomBetween(0.018, 0.036),
        pan: randomBetween(-0.5, 0.5),
      });
      noteTime += pickRandom([0.9, 1.4, 1.8, 2.7, 3.6]);
    }
    return CHORD_SECONDS;
  });
}

/* ---------- Music for breaks ---------- */

/* Warm seventh chords as MIDI numbers, each for one bar */
const COSY_BARS = [
  { bass: 41, chord: [57, 60, 64, 67], melody: [72, 74, 76, 79] },
  { bass: 40, chord: [55, 59, 62, 67], melody: [71, 74, 76, 79] },
  { bass: 38, chord: [53, 57, 60, 64], melody: [69, 72, 74, 77] },
  { bass: 43, chord: [53, 57, 59, 64], melody: [69, 71, 74, 76] },
  { bass: 36, chord: [55, 59, 62, 64], melody: [67, 71, 74, 76] },
  { bass: 45, chord: [55, 60, 64, 67], melody: [72, 74, 76, 79] },
  { bass: 38, chord: [53, 57, 60, 65], melody: [69, 72, 74, 77] },
  { bass: 43, chord: [53, 57, 60, 62], melody: [67, 69, 72, 74] },
];
const COSY_BEAT = 60 / 72; // seconds
const COSY_SWING = 0.62; // where the second half of a beat begins

/** A soft note like that of an electric piano: a struck tone that rings with its octave. */
function playPianoNote(context, output, { time, midiNumber, length, volume, pan }) {
  const frequency = noteFrequency(midiNumber);
  const note = { time, attack: 0.012, pan };
  playNote(context, output, { ...note, frequency, type: 'triangle', length, volume });
  playNote(context, output, {
    ...note,
    frequency: frequency * 2.002,
    length: length * 0.45,
    volume: volume * 0.3,
  });
}

/** Relaxed chords with a gentle swing, a round bass and a few single notes on top. */
function playCosyMusic(context, output) {
  const softener = context.createBiquadFilter();
  softener.type = 'lowpass';
  softener.frequency.value = 1900;
  softener.connect(output);
  const room = context.createGain();
  room.gain.value = 0.7;
  softener.connect(createReverb(context, 1.6)).connect(room).connect(output);

  let barIndex = 0;
  return planAhead(context, (barTime) => {
    const { bass, chord, melody } = COSY_BARS[barIndex % COSY_BARS.length];
    barIndex += 1;
    // A person never plays exactly on the beat
    const timeOf = (beat) => barTime + beat * COSY_BEAT + randomBetween(0, 0.022);

    const playChord = (beat, length, volume) =>
      chord.forEach((midiNumber, index) => {
        playPianoNote(context, softener, {
          time: timeOf(beat) + index * 0.018,
          midiNumber,
          length,
          volume,
          pan: (index - 1.5) * 0.22,
        });
      });
    playChord(0, 3, 0.05);
    playChord(pickRandom([1 + COSY_SWING, 2 + COSY_SWING]), 1.9, 0.032);

    const playBass = (beat, midiNumber, volume) =>
      playNote(context, softener, {
        time: timeOf(beat),
        frequency: noteFrequency(midiNumber),
        attack: 0.03,
        length: 1.7,
        volume,
      });
    playBass(0, bass, 0.16);
    playBass(2, bass + 7, 0.1);

    const phrase = pickRandom([
      [],
      [1, 1 + COSY_SWING, 3],
      [2, 2 + COSY_SWING],
      [1 + COSY_SWING, 3],
    ]);
    phrase.forEach((beat) => {
      playPianoNote(context, softener, {
        time: timeOf(beat),
        midiNumber: pickRandom(melody),
        length: 1.8,
        volume: randomBetween(0.035, 0.055),
        pan: randomBetween(-0.3, 0.3),
      });
    });
    return 4 * COSY_BEAT;
  });
}

/* ---------- Catalog ---------- */

const together =
  (...parts) =>
  (context, output) => {
    const stops = parts.map((start) => start(context, output));
    return () => stops.forEach((stop) => stop());
  };

const cosyFire = [
  { createBuffer: createCrackling, filters: [['lowpass', 5000, 0.5]], volume: 0.16 },
  { source: brownNoise, filters: [['lowpass', 260]], volume: 0.07 },
];

/* Heard during breaks instead of the chosen sound, as a change from the study time */
const BREAK_AMBIENCE = 'break';

const AMBIENCES = {
  [BREAK_AMBIENCE]: {
    name: 'Cosy break music',
    start: together(playCosyMusic, playLoops(cosyFire)),
  },
  music: { name: 'Calm music', start: playMusic },
  rain: {
    name: 'Rain',
    start: playLoops([
      {
        source: pinkNoise,
        filters: [
          ['highpass', 500],
          ['lowpass', 6500],
        ],
        volume: 0.34,
      },
      { source: crackle(70, 0.003), filters: [['bandpass', 2600, 0.6]], volume: 0.5 },
    ]),
  },
  waves: {
    name: 'Waves',
    start: playLoops([
      {
        source: pinkNoise,
        filters: [['lowpass', 1100]],
        volume: 0.19,
        swell: { every: 9.5, depth: 0.8 },
        pan: -0.3,
      },
      {
        source: pinkNoise,
        filters: [['bandpass', 1900, 0.4]],
        volume: 0.1,
        swell: { every: 13, depth: 0.9 },
        pan: 0.4,
      },
      { source: brownNoise, filters: [['lowpass', 240]], volume: 0.16 },
    ]),
  },
  brook: {
    name: 'Brook',
    start: playLoops([
      { source: whiteNoise, filters: [['bandpass', 900, 1.1]], volume: 0.17 },
      {
        source: whiteNoise,
        filters: [['bandpass', 2300, 1.4]],
        volume: 0.08,
        swell: { every: 5.3, depth: 0.45 },
      },
      { source: brownNoise, filters: [['lowpass', 500]], volume: 0.16 },
    ]),
  },
  forest: {
    name: 'Forest',
    start: together(
      playLoops([
        {
          source: pinkNoise,
          filters: [['lowpass', 900]],
          volume: 0.15,
          swell: { every: 14, depth: 0.55 },
        },
      ]),
      playBirds,
    ),
  },
  campfire: {
    name: 'Campfire',
    start: playLoops([
      {
        source: flutteringFlames,
        seconds: 17,
        filters: [
          ['highpass', 45],
          ['lowpass', 260, 0.5],
        ],
        volume: 0.42,
        swell: { every: 7.9, depth: 0.25 },
      },
      // The quiet hiss of the embers
      {
        source: pinkNoise,
        filters: [
          ['highpass', 1800, 0.5],
          ['lowpass', 6000, 0.5],
        ],
        volume: 0.022,
        swell: { every: 11.3, depth: 0.5 },
      },
      {
        createBuffer: createCrackling,
        filters: [
          ['highpass', 90],
          ['lowpass', 7500, 0.5],
        ],
        volume: 1,
      },
    ]),
  },
  wind: {
    name: 'Wind',
    start: playLoops([
      {
        source: pinkNoise,
        filters: [['bandpass', 420, 0.8]],
        volume: 0.33,
        swell: { every: 11, depth: 0.65 },
        pan: -0.35,
      },
      {
        source: pinkNoise,
        filters: [['bandpass', 760, 1.6]],
        volume: 0.2,
        swell: { every: 7.3, depth: 0.85 },
        pan: 0.35,
      },
    ]),
  },
  night: {
    name: 'Summer night',
    start: together(
      playLoops([{ source: brownNoise, filters: [['lowpass', 380]], volume: 0.16 }]),
      playCrickets,
    ),
  },
  train: {
    name: 'Night train',
    start: playLoops([
      { source: brownNoise, filters: [['lowpass', 260]], volume: 0.3 },
      { source: pinkNoise, filters: [['bandpass', 700, 0.5]], volume: 0.06 },
      { source: railBeats, filters: [['lowpass', 500]], volume: 0.24 },
    ]),
  },
};
