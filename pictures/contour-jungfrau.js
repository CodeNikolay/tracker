/* What moves in the picture "Contour Map: Jungfrau", see js/scene2d/. */

registerPicture('contour-jungfrau', {
  fronts: [[964, 232, 1232, 992]],
  sheet: [1028, 1084],
  parts: [
    {
      kind: 'drift',
      at: [200, 830],
      corner: [-318.4, -138.4],
      sprite: [0, 0, 573.6, 283.2],
      speed: 16,
    },
    {
      kind: 'drift',
      at: [740, 612],
      corner: [-291.2, -125.6],
      sprite: [0, 286.4, 571.2, 280],
      speed: 21,
    },
    {
      kind: 'drift',
      at: [1280, 1033],
      corner: [-304, -128.8],
      sprite: [468.8, 569.6, 486.4, 257.6],
      speed: 26,
    },
    {
      kind: 'drift',
      at: [1820, 298],
      corner: [-151.2, -132],
      sprite: [0, 569.6, 465.6, 264.8],
      speed: 16,
    },
    {
      kind: 'drift',
      at: [2360, 517],
      corner: [-281.6, -127.2],
      sprite: [0, 837.6, 586.4, 245.6],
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
      sprite: [589.6, 837.6, 26.4, 168],
      angle: 9,
      period: 11,
    },
  ],
});
