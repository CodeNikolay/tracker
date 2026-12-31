/*
 * Movements in the 2D pictures that are drawn anew all the time: light on the water, smoke, fire,
 * stars, lit windows, birds, falling snow and so on.
 *
 * PICTURE_EFFECTS[kind] has two functions:
 *   create(part, picture)               returns what the effect has to remember, if anything
 *   draw(context, part, memory, frame)  draws one moment
 * `frame` is { time, seconds, air, grid }. Pictures made of pixels have a grid of 8 units; their
 * effects consist of squares on this grid.
 */

const snapTo = (grid, value) => (grid ? Math.round(value / grid) * grid : value);

/** A soft spot of light, or a stepped one in pixel pictures. */
function drawGlow(context, x, y, radius, colour, opacity, grid = 0) {
  if (opacity <= 0) return;
  context.fillStyle = colour;
  if (grid) {
    const [middleX, middleY] = [snapTo(grid, x), snapTo(grid, y)];
    for (const share of [1, 0.75, 0.5, 0.3]) {
      context.globalAlpha = Math.min(1, opacity * 0.2);
      const reach = Math.max(grid, radius * share);
      for (let row = -snapTo(grid, reach); row < reach; row += grid) {
        const half = snapTo(grid, Math.sqrt(Math.max(0, reach ** 2 - (row + grid / 2) ** 2)));
        context.fillRect(middleX - half, middleY + row, half * 2, grid);
      }
    }
    context.globalAlpha = 1;
    return;
  }
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(0.35, `${colour}66`);
  gradient.addColorStop(1, `${colour}00`);
  context.globalAlpha = Math.min(1, opacity);
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  context.globalAlpha = 1;
}

const randomPhases = (count) => Array.from({ length: count }, () => Math.random() * FULL_TURN);

/** Uneven brightness of a flame between 0 and 1. */
const flameStrength = (time, phase) =>
  0.72 + 0.16 * Math.sin(time * 9 + phase) + 0.12 * Math.sin(time * 15.7 + phase * 2);

/**
 * Limits what is drawn next to the given outlines, so that nothing moves on the land beside the
 * water. Each outline is a list [x, y, x, y, ...].
 */
function clipToOutlines(context, outlines) {
  context.beginPath();
  for (const outline of outlines) {
    context.moveTo(outline[0], outline[1]);
    for (let index = 2; index < outline.length; index += 2) {
      context.lineTo(outline[index], outline[index + 1]);
    }
    context.closePath();
  }
  context.clip('evenodd');
}

/** The part of the picture in which something falls or flies. */
const partArea = ({ area = [-40, -40, 2640, 1580] }) => {
  const [left, top, width, height] = area;
  return { left, top, width, height };
};

const WAY_OUT = 80; // how far animals fly beyond the edge of the picture

