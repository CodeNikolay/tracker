/*
 * The sky behind a 3D scene: a colour gradient with stars, moon and clouds. It stands still, only
 * the object in front of it turns.
 *
 * backdrop: { top, bottom, glow, stars, clouds, orb: { colour, x, y, radius, isCrescent } }
 */

const SKY = { width: 1800, height: 1000 };

function backdropStars(count) {
  const random = createRandom(11);
  const star = () => {
    const y = random() * 760;
    const radius = 0.7 + random() ** 3 * 1.7;
    const opacity = (0.25 + random() * 0.7) * (1 - y / 900);
    return `
      <circle cx="${(random() * SKY.width).toFixed(0)}" cy="${y.toFixed(0)}"
        r="${radius.toFixed(1)}" fill="#fff6e4" opacity="${opacity.toFixed(2)}" />`;
  };
  return Array.from({ length: Math.round(count * 0.6) }, star).join('');
}

function backdropClouds() {
  const places = [
    [250, 190, 0.9],
    [560, 330, 0.55],
    [1190, 130, 0.6],
    [1500, 330, 1],
    [130, 560, 0.7],
  ];
  const shape = 'M-98 24a28 28 0 0 1 4-56a46 46 0 0 1 84-20a36 36 0 0 1 58 18a29 29 0 0 1 42 58z';
  return places
    .map(
      ([x, y, scale]) => `
        <path d="${shape}" transform="translate(${x} ${y}) scale(${scale})" fill="#fff"
          opacity="0.82" />`,
    )
    .join('');
}

function backdropOrb({ colour, x, y, radius, isCrescent }) {
  if (!isCrescent) {
    return `
      <circle cx="${x}" cy="${y}" r="${radius * 1.8}" fill="${colour}" opacity="0.12" />
      <circle cx="${x}" cy="${y}" r="${radius * 1.35}" fill="${colour}" opacity="0.18" />
      <circle cx="${x}" cy="${y}" r="${radius}" fill="${colour}" />`;
  }
  const inner = radius * 0.84;
  return `
    <path d="M${x} ${y - radius}a${radius} ${radius} 0 1 0 ${radius} ${radius * 1.25}
      a${inner} ${inner} 0 0 1 ${-radius} ${-radius * 1.25}z" fill="${colour}" />`;
}

function backdropSky(backdrop) {
  return `
    <svg viewBox="0 0 ${SKY.width} ${SKY.height}" preserveAspectRatio="xMidYMid slice">
      ${backdrop.stars ? backdropStars(backdrop.stars) : ''}
      ${backdrop.orb ? backdropOrb(backdrop.orb) : ''}
      ${backdrop.clouds ? backdropClouds() : ''}
    </svg>`;
}

function fillBackdrop(element, backdrop) {
  const { top, middle, bottom, glow } = backdrop;
  const gradient = `linear-gradient(${[top, middle, bottom].filter(Boolean).join(', ')})`;
  const light = `radial-gradient(60% 55% at 50% 52%, ${glow}, transparent)`;
  element.style.background = glow ? `${light}, ${gradient}` : gradient;
  element.innerHTML = backdropSky(backdrop);
}
