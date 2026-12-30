/* What moves in the picture "Contour Map: Matterhorn", see js/scene2d/. */

registerPicture('contour-matterhorn', {
  fronts: [[700, 344, 1496, 880]],
  sheet: [1008, 1112],
  parts: [
    {
      kind: 'drift',
      at: [200, 629],
      corner: [-282.4, -133.6],
      sprite: [0, 290.4, 519.2, 279.2],
      speed: 16,
    },
    {
      kind: 'drift',
      at: [740, 307],
      corner: [-258.4, -116.8],
      sprite: [556, 572.8, 382.4, 261.6],
      speed: 21,
    },
    {
      kind: 'drift',
      at: [1280, 312],
      corner: [-260.8, -135.2],
      sprite: [0, 0, 489.6, 287.2],
      speed: 26,
    },
    {
      kind: 'drift',
      at: [1820, 972],
      corner: [-269.6, -139.2],
      sprite: [0, 851.2, 578.4, 257.6],
      speed: 16,
    },
    {
      kind: 'drift',
      at: [2360, 751],
      corner: [-267.2, -140.8],
      sprite: [0, 572.8, 552.8, 275.2],
      speed: 21,
    },
    {
      kind: 'animals',
      layer: 1,
      animal: 'bird',
      count: 3,
      size: 20,
      colours: ['#cfdbe6'],
      area: [300, 250, 1900, 900],
      wayOut: 1500,
    },
    {
      kind: 'settle',
      layer: 1,
      at: [2110, 1160],
      corner: [-13.4, -84.4],
      sprite: [581.6, 851.2, 26.4, 168],
      angle: 9,
      period: 11,
    },
  ],
});
