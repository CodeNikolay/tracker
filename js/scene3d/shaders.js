/* The programs that run on the graphics card, written in GLSL. */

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
    surfaceNormal = normalize(normalAndCorner.xyz);
    facePosition = vec2(corner == 1 || corner == 2, corner >= 2);
    surfaceColor = colorAndGlow.rgb * colorAndGlow.rgb;
    glow = colorAndGlow.a * ${MAX_GLOW}.0;
    bakedLight = lightAndKind.rgb;
    kind = int(lightAndKind.a * 255.0 + 0.5);
    worldPosition = position;

    // A small step away from the surface avoids that it casts a shadow on itself
    vec4 lifted = vec4(position + surfaceNormal * shadowTexel * 1.6, 1.0);
    shadowPosition = (sunMatrix * lifted).xyz * 0.5 + 0.5;
    gl_Position = viewMatrix * vec4(position, 1.0);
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

  out vec4 result;

  const int BLOCK = ${FACE_KINDS.block};
  const int WATER = ${FACE_KINDS.water};

  /* Directions into the room, in the order of the wall kinds */
  const int FIRST_WALL = ${FACE_KINDS.wallLeft};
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
      sin(place.x * 2.1 + sin(place.y * 1.3)) + 0.5 * sin(place.x * 4.7 - place.y * 2.9),
      sin(place.y * 2.6 + sin(place.x * 1.7)) + 0.5 * sin(place.y * 5.1 + place.x * 2.3),
      0.0
    );
    vec3 normal = normalize(surfaceNormal + ripples * 0.035);
    float grazing = pow(1.0 - max(dot(normal, toCamera), 0.0), 3.0);
    vec3 middle = normalize(toCamera + sunDirection);
    float sparkle = pow(max(dot(normal, middle), 0.0), 240.0) * visibility;
    return skyColor * (0.08 + 0.6 * grazing) + sunColor * sparkle * 1.6;
  }

  /* Keeps bright areas from turning into plain white */
  vec3 softenHighlights(vec3 color) {
    vec3 compressed = 0.62 + 0.38 * (1.0 - exp((0.62 - color) / 0.38));
    return mix(color, compressed, step(0.62, color));
  }

  void main() {
    vec3 toCamera = normalize(cameraPosition - worldPosition);
    // Walls disappear when they are seen from outside, so that a room can be looked into
    if (kind >= FIRST_WALL && dot(INTO_ROOM[kind - FIRST_WALL], toCamera) < 0.0) discard;

    float visibility = sunVisibility() * max(dot(surfaceNormal, sunDirection), 0.0);
    vec3 light = bakedLight * bakedLight * lightRange + sunColor * visibility;

    vec3 color = surfaceColor * light;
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
