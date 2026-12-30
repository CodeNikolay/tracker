/*
 * Loads the 3D models. Every model is a script in models/ that calls registerModel(). Scripts
 * also load when the page is opened directly from the disk, other data files would not.
 *
 * The geometry consists of four-sided faces. A triangle repeats its last corner. Each corner has
 * a colour and the light that reaches it from the sky, from lamps and from surrounding surfaces.
 * This light was calculated in advance. Only the light of the sun is added while drawing.
 *
 * The faces of the moving parts stand at the end, in the order of `parts`, see life.js.
 */

const CORNERS = 4;
const FACE_KINDS = {
  matte: 0,
  block: 1,
  water: 2,
  // Walls of a room and what hangs on them
  wallLeft: 3,
  wallRight: 4,
  wallFront: 5,
  wallBack: 6,
  waterfall: 7,
};

/** Bytes per corner: position 12, normal and corner number 4, colour and glow 4, light and kind 4. */
const BYTES_PER_CORNER = 24;

/** Highest value of `glow` that a colour can have. */
const MAX_GLOW = 4;

/** How many decoded models are kept, because each one takes several megabytes. */
const MODELS_IN_MEMORY = 3;

const modelPromises = {};
const modelReceivers = {};

function registerModel(id, model) {
  modelReceivers[id](model);
}

/** Returns a promise for the decoded model. The last few models stay in memory. */
function loadModel(id) {
  const forgottenIds = Object.keys(modelPromises).filter((other) => other !== id);
  forgottenIds.slice(0, -MODELS_IN_MEMORY).forEach((other) => delete modelPromises[other]);
  modelPromises[id] ??= new Promise((resolve, reject) => {
    modelReceivers[id] = (model) => decodeModel(model).then(resolve, reject);
    const script = document.createElement('script');
    script.src = `models/${id}.js`;
    script.onload = () => script.remove();
    script.onerror = () => {
      script.remove();
      delete modelPromises[id];
      reject(new Error(`The model ${id} could not be loaded.`));
    };
    document.head.append(script);
  });
  return modelPromises[id];
}

async function decompress(base64) {
  const compressed = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Reads the columns of a model, in which every value is stored as difference to the one before. */
function createColumnReader(bytes, length) {
  let offset = 0;

  function nextPlain() {
    offset += length;
    return bytes.subarray(offset - length, offset);
  }

  function nextBytes() {
    const differences = nextPlain();
    const values = new Uint8Array(length);
    let value = 0;
    for (let index = 0; index < length; index += 1) {
      value = (value + differences[index]) & 255;
      values[index] = value;
    }
    return values;
  }

  function nextWords() {
    const high = nextPlain();
    const low = nextPlain();
    const values = new Uint16Array(length);
    let value = 0;
    for (let index = 0; index < length; index += 1) {
      value = (value + (high[index] << 8) + low[index]) & 65535;
      values[index] = value;
    }
    return values;
  }

  return { nextPlain, nextBytes, nextWords };
}

async function decodeModel(model) {
  const { faces } = model;
  const reader = createColumnReader(await decompress(model.data), faces);
  const readAxes = (count, read) => Array.from({ length: count }, read);

  const positions = readAxes(3, () => readAxes(CORNERS, reader.nextWords));
  const normals = readAxes(3, reader.nextBytes);
  const colours = reader.nextPlain();
  const lights = readAxes(3, () => readAxes(CORNERS, reader.nextBytes));

  const vertices = new ArrayBuffer(faces * CORNERS * BYTES_PER_CORNER);
  const floats = new Float32Array(vertices);
  const bytes = new Uint8Array(vertices);
  const palette = model.palette.map(({ color, glow, kind }) => ({
    color: color.map((value) => Math.round(Math.sqrt(value) * 255)),
    glow: Math.round((glow / MAX_GLOW) * 255),
    kind: FACE_KINDS[kind],
  }));

  for (let face = 0; face < faces; face += 1) {
    const { color, glow, kind } = palette[colours[face]];
    for (let corner = 0; corner < CORNERS; corner += 1) {
      const start = (face * CORNERS + corner) * BYTES_PER_CORNER;
      for (let axis = 0; axis < 3; axis += 1) {
        const position = positions[axis][corner][face];
        floats[start / 4 + axis] = model.origin[axis] + position * model.scale;
        bytes[start + 12 + axis] = normals[axis][face];
        bytes[start + 16 + axis] = color[axis];
        bytes[start + 20 + axis] = lights[axis][corner][face];
      }
      bytes[start + 15] = corner;
      bytes[start + 19] = glow;
      bytes[start + 23] = kind;
    }
  }

  const { data, ...properties } = model;
  return {
    ...properties,
    vertices,
    indices: faceIndices(faces),
    stillFaces: faces - sum((model.parts ?? []).map((part) => part.faces)),
  };
}

/** Two triangles per face. */
function faceIndices(faces) {
  const indices = new Uint32Array(faces * 6);
  for (let face = 0; face < faces; face += 1) {
    const first = face * CORNERS;
    indices.set([first, first + 1, first + 2, first, first + 2, first + 3], face * 6);
  }
  return indices;
}
