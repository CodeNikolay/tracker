/*
 * Small things that drift through the 3D scenes: snow, leaves, spores, sparks and smoke.
 *
 * Models list them in `particles`. There are two ways to use them:
 *   { kind, count, low, high }  fills the box between two corners. What leaves it at one side
 *                               comes in again at the other. `inside` limits it to a globe.
 *   { kind, count, at }         rises from a place and disappears after `life` seconds
 *
 * Lengths and speeds below are measured in 1/72 of the radius of the scene. `carried` says how
 * much the wind takes a thing along, `pushed` how far it gives way to the pointer.
 */

const PARTICLE_KINDS = {
  snow: {
    color: [1, 1, 1],
    opacity: 0.95,
    size: 0.64,
    velocity: [0.7, 0.3, -3],
    wander: 1.3,
    carried: 1.5,
    pushed: 1,
  },
  leaves: {
    color: [0.93, 0.56, 0.2],
    opacity: 0.95,
    size: 0.95,
    velocity: [1.7, 0.7, -2],
    wander: 3,
    carried: 1.7,
    pushed: 1.25,
    isFlat: true,
  },
  petals: {
    color: [1, 0.76, 0.85],
    opacity: 0.95,
    size: 0.8,
    velocity: [1.5, 0.8, -1.7],
    wander: 3,
    carried: 1.5,
    pushed: 1.2,
    isFlat: true,
  },
  spores: {
    color: [1, 0.88, 0.54],
    opacity: 0.95,
    size: 0.62,
    velocity: [0.25, 0.1, 0.9],
    wander: 1.8,
    carried: 0.35,
    pushed: 0.8,
    isLight: true,
    pulses: true,
  },
  fireflies: {
    color: [1, 0.9, 0.45],
    opacity: 1,
    size: 0.62,
    velocity: [0.15, 0.1, 0],
    wander: 4,
    carried: 0,
    pushed: 1.1,
    isLight: true,
    pulses: true,
  },
  dust: {
    color: [1, 0.9, 0.7],
    opacity: 0.4,
    size: 0.28,
    velocity: [0.4, 0.15, -0.2],
    wander: 2.5,
    carried: 0.8,
    pushed: 1,
    isLight: true,
    pulses: true,
  },
  spray: {
    color: [0.93, 0.98, 1],
    opacity: 0.6,
    size: 0.6,
    velocity: [0, -0.6, -13],
    wander: 0.4,
    carried: 0.25,
    pushed: 0.3,
  },
  smoke: {
    color: [0.86, 0.85, 0.89],
    opacity: 0.26,
    size: 1,
    velocity: [0.9, 0.35, 2.3],
    wander: 1.1,
    carried: 0.9,
    pushed: 0.7,
    life: 7,
    growth: 3.4,
  },
  steam: {
    color: [1, 1, 1],
    opacity: 0.22,
    size: 0.7,
    velocity: [0.15, 0.1, 2],
    wander: 0.5,
    carried: 0.6,
    pushed: 0.7,
    life: 4,
    growth: 2.4,
  },
  sparks: {
    color: [1, 0.62, 0.22],
    opacity: 1,
    size: 0.34,
    velocity: [0.6, 0.3, 6],
    wander: 1.6,
    carried: 0.8,
    pushed: 0.45,
    life: 2.4,
    growth: 0.4,
    isLight: true,
  },
};

const MOST_PARTICLES = 600;
const PUFF_RADIUS = 130; // CSS pixels around the pointer
const RISING_BEND = 6; // how far the wind bends smoke while it rises

/** Four random numbers for each particle. Together with the time they decide where it is. */
function createParticleSeeds(gl) {
  const random = createRandom(7);
  const seeds = Float32Array.from({ length: MOST_PARTICLES * 4 }, random);
  const vertexArray = gl.createVertexArray();
  gl.bindVertexArray(vertexArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return vertexArray;
}

/** Draws all particles of the model. Expects blending to be on and depth writing to be off. */
function drawParticles({ gl, program, uniforms, seeds, model, camera, time, air }) {
  if (!model.particles?.length) return;
  const unit = model.radius / 72;
  gl.useProgram(program);
  gl.bindVertexArray(seeds);
  gl.uniformMatrix4fv(uniforms.viewMatrix, false, camera.matrix);
  gl.uniform1f(uniforms.time, time);

  const { canvas } = gl;
  const pixelRatio = canvas.width / canvas.clientWidth;
  const { places, directions } = air.puffValues(time, pixelRatio);
  gl.uniform2f(uniforms.canvasSize, canvas.width, canvas.height);
  gl.uniform1f(uniforms.puffRadius, PUFF_RADIUS * pixelRatio);
  gl.uniform3fv(uniforms['puffs[0]'], places);
  gl.uniform2fv(uniforms['puffDirections[0]'], directions);

  for (const swarm of model.particles) {
    const kind = PARTICLE_KINDS[swarm.kind];
    const scale = unit * (swarm.scale ?? 1);
    const low = swarm.low ?? swarm.at;
    const extent = swarm.high
      ? subtract(swarm.high, swarm.low)
      : [1, 1, 0.2].map((value) => value * (swarm.spread ?? 0.15 * unit));
    const globe = swarm.inside ?? { at: [0, 0, 0], radius: 0 };

    gl.uniform3fv(uniforms.low, low);
    gl.uniform3fv(uniforms.extent, extent);
    gl.uniform3fv(
      uniforms.velocity,
      kind.velocity.map((value) => value * scale),
    );
    gl.uniform1f(uniforms.blown, air.blown() * kind.carried * unit);
    gl.uniform1f(uniforms.breeze, windAt(time) * kind.carried * unit * RISING_BEND);
    gl.uniform1f(uniforms.pushed, kind.pushed);
    gl.uniform1f(uniforms.wander, kind.wander * scale);
    gl.uniform1f(uniforms.life, kind.life ?? 0);
    gl.uniform1f(uniforms.growth, kind.growth ?? 1);
    gl.uniform1f(uniforms.pulse, kind.pulses ? 1 : 0);
    gl.uniform1f(uniforms.size, kind.size * scale * camera.pixelsPerUnit);
    gl.uniform4f(uniforms.globe, ...globe.at, globe.radius);
    gl.uniform3fv(uniforms.color, swarm.color ?? kind.color);
    gl.uniform1f(uniforms.opacity, kind.opacity);
    gl.uniform1f(uniforms.coverage, kind.isLight ? 0 : 1);
    gl.uniform1i(uniforms.isFlat, kind.isFlat ? 1 : 0);
    gl.drawArrays(gl.POINTS, 0, Math.min(swarm.count, MOST_PARTICLES));
  }
}