const PICTURE_EFFECTS = {
  /** Light on the water. `items` are [x, y, width, height, opacity, number of the colour]. */
  glints: {
    create: ({ items }) => randomPhases(items.length),
    draw(context, { items, colours, shift = 7 }, phases, { time, grid }) {
      items.forEach(([x, y, width, height, opacity, colour], index) => {
        const phase = phases[index];
        const brightness = 0.55 + 0.45 * Math.sin(time * (0.9 + (index % 5) * 0.16) + phase);
        const left = snapTo(grid, x + shift * Math.sin(time * 0.6 + phase));
        context.globalAlpha = opacity * brightness * 1.25;
        context.fillStyle = colours[colour];
        context.fillRect(left, y, width, height);
      });
      context.globalAlpha = 1;
    },
  },

  /** `items` are [x, y, radius, opacity]. */
  stars: {
    create: ({ items }) => randomPhases(items.length),
    draw(context, { items, colour }, phases, { time, grid }) {
      context.fillStyle = colour;
      items.forEach(([x, y, radius, opacity], index) => {
        const twinkle = Math.sin(time * (0.5 + (index % 7) * 0.22) + phases[index]);
        context.globalAlpha = opacity * (0.62 + 0.38 * twinkle);
        if (grid) {
          context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
          return;
        }
        context.beginPath();
        context.arc(x, y, radius * (1 + 0.18 * twinkle), 0, FULL_TURN);
        context.fill();
      });
      context.globalAlpha = 1;
    },
  },

  /** A falling star every now and then, `every` so many seconds. */
  shootingStar: {
    draw(context, { every = 14, colour = '#ffffff' }, memory, { time }) {
      const LENGTH = 1.1; // seconds
      const round = Math.floor(time / every);
      const age = time - round * every;
      if (age > LENGTH) return;
      const random = createRandom(round + 11);
      const startX = 500 + random() * 1500;
      const startY = 230 + random() * 170;
      const [x, y] = [startX + age * 520, startY + age * 190];
      const tail = 130 * Math.sin((age / LENGTH) * Math.PI);
      const gradient = context.createLinearGradient(x, y, x - tail, y - tail * 0.365);
      gradient.addColorStop(0, colour);
      gradient.addColorStop(1, `${colour}00`);
      context.strokeStyle = gradient;
      context.lineWidth = 3.5;
      context.lineCap = 'round';
      context.globalAlpha = Math.sin((age / LENGTH) * Math.PI);
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x - tail, y - tail * 0.365);
      context.stroke();
      context.globalAlpha = 1;
    },
  },

  /**
   * Windows in which the light goes on and off. `items` are [x, y, width, height, window]. A window
   * that is dark for a while is covered with `dark`. The panes of one window have the same number.
   */
  windows: {
    create: ({ items }) => randomPhases(items.length * 4),
    draw(context, { items, dark, share = 0.3 }, phases, { time }) {
      context.fillStyle = dark;
      items.forEach(([x, y, width, height, window], index) => {
        const own = window ?? index;
        const slow = Math.sin(time / (5 + (own % 6)) + phases[own]);
        const darkness = clamp((slow - 1 + 2 * share) * 14, 0, 1);
        if (!darkness) return;
        context.globalAlpha = darkness;
        context.fillRect(x, y, width, height);
      });
      context.globalAlpha = 1;
    },
  },

  /** A lamp that shines quietly or, with `isFlame`, flickers. */
  glow: {
    create: () => Math.random() * FULL_TURN,
    draw(context, { at: [x, y], radius, colour, strength = 0.5, isFlame }, phase, frame) {
      const { time, grid } = frame;
      const brightness = isFlame ? flameStrength(time, phase) : 0.8 + 0.2 * Math.sin(time + phase);
      drawGlow(context, x, y, radius, colour, strength * brightness, grid);
    },
  },

  /** Lamps of a chain or of a street, `items` are [x, y, radius]. */
  lamps: {
    create: ({ items }) => randomPhases(items.length),
    draw(context, { items, colour, strength = 0.5 }, phases, { time, grid }) {
      items.forEach(([x, y, radius], index) => {
        const brightness = 0.72 + 0.28 * Math.sin(time * 1.1 + phases[index]);
        drawGlow(context, x, y, radius, colour, strength * brightness, grid);
      });
    },
  },

  /** A camp fire with sparks. `size` is the height of the flames. */
  fire: {
    create: () => ({ phase: Math.random() * FULL_TURN, sparks: randomPhases(7) }),
    draw(context, { at: [x, y], size }, { phase, sparks }, { time, air, grid }) {
      const strength = flameStrength(time, phase);
      drawGlow(context, x, y - size * 0.4, size * 3.4, '#ffb14a', 0.55 * strength, grid);
      if (grid) {
        drawPixelFlames(context, x, y, size, time, grid);
        return;
      }
      const lean = (air.wind * 0.12 + 0.06 * Math.sin(time * 5)) * size;
      const flames = [
        ['#ff7a34', 0.44, 1, 0],
        ['#ffa63f', 0.33, 0.8, 1.3],
        ['#ffe08a', 0.18, 0.48, 2.2],
      ];
      for (const [colour, width, height, delay] of flames) {
        const tip = size * height * (0.82 + 0.24 * Math.sin(time * 8 + phase + delay));
        const half = size * width;
        const bend = lean * height + 0.05 * size * Math.sin(time * 11 + delay);
        context.fillStyle = colour;
        context.beginPath();
        context.moveTo(x - half, y);
        context.bezierCurveTo(
          x - half,
          y - tip * 0.5,
          x + bend * 0.3,
          y - tip * 0.6,
          x + bend,
          y - tip,
        );
        context.bezierCurveTo(x + half * 0.5, y - tip * 0.6, x + half, y - tip * 0.5, x + half, y);
        context.quadraticCurveTo(x, y + size * 0.14, x - half, y);
        context.fill();
      }
      sparks.forEach((sparkPhase, index) => {
        const age = (time * 0.45 + sparkPhase) % 1;
        const drift = Math.sin(age * 7 + sparkPhase) * size * 0.3 + air.wind * age * size;
        context.globalAlpha = 1 - age;
        context.fillStyle = index % 2 ? '#ffd36b' : '#ff9a4a';
        const radius = size * 0.035 * (1 - age * 0.5);
        context.beginPath();
        context.arc(x + drift, y - size * (0.7 + age * 2.6), radius, 0, FULL_TURN);
        context.fill();
      });
      context.globalAlpha = 1;
    },
  },

  /**
   * Smoke of a chimney or steam. It leans with the wind. With a `track` it comes from a locomotive,
   * `chimney` is the place of the opening on it.
   */
  smoke: {
    create: ({ count = 7 }) =>
      Array.from({ length: count }, (_, index) => ({
        age: index / count,
        source: null,
      })),
    draw(context, part, puffs, { time, seconds, air, grid }) {
      const { colour, opacity = 0.5, rise = 14, life = 7 } = part;
      context.fillStyle = colour;
      puffs.forEach((puff, index) => {
        puff.age += seconds / life;
        const isNew = puff.age >= 1;
        if (isNew) puff.age -= 1;
        if (isNew || !puff.source) puff.source = smokeSource(part, time);
        const { age } = puff;
        const { x, y, scale } = puff.source;
        if (!scale) return;
        const size = part.size * scale;
        const height = age * rise * size;
        const lean = (0.25 + air.wind * 0.5) * age * age * rise * size * 0.6;
        const left = x + lean + Math.sin(time * 0.8 + index * 2) * size * age;
        const top = y - height;

        const radius = size * (0.5 + 1.5 * age);
        context.globalAlpha = opacity * Math.min(1, age * 6) * (1 - age);
        if (grid) {
          const side = Math.max(grid, snapTo(grid, radius * 1.4));
          context.fillRect(snapTo(grid, left - side / 2), snapTo(grid, top - side / 2), side, side);
          return;
        }
        context.beginPath();
        context.arc(left, top, radius, 0, FULL_TURN);
        context.fill();
      });
      context.globalAlpha = 1;
    },
  },

  /**
   * Ripples that travel down a river. `course` are points [x, y, width of the river], `clip` are
   * the outlines of the water, see clipToOutlines().
   */
  flow: {
    create({ course, count = 40 }) {
      const lengths = trackLengths(course);
      const ripples = Array.from({ length: count }, () => ({
        place: Math.random(),
        side: Math.random() * 1.7 - 0.85,
        length: 0.6 + Math.random(),
      }));
      return { lengths, ripples };
    },
    draw(context, part, { lengths, ripples }, { time, seconds, grid }) {
      const { course, colour = '#ffffff', speed = 40, opacity = 0.5, thickness = 4 } = part;
      const total = lengths.at(-1);
      const pointAt = (distance) => {
        const next = Math.max(
          1,
          lengths.findIndex((length) => length >= distance),
        );
        const [from, to] = [course[next - 1], course[next]];
        const share = (distance - lengths[next - 1]) / (lengths[next] - lengths[next - 1] || 1);
        const value = (axis) => from[axis] + (to[axis] - from[axis]) * share;
        const direction = Math.atan2(to[1] - from[1], to[0] - from[0]);
        return { x: value(0), y: value(1), width: value(2), direction };
      };
      context.save();
      if (part.clip) clipToOutlines(context, part.clip);
      context.strokeStyle = colour;
      context.fillStyle = colour;
      context.lineCap = 'round';
      const widest = Math.max(...course.map(([, , width]) => width));
      for (const ripple of ripples) {
        const here = pointAt(ripple.place * total);
        const size = Math.max(0.25, here.width / widest);
        ripple.place = (ripple.place + (seconds * speed * size) / total) % 1;
        const [sine, cosine] = [Math.sin(here.direction), Math.cos(here.direction)];
        const offset = (ripple.side * here.width) / 2;
        const bob = Math.sin(time * 1.4 + ripple.side * 9) * 3 * size;
        const x = here.x - sine * offset;
        const y = here.y + cosine * offset + bob;
        const reach = 26 * ripple.length * size;
        context.globalAlpha = opacity * Math.sin(ripple.place * Math.PI) ** 0.5;
        if (grid) {
          const widest = Math.max(grid, snapTo(grid, here.width));
          const width = clamp(snapTo(grid, reach * 1.6), grid, widest);
          context.fillRect(snapTo(grid, x), snapTo(grid, y), width, grid);
          continue;
        }
        context.lineWidth = Math.max(1.4, thickness * size);
        context.beginPath();
        context.moveTo(x - cosine * reach, y - sine * reach);
        context.quadraticCurveTo(x, y + 4 * size, x + cosine * reach, y + sine * reach);
        context.stroke();
      }
      context.restore();
    },
  },

  /** Falling water between two edges [x, y]. `top` and `bottom` are [left, right, y]. */
  waterfall: {
    create: ({ count = 26 }) =>
      Array.from({ length: count }, () => ({
        side: Math.random(),
        start: Math.random(),
        length: 0.08 + Math.random() * 0.14,
        speed: 0.8 + Math.random() * 0.5,
      })),
    draw(context, part, streaks, { time, grid }) {
      const { top, bottom, colours = ['#ffffff'], seconds = 1.5, mist = 0 } = part;
      const height = bottom[2] - top[2];
      streaks.forEach((streak, index) => {
        const share = (time / seconds) * streak.speed + streak.start;
        const start = (share % 1) ** 1.4;
        const end = Math.min(1, start + streak.length);
        const xAt = (way) => {
          const left = top[0] + (bottom[0] - top[0]) * way;
          const right = top[1] + (bottom[1] - top[1]) * way;
          return left + (right - left) * (0.06 + 0.88 * streak.side);
        };
        const width = grid || Math.max(2, (bottom[1] - bottom[0]) / 22);
        context.fillStyle = colours[index % colours.length];
        context.globalAlpha = 0.65;
        const x = snapTo(grid, xAt(start));
        const y = snapTo(grid, top[2] + height * start);
        context.fillRect(x, y, width, snapTo(grid, height * (end - start)));
      });
      const spread = bottom[1] - bottom[0];
      for (let index = 0; index < 6 && mist; index += 1) {
        const age = (time * 0.45 + index / 6) % 1;
        const x = bottom[0] + spread * ((index * 0.37 + 0.2) % 1) + (index % 2 ? 1 : -1) * age * 20;
        context.globalAlpha = 0.4 * Math.sin(age * Math.PI) * (grid ? 0.7 : 1);
        context.fillStyle = '#ffffff';
        const radius = mist * (0.4 + age * 0.7);
        if (grid) {
          const side = snapTo(grid, radius);
          context.fillRect(snapTo(grid, x), snapTo(grid, bottom[2] - age * mist), side, side / 2);
          continue;
        }
        context.beginPath();
        context.arc(x, bottom[2] - age * mist, radius, 0, FULL_TURN);
        context.fill();
      }
      context.globalAlpha = 1;
    },
  },

  /** Rings of fish that come up. `area` is [left, top, width, height]. */
  ripples: {
    create: ({ count = 3 }) =>
      Array.from({ length: count }, (_, index) => ({ age: -index * 1.7, x: 0, y: 0 })),
    draw(context, { area, colour = '#ffffff', size = 34 }, rings, { seconds, grid }) {
      context.strokeStyle = colour;
      context.fillStyle = colour;
      for (const ring of rings) {
        ring.age += seconds / 3;
        if (ring.age > 1 || !ring.x) {
          if (ring.age > 1) ring.age = -Math.random() * 1.5;
          ring.x = area[0] + Math.random() * area[2];
          ring.y = area[1] + Math.random() * area[3];
        }
        if (ring.age <= 0) continue;
        const reach = size * (0.2 + ring.age);
        context.globalAlpha = 0.6 * (1 - ring.age);
        if (grid) {
          const [x, y] = [snapTo(grid, ring.x), snapTo(grid, ring.y)];
          context.fillRect(x - snapTo(grid, reach), y, grid * 2, grid);
          context.fillRect(x + snapTo(grid, reach), y, grid * 2, grid);
          continue;
        }
        context.lineWidth = 2.6;
        context.beginPath();
        context.ellipse(ring.x, ring.y, reach, reach * 0.3, 0, 0, FULL_TURN);
        context.stroke();
      }
      context.globalAlpha = 1;
    },
  },

  /** Beam of a lighthouse. */
  beam: {
    draw(context, { at: [x, y], length, colour = '#ffe9a8', seconds = 11 }, memory, frame) {
      const turn = (frame.time / seconds) * FULL_TURN;
      const reach = Math.cos(turn);
      const nearness = Math.max(0, Math.sin(turn)); // shines towards the viewer
      const end = x + reach * length;
      const half = 24 + 60 * Math.abs(reach) + 40 * nearness;
      const gradient = context.createLinearGradient(x, y, end || x + 1, y);
      gradient.addColorStop(0, `${colour}aa`);
      gradient.addColorStop(1, `${colour}00`);
      context.fillStyle = gradient;
      context.globalAlpha = 0.25 + 0.55 * Math.abs(reach);
      context.beginPath();
      context.moveTo(x, y - 7);
      context.lineTo(end, y - half);
      context.lineTo(end, y + half);
      context.lineTo(x, y + 7);
      context.fill();
      drawGlow(context, x, y, 60 + 130 * nearness ** 6, colour, 0.5 + 0.5 * nearness, frame.grid);
    },
  },

  /** Snow, leaves, petals and so on, see PIECE_KINDS. */
  pieces: {
    create(part) {
      const kind = PIECE_KINDS[part.shape];
      const area = partArea(part);
      return Array.from({ length: part.count }, () => createPiece(kind, { ...part, area }));
    },
    draw(context, part, pieces, { time, seconds, air, grid }) {
      const kind = PIECE_KINDS[part.shape];
      const area = partArea(part);
      const { opacity = 0.85 } = part;
      for (const piece of pieces) {
        movePiece(piece, kind, area, air, seconds);
        if (!grid) {
          drawPiece(context, piece, kind, time, opacity);
          continue;
        }
        if (piece.restingSeconds > 0) continue;
        const strength = kind.twinkles ? 0.55 + 0.45 * Math.sin(time * 1.6 + piece.phase * 3) : 1;
        const side = Math.max(grid, snapTo(grid, piece.radius * 2));
        context.globalAlpha = opacity * strength;
        context.fillStyle = piece.colour;
        context.fillRect(snapTo(grid, piece.x), snapTo(grid, piece.y), side, grid);
      }
      context.globalAlpha = 1;
    },
  },

  /** Rain in `area`. It slants with the wind. */
  rain: {
    create(part) {
      const { left, top, width, height } = partArea(part);
      return Array.from({ length: part.count }, () => ({
        x: left + Math.random() * width,
        y: top + Math.random() * height,
        pace: 0.75 + Math.random() * 0.5,
      }));
    },
    draw(context, part, drops, { seconds, air, grid }) {
      const { colour, speed = 900, length = 46, opacity = 0.4 } = part;
      const { left, top, width, height } = partArea(part);
      const slant = -0.08 - air.wind * 0.12;
      context.strokeStyle = colour;
      context.fillStyle = colour;
      context.lineWidth = 2.2;
      for (const drop of drops) {
        const way = speed * drop.pace * seconds;
        drop.x = wrap(drop.x + slant * way, left, width);
        drop.y = wrap(drop.y + way, top, height);
        const reach = length * drop.pace;
        const lean = slant * reach;
        context.globalAlpha = opacity * drop.pace;
        if (grid) {
          const [x, y] = [snapTo(grid, drop.x), snapTo(grid, drop.y)];
          context.fillRect(x, y, grid / 2, grid * 3);
          continue;
        }
        context.beginPath();
        context.moveTo(drop.x, drop.y);
        context.lineTo(drop.x + lean, drop.y + reach);
        context.stroke();
      }
      context.globalAlpha = 1;
    },
  },

  /** Birds, bats and fish. `kind` of the animal is in FLYER_KINDS. */
  animals: {
    create(part) {
      const { area, count, size, animal, heading } = part;
      const [left, top, width, height] = area;
      return Array.from({ length: count }, (_, index) =>
        createFlyer(FLYER_KINDS[animal], {
          x: left + (width * (index + Math.random())) / count,
          y: top + Math.random() * height,
          size: size * (0.7 + Math.random() * 0.5),
          heading: heading ?? (index % 2 ? 1 : -1),
        }),
      );
    },
    draw(context, part, flyers, frame) {
      const { animal, colours } = part;
      const { time, seconds, air, grid } = frame;
      const [, top, , height] = part.area;
      // They leave the picture at its sides, never in the middle of the sky
      const range = {
        left: -WAY_OUT,
        width: PICTURE_WIDTH + 2 * WAY_OUT,
        top: top - (animal === 'fish' ? 0 : WAY_OUT),
        height: height + (animal === 'fish' ? 0 : 2 * WAY_OUT),
      };
      flyers.forEach((flyer, index) => {
        moveFlyer(flyer, FLYER_KINDS[animal], range, air, seconds);
        if (flyer.restingSeconds > 0) return;
        const colour = colours[index % colours.length];
        if (part.sprites)
          drawSpriteFish(context, part.sprites[index % part.sprites.length], flyer, frame);
        else if (grid) drawPixelBird(context, flyer, colour, time, grid);
        else drawAnimal(context, animal, flyer, colour, time);
      });
      context.globalAlpha = 1;
    },
  },

  /** Shadows of clouds that pass over a map or a landscape. */
  shadows: {
    create: ({ count = 4 }) =>
      Array.from({ length: count }, (_, index) => ({
        x: (index + Math.random() * 0.5) * (3400 / count),
        y: 150 + Math.random() * 1200,
        size: 0.8 + Math.random() * 0.7,
      })),
    draw(context, { colour, speed = 16, opacity = 0.12 }, clouds, { seconds, air }) {
      for (const cloud of clouds) {
        cloud.x = wrap(cloud.x + speed * (0.6 + air.wind) * seconds, -420, 3400);
        drawGlow(context, cloud.x, cloud.y, 330 * cloud.size, colour, opacity);
        drawGlow(context, cloud.x + 190, cloud.y + 60, 260 * cloud.size, colour, opacity);
        drawGlow(context, cloud.x - 200, cloud.y + 40, 230 * cloud.size, colour, opacity);
      }
    },
  },
};

