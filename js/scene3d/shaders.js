/* The programs that run on the graphics card, written in GLSL. */

const MOST_FIRES = 4; // in one scene

const SHADOW_VERTEX_SHADER = `#version 300 es
  layout(location = 0) in vec3 position;
  uniform mat4 sunMatrix;

  void main() {
    gl_Position = sunMatrix * vec4(position, 1.0);
  }
`;

const SHADOW_FRAGMENT_SHADER = `#version 300 es
  precision mediump float;

  void main() {}
`;

const SURFACE_VERTEX_SHADER = `#version 300 es
  layout(location = 0) in vec3 position;
  layout(location = 1) in vec4 normalAndCorner;
  layout(location = 2) in vec4 colorAndGlow;
  layout(location = 3) in vec4 lightAndKind;

  uniform mat4 viewMatrix;
  uniform mat4 sunMatrix;
  uniform mat4 partMatrix; // moves an animated part, see life.js
  uniform bool hasOwnShadow; // the part stands in the shadow map at its original place
  uniform float shadowTexel;

  out vec3 worldPosition;
  out vec3 surfaceColor;
  out vec3 bakedLight;
  out vec3 shadowPosition;
  out vec2 facePosition;
  flat out vec3 surfaceNormal;
  flat out float glow;
  flat out int kind;

  void main() {
    int corner = int(normalAndCorner.w + 0.5);
    vec3 originalNormal = normalize(normalAndCorner.xyz);
    surfaceNormal = normalize(mat3(partMatrix) * originalNormal + originalNormal * 0.0001);
    facePosition = vec2(corner == 1 || corner == 2, corner >= 2);
    surfaceColor = colorAndGlow.rgb * colorAndGlow.rgb;
    glow = colorAndGlow.a * ${MAX_GLOW}.0;
    bakedLight = lightAndKind.rgb;
    kind = int(lightAndKind.a * 255.0 + 0.5);
    worldPosition = (partMatrix * vec4(position, 1.0)).xyz;

    // A small step away from the surface avoids that it casts a shadow on itself
    vec3 shadowPoint = hasOwnShadow ? position : worldPosition;
    vec3 shadowNormal = hasOwnShadow ? originalNormal : surfaceNormal;
    vec4 lifted = vec4(shadowPoint + shadowNormal * shadowTexel * 1.6, 1.0);
    shadowPosition = (sunMatrix * lifted).xyz * 0.5 + 0.5;
    gl_Position = viewMatrix * vec4(worldPosition, 1.0);
  }
`;

