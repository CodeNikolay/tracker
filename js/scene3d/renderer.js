/*
 * Draws a model with WebGL 2: first the shadows of the sun into a texture, then the surfaces with
 * all moving parts and on top particles, lamps, stations and the walking dot.
 */

const FIELD_OF_VIEW = (20 * Math.PI) / 180;
const SHADOW_MAP_SIZE = 4096;

function compileProgram(gl, vertexSource, fragmentSource) {
  const program = gl.createProgram();
  const sources = [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ];
  for (const [type, source] of sources) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    const logs = gl.getAttachedShaders(program).map((shader) => gl.getShaderInfoLog(shader));
    throw new Error(logs.join('\n'));
  }

  const uniforms = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let index = 0; index < count; index += 1) {
    const { name } = gl.getActiveUniform(program, index);
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return { program, uniforms };
}

/** Returns null if the browser cannot draw 3D scenes. */
function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return null;

  const shadowProgram = compileProgram(gl, SHADOW_VERTEX_SHADER, SHADOW_FRAGMENT_SHADER);
  const surfaceProgram = compileProgram(gl, SURFACE_VERTEX_SHADER, SURFACE_FRAGMENT_SHADER);
  const spotProgram = compileProgram(gl, SPOT_VERTEX_SHADER, SPOT_FRAGMENT_SHADER);
  const particleProgram = compileProgram(gl, PARTICLE_VERTEX_SHADER, PARTICLE_FRAGMENT_SHADER);
  const particleSeeds = createParticleSeeds(gl);
  const shadowMapSize = Math.min(SHADOW_MAP_SIZE, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const shadowMap = createShadowMap(gl, shadowMapSize);
  const spotCorners = createSpotCorners(gl);

  let model = null;
  let surfaces = null; // { vertexArray, buffers }
  let parts = []; // moving parts of the model with the number of their first face
  let sunMatrix = null;

  function setModel(nextModel) {
    if (surfaces) {
      surfaces.buffers.forEach((buffer) => gl.deleteBuffer(buffer));
      gl.deleteVertexArray(surfaces.vertexArray);
    }
    model = nextModel;
    surfaces = createSurfaces(gl, model);
    parts = numberParts(model);
    sunMatrix = sunMatrixFor(model);
    drawShadowMap();
  }

  function drawShadowMap() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowMap.framebuffer);
    gl.viewport(0, 0, shadowMapSize, shadowMapSize);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(shadowProgram.program);
    gl.uniformMatrix4fv(shadowProgram.uniforms.sunMatrix, false, sunMatrix);
    gl.bindVertexArray(surfaces.vertexArray);
    drawFaces(0, model.stillFaces);
    for (const part of parts.filter(throwsShadow)) drawFaces(part.firstFace, part.faces);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function drawFaces(first, count) {
    const INDICES = 6; // per face
    const BYTES = 4; // per index
    gl.drawElements(gl.TRIANGLES, count * INDICES, gl.UNSIGNED_INT, first * INDICES * BYTES);
  }

  /** Everything that stands still, then each moving part where it is at the moment. */
  function drawSurfaces(uniforms, time) {
    gl.bindVertexArray(surfaces.vertexArray);
    gl.uniformMatrix4fv(uniforms.partMatrix, false, IDENTITY_MATRIX);
    gl.uniform1i(uniforms.hasOwnShadow, 1);
    drawFaces(0, model.stillFaces);
    for (const part of parts) {
      gl.uniformMatrix4fv(uniforms.partMatrix, false, partMatrix(part, time));
      gl.uniform1i(uniforms.hasOwnShadow, throwsShadow(part) ? 1 : 0);
      drawFaces(part.firstFace, part.faces);
    }
  }

  function setFires(uniforms, time) {
    const fires = (model.fires ?? []).slice(0, MOST_FIRES);
    const places = new Float32Array(MOST_FIRES * 4);
    const brightness = new Float32Array(MOST_FIRES);
    fires.forEach(({ at, reach }, index) => places.set([...at, reach], index * 4));
    brightness.set(fireBrightness(fires, time));
    gl.uniform4fv(uniforms['fires[0]'], places);
    gl.uniform1fv(uniforms['fireBrightness[0]'], brightness);
  }

  /**
   * `spots` is a list of { at, radius (pixels) or size (units), color, opacity, softness },
   * `time` the seconds that the scene has been playing and `air` comes from createSceneAir().
   */
  function draw({ camera, spots, time, air }) {
    if (!model) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    const { program, uniforms } = surfaceProgram;
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowMap.texture);
    gl.uniform1i(uniforms.shadowMap, 0);
    gl.uniform1f(uniforms.shadowMapSize, shadowMapSize);
    gl.uniform1f(uniforms.shadowTexel, (2 * shadowRadius(model)) / shadowMapSize);
    gl.uniformMatrix4fv(uniforms.viewMatrix, false, camera.matrix);
    gl.uniformMatrix4fv(uniforms.sunMatrix, false, sunMatrix);
    gl.uniform3fv(uniforms.sunDirection, model.sun.direction);
    gl.uniform3fv(uniforms.sunColor, model.sun.color);
    gl.uniform3fv(uniforms.skyColor, model.sky[0]);
    gl.uniform3fv(uniforms.cameraPosition, camera.position);
    gl.uniform1f(uniforms.lightRange, model.lightRange);
    gl.uniform1f(uniforms.unit, model.radius / 72);
    gl.uniform1f(uniforms.time, time);
    setFires(uniforms, time);
    drawSurfaces(uniforms, time);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    drawParticles({ gl, ...particleProgram, seeds: particleSeeds, model, camera, time, air });
    drawSpots(camera, spots);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
  }

  function drawSpots(camera, spots) {
    const { program, uniforms } = spotProgram;
    gl.useProgram(program);
    gl.bindVertexArray(spotCorners);
    gl.uniformMatrix4fv(uniforms.viewMatrix, false, camera.matrix);

    for (const spot of spots) {
      const radius = spot.radius ?? spot.size * camera.pixelsPerUnit;
      gl.uniform3fv(uniforms.center, spot.at);
      gl.uniform2f(uniforms.size, (2 * radius) / canvas.width, (2 * radius) / canvas.height);
      gl.uniform1f(uniforms.towardsCamera, spot.lift ?? 0.0005);
      gl.uniform3fv(uniforms.color, spot.color);
      gl.uniform1f(uniforms.softness, spot.softness);
      gl.uniform1f(uniforms.opacity, spot.opacity);
      gl.uniform1i(uniforms.isGlass, spot.isGlass ? 1 : 0);
      gl.depthFunc(gl.LESS);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (spot.hiddenOpacity) {
        // The part behind the object shines through faintly
        gl.uniform1f(uniforms.opacity, spot.hiddenOpacity);
        gl.depthFunc(gl.GEQUAL);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
  }

  return { setModel, draw };
}

/* ---------- Parts of the renderer ---------- */

const shadowRadius = (model) => model.radius * 1.12;

function sunMatrixFor(model) {
  const { radius, center, sun } = model;
  const distance = radius * 3;
  const eye = center.map((value, axis) => value + sun.direction[axis] * distance);
  const projection = orthographicMatrix(shadowRadius(model), radius, radius * 5);
  return multiplyMatrices(projection, lookAtMatrix(eye, center));
}

function numberParts(model) {
  let firstFace = model.stillFaces;
  return (model.parts ?? []).map((part) => {
    part.firstFace = firstFace;
    firstFace += part.faces;
    return part;
  });
}

function createSurfaces(gl, model) {
  const vertexArray = gl.createVertexArray();
  gl.bindVertexArray(vertexArray);

  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, model.vertices, gl.STATIC_DRAW);

  // location, components, type, normalised, offset in bytes
  const attributes = [
    [0, 3, gl.FLOAT, false, 0],
    [1, 4, gl.BYTE, false, 12],
    [2, 4, gl.UNSIGNED_BYTE, true, 16],
    [3, 4, gl.UNSIGNED_BYTE, true, 20],
  ];
  for (const [location, components, type, isNormalised, offset] of attributes) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, components, type, isNormalised, BYTES_PER_CORNER, offset);
  }

  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vertexArray, buffers: [vertexBuffer, indexBuffer] };
}

function createSpotCorners(gl) {
  const vertexArray = gl.createVertexArray();
  gl.bindVertexArray(vertexArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return vertexArray;
}

function createShadowMap(gl, size) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  const parameters = {
    [gl.TEXTURE_MIN_FILTER]: gl.LINEAR,
    [gl.TEXTURE_MAG_FILTER]: gl.LINEAR,
    [gl.TEXTURE_WRAP_S]: gl.CLAMP_TO_EDGE,
    [gl.TEXTURE_WRAP_T]: gl.CLAMP_TO_EDGE,
    [gl.TEXTURE_COMPARE_MODE]: gl.COMPARE_REF_TO_TEXTURE,
  };
  for (const [name, value] of Object.entries(parameters)) {
    gl.texParameteri(gl.TEXTURE_2D, Number(name), value);
  }
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
  gl.drawBuffers([gl.NONE]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { texture, framebuffer };
}
