/*
 * The hiking route of the current picture and the position of the dot on it.
 *
 * Positions on the route are fractions of its length, from 0 (start) to 1 (summit). The stations
 * are real places in the picture, so the sections between them differ in length.
 */

const currentScene = () => SCENES.find((scene) => scene.id === settings().scene) || SCENES[0];

function pointOnRoute(scene, position) {
  const lastIndex = scene.route.length - 1;
  const exactIndex = clamp(position, 0, 1) * lastIndex;
  const index = Math.min(Math.floor(exactIndex), lastIndex - 1);
  const fraction = exactIndex - index;
  const [x1, y1] = scene.route[index];
  const [x2, y2] = scene.route[index + 1];
  return { x: x1 + (x2 - x1) * fraction, y: y1 + (y2 - y1) * fraction };
}

/**
 * Where the dot stands after `round` finished rounds. Every break belongs to a checkpoint. With
 * fewer breaks than checkpoints some are passed without a stop, with more breaks the additional
 * ones lie between two checkpoints and have no name.
 */
function stopAfterRound(scene, round, rounds) {
  const { stations } = scene;
  const lastStation = stations.length - 1;
  const exactStation = (round / rounds) * lastStation;
  if (rounds <= lastStation || Number.isInteger(exactStation)) {
    return stations[Math.round(exactStation)];
  }
  const before = stations[Math.floor(exactStation)];
  const after = stations[Math.ceil(exactStation)];
  const fraction = exactStation - Math.floor(exactStation);
  return { name: null, at: before.at + (after.at - before.at) * fraction };
}

function routePosition(scene, phase, rounds) {
  const arrival = stopAfterRound(scene, phase.round + 1, rounds).at;
  if (!phase.isFocus) return arrival;
  const departure = stopAfterRound(scene, phase.round, rounds).at;
  return departure + (arrival - departure) * phase.fraction;
}

/** All marks on the route: the named stations plus unnamed breaks between them. */
function routeMarks(scene, rounds) {
  const extraStops = Array.from({ length: rounds - 1 }, (_, index) =>
    stopAfterRound(scene, index + 1, rounds),
  ).filter((stop) => !stop.name);
  return [...scene.stations, ...extraStops].map((stop) => ({
    name: stop.name,
    ...pointOnRoute(scene, stop.at),
  }));
}