const SURFACE_FRAGMENT_SHADER = `#version 300 es
  precision highp float;
  precision highp sampler2DShadow;

  in vec3 worldPosition;
  in vec3 surfaceColor;
  in vec3 bakedLight;
  in vec3 shadowPosition;
  in vec2 facePosition;
  flat in vec3 surfaceNormal;
  flat in float glow;
  flat in int kind;

  uniform sampler2DShadow shadowMap;
  uniform float shadowMapSize;
  uniform vec3 sunDirection;
  uniform vec3 sunColor;
  uniform vec3 skyColor;
  uniform vec3 cameraPosition;
  uniform float lightRange;
  uniform float unit;
  uniform float time;
  uniform vec4 fires[${MOST_FIRES}]; // place and reach
  uniform float fireBrightness[${MOST_FIRES}];

  out vec4 result;

  const int BLOCK = ${FACE_KINDS.block};
  const int WATER = ${FACE_KINDS.water};
  const int WATERFALL = ${FACE_KINDS.waterfall};

  /* Directions into the room, in the order of the wall kinds */
  const int FIRST_WALL = ${FACE_KINDS.wallLeft};
  const int LAST_WALL = ${FACE_KINDS.wallBack};
  const vec3 INTO_ROOM[4] = vec3[](
    vec3(1.0, 0.0, 0.0), vec3(-1.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0), vec3(0.0, -1.0, 0.0)
  );

  /* Share of the sun light that arrives, averaged over a small area for soft edges */
  float sunVisibility() {
    float visible = 0.0;
    for (int x = -1; x <= 1; x += 1) {
      for (int y = -1; y <= 1; y += 1) {
        vec2 offset = vec2(x, y) * 1.1 / shadowMapSize;
        visible += texture(shadowMap, shadowPosition + vec3(offset, -0.0004));
      }
    }
    return visible / 9.0;
  }

  /* Fine joints between the blocks and a light upper edge */
  float blockShade() {
    vec2 toEdge = min(facePosition, 1.0 - facePosition);
    vec2 pixel = fwidth(facePosition);
    vec2 joint = smoothstep(vec2(0.0), vec2(0.035) + pixel, toEdge);
    float detail = clamp(1.3 - max(pixel.x, pixel.y) * 5.0, 0.0, 1.0);
    return 1.0 - (1.0 - joint.x * joint.y) * 0.2 * detail;
  }

  vec3 waterReflection(vec3 toCamera, float visibility) {
    vec2 place = worldPosition.xy / unit;
    vec3 ripples = vec3(
      sin(place.x * 2.1 + sin(place.y * 1.3 + time * 0.7) + time * 0.9)
        + 0.5 * sin(place.x * 4.7 - place.y * 2.9 - time * 1.6),
      sin(place.y * 2.6 + sin(place.x * 1.7 - time * 0.6) + time * 0.8)
        + 0.5 * sin(place.y * 5.1 + place.x * 2.3 + time * 1.4),
      0.0
    );
    vec3 normal = normalize(surfaceNormal + ripples * 0.035);
    float grazing = pow(1.0 - max(dot(normal, toCamera), 0.0), 3.0);
    vec3 middle = normalize(toCamera + sunDirection);
    float sparkle = pow(max(dot(normal, middle), 0.0), 240.0) * visibility;
    return skyColor * (0.08 + 0.6 * grazing) + sunColor * sparkle * 1.6;
  }

  float randomAt(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  }

  /* Soft random pattern between 0 and 1 */
  float noise(vec2 place) {
    vec2 cell = floor(place);
    vec2 share = fract(place);
    share = share * share * (3.0 - 2.0 * share);
    float lower = mix(randomAt(cell), randomAt(cell + vec2(1.0, 0.0)), share.x);
    float upper = mix(randomAt(cell + vec2(0.0, 1.0)), randomAt(cell + vec2(1.0)), share.x);
    return mix(lower, upper, share.y);
  }

  /* Amount of white foam: long streaks that run down */
  float foam() {
    float down = (worldPosition.z + worldPosition.y * 0.3) / unit + time * 13.0;
    float across = worldPosition.x / unit;
    float streaks = noise(vec2(across * 2.2, down * 0.22)) * 0.6
      + noise(vec2(across * 5.0 + 9.0, down * 0.45)) * 0.4;
    return smoothstep(0.42, 0.78, streaks);
  }

  /* Fires make the baked light around them brighter and darker */
  float fireLight() {
    float brightness = 1.0;
    for (int index = 0; index < ${MOST_FIRES}; index += 1) {
      vec3 offset = (worldPosition - fires[index].xyz) / max(fires[index].w, 0.001);
      brightness += fireBrightness[index] * exp(-dot(offset, offset) * 1.4);
    }
    return brightness;
  }

  /* Keeps bright areas from turning into plain white */
  vec3 softenHighlights(vec3 color) {
    vec3 compressed = 0.62 + 0.38 * (1.0 - exp((0.62 - color) / 0.38));
    return mix(color, compressed, step(0.62, color));
  }

  void main() {
    vec3 toCamera = normalize(cameraPosition - worldPosition);
    // Walls disappear when they are seen from outside, so that a room can be looked into
    bool isWall = kind >= FIRST_WALL && kind <= LAST_WALL;
    if (isWall && dot(INTO_ROOM[kind - FIRST_WALL], toCamera) < 0.0) discard;

    float visibility = sunVisibility() * max(dot(surfaceNormal, sunDirection), 0.0);
    vec3 light = bakedLight * bakedLight * lightRange * fireLight() + sunColor * visibility;

    vec3 material = surfaceColor;
    if (kind == WATERFALL) material = mix(surfaceColor * 0.82, vec3(0.94, 0.98, 1.0), foam());
    vec3 color = material * light;
    if (kind == BLOCK) color *= blockShade();
    if (kind == WATER) color += waterReflection(toCamera, visibility);
    color += surfaceColor * glow;

    color = softenHighlights(color);
    vec3 encoded = mix(
      color * 12.92,
      1.055 * pow(max(color, vec3(0.0001)), vec3(1.0 / 2.4)) - 0.055,
      step(0.0031, color)
    );
    result = vec4(encoded, 1.0);
  }
`;

/* Round spots that always face the camera: lamps, stations, the walking dot and glass globes */
const SPOT_VERTEX_SHADER = `#version 300 es
  layout(location = 0) in vec2 corner;
  uniform mat4 viewMatrix;
  uniform vec3 center;
  uniform vec2 size;
  uniform float towardsCamera;

  out vec2 place;

  void main() {
    place = corner;
    gl_Position = viewMatrix * vec4(center, 1.0);
    gl_Position.xy += corner * size * gl_Position.w;
    gl_Position.z -= towardsCamera * gl_Position.w;
  }
`;

