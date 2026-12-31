/* What moves in the picture "Lookout in the Mist", see js/scene2d/. */

registerPicture('misty-lookout', {
  fronts: [
    [0, 232, 2560, 1268],
    [0, 744, 2560, 756],
  ],
  sheet: [1148, 176],
  parts: [
    {
      kind: 'animals',
      animal: 'bird',
      count: 9,
      size: 20.4,
      colours: ['#b9854a'],
      area: [574, 408, 552, 144],
      heading: -1,
      wayOut: 900,
    },
    {
      kind: 'smoke',
      layer: 1,
      at: [1638, 946.5],
      size: 6.48,
      colour: '#fff7e0',
      opacity: 0.62,
    },
    {
      kind: 'waterfall',
      layer: 1,
      top: [1206.28, 1225.28, 791.19],
      bottom: [1200.28, 1232.28, 881.19],
      mist: 9,
      count: 16,
    },
    {
      kind: 'drift',
      layer: 1,
      at: [600, 960],
      corner: [-420.4, -26.4],
      sprite: [0, 67.2, 924.8, 55.2],
      speed: 9,
    },
    {
      kind: 'drift',
      layer: 1,
      at: [1700, 1000],
      corner: [-520.4, -30.4],
      sprite: [0, 0, 1144.8, 64],
      speed: 7,
    },
    {
      kind: 'drift',
      layer: 1,
      at: [2300, 880],
      corner: [-360.4, -22.4],
      sprite: [0, 125.6, 792, 47.2],
      speed: 11,
    },
  ],
});