function smokeSource(part, time) {
  const [x, y] = part.at;
  if (!part.track) return { x, y, scale: 1 };
  const place = trackPlace(part, time);
  const [chimneyX, chimneyY] = part.chimney;
  return {
    x: x + place.x + chimneyX * place.scaleX,
    y: y + place.y + chimneyY * place.scaleY,
    scale: place.opacity * place.scaleY,
  };
}

function drawPixelFlames(context, x, y, size, time, grid) {
  const columns = [-1, 0, 1];
  for (const column of columns) {
    const flicker = 0.6 + 0.4 * Math.sin(time * 9 + column * 2.1);
    const height = Math.max(grid, snapTo(grid, size * flicker * (column ? 0.6 : 1)));
    const left = snapTo(grid, x) + column * grid;
    context.fillStyle = '#ff8a3d';
    context.fillRect(left, snapTo(grid, y) - height, grid, height);
    if (column) continue;
    const core = Math.max(grid, snapTo(grid, height * 0.5));
    context.fillStyle = '#ffd36b';
    context.fillRect(left, snapTo(grid, y) - core, grid, core);
  }
}

function drawAnimal(context, animal, flyer, colour, time) {
  context.save();
  context.translate(flyer.x, flyer.y);
  context.rotate(clamp((flyer.speedY / 160) * Math.sign(flyer.speedX || 1), -0.5, 0.5));
  context.scale(flyer.size, flyer.size);
  context.fillStyle = colour;
  context.strokeStyle = colour;
  if (animal === 'bat') drawBat(context, wingPosition(flyer, time));
  else drawBird(context, wingPosition(flyer, time));
  context.restore();
}

function drawPixelBird(context, flyer, colour, time, grid) {
  const [x, y] = [snapTo(grid, flyer.x), snapTo(grid, flyer.y)];
  const lift = wingPosition(flyer, time) > 0 ? -grid : grid / 2;
  context.fillStyle = colour;
  context.fillRect(x - grid * 2, y + lift, grid * 1.5, grid);
  context.fillRect(x + grid * 1.5, y + lift, grid * 1.5, grid);
  context.fillRect(x - grid / 2, y, grid * 2, grid);
}

/** A fish that was cut out of the picture. It looks into the direction in which it swims. */
function drawSpriteFish(context, sprite, flyer, frame) {
  const { grid } = frame;
  const [, , width, height] = sprite.box;
  const facesRight = flyer.speedX >= 0;
  context.save();
  context.translate(snapTo(grid, flyer.x), snapTo(grid, flyer.y));
  context.scale(facesRight === sprite.heading > 0 ? 1 : -1, 1);
  if (!grid) context.rotate(0.05 * Math.sin(flyer.beat));
  drawFromSheet(context, frame, sprite.box, [-width / 2, -height / 2]);
  context.restore();
}
