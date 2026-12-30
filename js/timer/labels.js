/* Names of the places on the route. They lie as small signs above the picture. */

const LABEL_GAP = 16; // pixels between a place and its sign
const LABEL_EDGE = 10; // smallest distance to the edge of the window
const LABEL_MIN_WIDTH = 700; // no names on smaller pictures
const LABEL_SIDES = ['right', 'left', 'top', 'bottom'];

const showsLabels = () => timer.isOpen && timer.element.clientWidth > LABEL_MIN_WIDTH;

/** `places` is a list of { name, x, y } in pixels. Places without a name get no sign. */
function placeLabels(scene, places) {
  const container = inTimer('.place-names');
  const isShown = showsLabels();
  container.hidden = !isShown;
  if (!isShown) return;

  const namedPlaces = places.filter((place) => place.name);
  if (container.dataset.scene !== scene.id) {
    container.dataset.scene = scene.id;
    container.innerHTML = namedPlaces
      .map((place) => `<span data-side="right">${escapeHtml(t(place.name))}</span>`)
      .join('');
  }

  const labels = [...container.children];
  const sizes = labels.map((label) => [label.offsetWidth, label.offsetHeight]);
  const usedBoxes = namedPlaces.map(({ x, y }) => boxAround(x, y, 7));
  labels.forEach((label, index) => {
    const place = namedPlaces[index];
    const { side, box } = bestSide(place, sizes[index], usedBoxes, label.dataset.side);
    usedBoxes.push(box);
    label.dataset.side = side;
    label.style.transform = `translate(${box.left.toFixed(1)}px, ${box.top.toFixed(1)}px)`;
  });
}

const boxAround = (x, y, size) => ({ left: x - size, top: y - size, right: x + size, bottom: y + size });

/** Tries the current side first, so that a sign does not jump while the scene is turned. */
function bestSide(place, size, usedBoxes, currentSide) {
  const sides = [currentSide, ...LABEL_SIDES.filter((side) => side !== currentSide)];
  const options = sides.map((side) => {
    const box = labelBox(place, size, side);
    return { side, box, overlap: sum(usedBoxes.map((used) => overlapArea(box, used))) };
  });
  return options.reduce((best, option) => (option.overlap < best.overlap ? option : best));
}

function labelBox({ x, y }, [width, height], side) {
  const [left, top] = {
    right: [x + LABEL_GAP, y - height / 2],
    left: [x - LABEL_GAP - width, y - height / 2],
    top: [x - width / 2, y - LABEL_GAP - height],
    bottom: [x - width / 2, y + LABEL_GAP],
  }[side];
  const { clientWidth, clientHeight } = timer.element;
  const insideLeft = clamp(left, LABEL_EDGE, clientWidth - width - LABEL_EDGE);
  const insideTop = clamp(top, LABEL_EDGE, clientHeight - height - LABEL_EDGE);
  return {
    left: insideLeft,
    top: insideTop,
    right: insideLeft + width,
    bottom: insideTop + height,
  };
}

function overlapArea(first, second) {
  const width = Math.min(first.right, second.right) - Math.max(first.left, second.left);
  const height = Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
  return Math.max(0, width) * Math.max(0, height);
}