const SPOT_FRAGMENT_SHADER = `#version 300 es
  precision mediump float;
  in vec2 place;
  uniform vec3 color;
  uniform float opacity;
  uniform float softness;
  uniform bool isGlass;

  out vec4 result;

  /* A glass globe: clear in the middle, bright at the rim and with a reflection on two sides */
  float glassBrightness(float distance) {
    float inside = 1.0 - smoothstep(0.985, 1.0, distance);
    float rim = pow(distance, 9.0) * 0.5 + 0.03;
    float band = smoothstep(0.8, 0.85, distance) * (1.0 - smoothstep(0.89, 0.93, distance));
    float angle = atan(place.y, place.x);
    float upperLeft = smoothstep(0.55, 0.2, abs(angle - 2.35));
    float lowerRight = smoothstep(0.3, 0.1, abs(angle + 0.7));
    return inside * (rim + band * (upperLeft * 0.5 + lowerRight * 0.22));
  }

  void main() {
    float distance = length(place);
    if (isGlass) {
      float brightness = glassBrightness(distance) * opacity;
      result = vec4(color * brightness, brightness * 0.6);
      return;
    }
    float falloff = 1.0 - smoothstep(1.0 - softness, 1.0, distance);
    float alpha = falloff * falloff * opacity;
    // Without own coverage the soft spots add their light to the picture behind them
    result = vec4(color * alpha, softness > 0.5 ? 0.0 : alpha);
  }
`;

/* Snow, leaves, sparks and so on. Where a particle is follows from its seed and the time alone. */
const PARTICLE_VERTEX_SHADER = `#version 300 es
  layout(location = 0) in vec4 seed;
  uniform mat4 viewMatrix;
  uniform float time;
  uniform vec3 low;
  uniform vec3 extent;
  uniform vec3 velocity;
  uniform float wander;
  uniform float life; // 0 for particles that fill a box all the time
  uniform float growth;
  uniform float pulse;
  uniform float size;
  uniform vec4 globe; // centre and radius, radius 0 for no limit
  uniform float blown; // how far the wind has carried this kind so far
  uniform float breeze; // how far it bends rising smoke at the moment
  uniform float pushed;
  uniform vec2 canvasSize;
  uniform float puffRadius;
  uniform vec3 puffs[${MOST_PUFFS}]; // place in the canvas and force
  uniform vec2 puffDirections[${MOST_PUFFS}];

  const vec3 WIND = vec3(0.92, 0.38, 0.0);

  out float visibility;
  out float spin;

  /* Way in pixels that the pointer has blown the thing at this place aside */
  vec2 pushAt(vec2 place) {
    vec2 way = vec2(0.0);
    for (int index = 0; index < ${MOST_PUFFS}; index += 1) {
      vec2 away = place - puffs[index].xy;
      float near = max(0.0, 1.0 - length(away) / puffRadius);
      vec2 direction = away / max(length(away), 1.0) + puffDirections[index] * 0.9;
      way += direction * near * puffs[index].z;
    }
    return way * puffRadius * 0.5 * pushed * (0.6 + 0.8 * seed.w);
  }

  void main() {
    vec3 position;
    float scale = 0.7 + 0.6 * seed.y;
    vec3 swing = wander * vec3(
      sin(time * 0.7 + seed.x * 40.0),
      sin(time * 0.55 + seed.y * 40.0),
      0.35 * sin(time * 0.4 + seed.z * 40.0)
    );

    if (life > 0.0) {
      float share = fract(seed.w + time / life);
      vec3 start = low + (seed.xyz - 0.5) * extent;
      position = start + velocity * share * life * (0.7 + 0.6 * seed.x) + swing * share
        + WIND * breeze * share * share;
      scale *= mix(1.0, growth, share);
      visibility = smoothstep(0.0, 0.1, share) * (1.0 - share);
    } else {
      vec3 way = velocity * time * (0.75 + 0.5 * seed.w) + WIND * blown * (0.7 + 0.6 * seed.y);
      vec3 place = fract(seed.xyz + way / extent);
      position = low + extent * place + swing;
      visibility = smoothstep(0.0, 0.07, place.z) * smoothstep(1.0, 0.93, place.z);
    }

    visibility *= mix(1.0, 0.5 + 0.5 * sin(time * 1.4 + seed.w * 50.0), pulse);
    if (globe.w > 0.0 && distance(position, globe.xyz) > globe.w) visibility = 0.0;
    spin = seed.x * 6.28 + time * (seed.z - 0.5) * 3.0;
    gl_Position = viewMatrix * vec4(position, 1.0);

    vec2 inPixels = (gl_Position.xy / gl_Position.w * vec2(0.5, -0.5) + 0.5) * canvasSize;
    vec2 push = pushAt(inPixels);
    gl_Position.xy += push / canvasSize * vec2(2.0, -2.0) * gl_Position.w;
    spin += length(push) / puffRadius * 9.0;
    gl_PointSize = max(1.5, size * scale);
  }
`;

const PARTICLE_FRAGMENT_SHADER = `#version 300 es
  precision mediump float;
  in float visibility;
  in float spin;
  uniform vec3 color;
  uniform float opacity;
  uniform float coverage; // 0 for light that is added to the picture behind it
  uniform bool isFlat; // leaves and petals

  out vec4 result;

  void main() {
    vec2 place = gl_PointCoord * 2.0 - 1.0;
    float edge = 0.1;
    if (isFlat) {
      place = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * place;
      place.y /= 0.3 + 0.25 * abs(sin(spin * 1.7));
      edge = 0.75;
    }
    float alpha = smoothstep(1.0, edge, length(place)) * visibility * opacity;
    result = vec4(color * alpha, alpha * coverage);
  }
`;
