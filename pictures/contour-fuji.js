/* What moves in the picture "Contour Map: Mount Fuji", see js/scene2d/. */

registerPicture('contour-fuji', {
  fronts: [[536, 236, 976, 968]],
  sheet: [972, 1260],
  parts: [
    {
      kind: 'drift',
      at: [200, 451],
      corner: [-216, -124.8],
      sprite: [0, 788.8, 520.8, 246.4],
      speed: 16,
    },
    {
      kind: 'drift',
      at: [740, 1274],
      corner: [-274.4, -88],
      sprite: [0, 1038.4, 527.2, 219.2],
      speed: 21,
    },
    {
      kind: 'drift',
      at: [1280, 1237],
      corner: [-271.2, -133.6],
      sprite: [0, 0, 527.2, 269.6],
      speed: 26,
    },
    {
      kind: 'drift',
      at: [1820, 1220],
      corner: [-285.6, -120],
      sprite: [0, 272.8, 488.8, 258.4],
      speed: 16,
    },
    {
      kind: 'drift',
      at: [2360, 1181],
      corner: [-210.4, -144.8],
      sprite: [0, 534.4, 492.8, 251.2],
      speed: 21,
    },
    {
      kind: 'animals',
      layer: 1,
      animal: 'bird',
      count: 3,
      size: 20,
      colours: ['#4a3a30'],
      area: [300, 250, 1900, 900],
      wayOut: 1500,
    },
    {
      kind: 'settle',
      layer: 1,
      at: [620, 1140],
      corner: [-13.4, -84.4],
      sprite: [530.4, 1038.4, 27.2, 168],
      angle: 9,
      period: 11,
    },
  ],
});
