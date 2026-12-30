/* Vectors as [x, y, z] and matrices as 16 numbers in column order, as WebGL expects them. */

const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

function normalize(vector) {
  const length = Math.hypot(...vector) || 1;
  return vector.map((value) => value / length);
}

function multiplyMatrices(a, b) {
  const result = new Array(16).fill(0);
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      for (let k = 0; k < 4; k += 1) {
        result[column * 4 + row] += a[k * 4 + row] * b[column * 4 + k];
      }
    }
  }
  return result;
}

/** Applies a matrix to a point and returns [x, y, z, w]. */
function transformPoint(matrix, [x, y, z]) {
  return [0, 1, 2, 3].map(
    (row) => matrix[row] * x + matrix[row + 4] * y + matrix[row + 8] * z + matrix[row + 12],
  );
}

/** View from `eye` to `target`. The z axis points up. */
function lookAtMatrix(eye, target) {
  const back = normalize(subtract(eye, target));
  const right = normalize(cross([0, 0, 1], back));
  const up = cross(back, right);
  return [
    right[0], up[0], back[0], 0,
    right[1], up[1], back[1], 0,
    right[2], up[2], back[2], 0,
    -dot(right, eye), -dot(up, eye), -dot(back, eye), 1,
  ];
}

function perspectiveMatrix(fieldOfView, aspect, near, far) {
  const scale = 1 / Math.tan(fieldOfView / 2);
  const depth = 1 / (near - far);
  return [
    scale / aspect, 0, 0, 0,
    0, scale, 0, 0,
    0, 0, (far + near) * depth, -1,
    0, 0, 2 * far * near * depth, 0,
  ];
}

/** Parallel projection of a cube with the given half size, used for the light of the sun. */
function orthographicMatrix(halfSize, near, far) {
  const depth = 1 / (near - far);
  return [
    1 / halfSize, 0, 0, 0,
    0, 1 / halfSize, 0, 0,
    0, 0, 2 * depth, 0,
    0, 0, (far + near) * depth, 1,
  ];
}

/* ---------- Matrices that move an object ---------- */

const translationMatrix = ([x, y, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];

const IDENTITY_MATRIX = translationMatrix([0, 0, 0]);

/** Hides an object by shrinking it to a point. */
const VANISHED_MATRIX = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];

/** Turns by `angle` (radians) around an axis through the origin. */
function rotationMatrix(axis, angle) {
  const [x, y, z] = normalize(axis);
  const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
  const rest = 1 - cosine;
  return [
    x * x * rest + cosine, x * y * rest + z * sine, x * z * rest - y * sine, 0,
    x * y * rest - z * sine, y * y * rest + cosine, y * z * rest + x * sine, 0,
    x * z * rest + y * sine, y * z * rest - x * sine, z * z * rest + cosine, 0,
    0, 0, 0, 1,
  ];
}

/** Applies several matrices one after the other, the last one first. */
const combineMatrices = (...matrices) => matrices.reduce(multiplyMatrices);

/** Applies a matrix as if `point` were the origin. */
function matrixAround(point, matrix) {
  const back = point.map((value) => -value);
  return combineMatrices(translationMatrix(point), matrix, translationMatrix(back));
}
