/*
 * Brings a 2D picture to life. What moves in it stands in pictures/<id>.js, a script that calls
 * registerPicture() and is only loaded when the picture is shown:
 *
 *   {
 *     grid: 8,                  only in pictures made of pixels: size of a pixel
 *     fronts: [[x, y, w, h]],   what stands in front of moving parts, images/life/<id>-front1.webp
 *     sheet: [w, h],            size of images/life/<id>-parts.webp with the cut out parts
 *     parts: [{ kind, layer, ... }],   see sprites.js and effects.js
 *   }
 *
 * The parts of layer 0 are covered by the first front, those of layer 1 by the second and so on.
 * images/life/<id>-back.webp is the picture without everything that moves. All positions are
 * units of the whole picture, which is 2560 x 1500 large.
 */

const PICTURE_FRAMES_PER_SECOND = 30;
const LONGEST_FRAME = 0.1; // seconds, after a pause of the browser the movement goes on gently

const picturePromises = {};
const pictureReceivers = {};

function registerPicture(id, picture) {
  pictureReceivers[id](picture);
}

const lifePath = (id, name) => `images/life/${id}-${name}.webp`;

function loadImage(path) {
  const image = new Image();
  image.src = path;
  return image.decode().then(() => image);
}

function loadPictureScript(id) {
  return new Promise((resolve, reject) => {
    pictureReceivers[id] = resolve;
    const script = document.createElement('script');
    script.src = `pictures/${id}.js`;
    script.onload = () => script.remove();
    script.onerror = () => {
      script.remove();
      reject(new Error(`The movements of ${id} could not be loaded.`));
    };
    document.head.append(script);
  });
}

/** Returns a promise for everything that the moving picture needs. */
function loadMovingPicture(id) {
  picturePromises[id] ??= loadPictureScript(id)
    .then(async (picture) => {
      const fronts = picture.fronts ?? [];
      const [back, sheet, ...frontImages] = await Promise.all([
        loadImage(lifePath(id, 'back')),
        picture.sheet ? loadImage(lifePath(id, 'parts')) : null,
        ...fronts.map((_, index) => loadImage(lifePath(id, `front${index + 1}`))),
      ]);
      return {
        ...picture,
        backPath: back.src,
        sheetImage: sheet,
        fronts: fronts.map((box, index) => ({ box, image: frontImages[index] })),
      };
    })
    .catch((error) => {
      delete picturePromises[id];
      throw error;
    });
  return picturePromises[id];
}

/** Draws the moving parts on a canvas that lies on the picture. */
function createPictureView(canvas) {
  const context = canvas.getContext('2d');
  let picture = null;
  let memories = [];
  let visiblePart = null; // { left, top, pixelsPerUnit } of the picture in the window
  let isPlaying = false;
  let time = 0;
  let lastFrameTime = 0;

  /** Turns window coordinates into those of the picture. */
  function toPicture(x, y) {
    const box = canvas.getBoundingClientRect();
    const { left, top, pixelsPerUnit } = visiblePart;
    return [left + (x - box.left) / pixelsPerUnit, top + (y - box.top) / pixelsPerUnit];
  }

  function fitCanvas() {
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * pixelRatio);
    const height = Math.round(canvas.clientHeight * pixelRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const scale = visiblePart.pixelsPerUnit * pixelRatio;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
    context.setTransform(scale, 0, 0, scale, -visiblePart.left * scale, -visiblePart.top * scale);
    context.imageSmoothingEnabled = !picture.grid;
    context.imageSmoothingQuality = 'high';
  }

  function drawLayer(layer, frame) {
    picture.parts.forEach((part, index) => {
      if ((part.layer ?? 0) !== layer) return;
      if (part.sprite) drawSprite(context, part, memories[index], frame);
      else PICTURE_EFFECTS[part.kind].draw(context, part, memories[index], frame);
    });
  }

  function draw(seconds) {
    if (!picture || !visiblePart || !canvas.clientWidth) return;
    fitCanvas();
    const frame = {
      time,
      seconds,
      air: surfaceAir(time, toPicture, 1 / visiblePart.pixelsPerUnit),
      grid: picture.grid ?? 0,
      sheet: picture.sheetImage,
      sheetScale: picture.sheet ? picture.sheetImage.naturalWidth / picture.sheet[0] : 1,
    };
    drawLayer(0, frame);
    picture.fronts.forEach(({ box, image }, index) => {
      context.drawImage(image, ...box);
      drawLayer(index + 1, frame);
    });
  }

  function isVisible() {
    const { top, bottom, height } = canvas.getBoundingClientRect();
    return height > 0 && bottom > 0 && top < innerHeight;
  }

  function playNextFrame(now) {
    if (!isPlaying) return;
    requestAnimationFrame(playNextFrame);
    const elapsed = now - lastFrameTime;
    if (elapsed < 1000 / PICTURE_FRAMES_PER_SECOND - 4) return;
    lastFrameTime = now;
    if (!isVisible()) return;
    const seconds = Math.min(elapsed / 1000, LONGEST_FRAME);
    time += seconds;
    draw(seconds);
  }

  return {
    setPicture(nextPicture) {
      picture = nextPicture;
      time = 40 + Math.random() * 200;
      memories = picture.parts.map((part) => {
        if (part.sprite) return createSpriteState();
        return PICTURE_EFFECTS[part.kind].create?.(part, picture);
      });
      draw(0);
    },

    clearPicture() {
      picture = null;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
    },

    hasPicture: () => Boolean(picture),

    /** `part` is { left, top, pixelsPerUnit } in units of the whole picture. */
    setVisiblePart(part) {
      const hasChanged = JSON.stringify(part) !== JSON.stringify(visiblePart);
      visiblePart = part;
      if (hasChanged) draw(0);
    },

    setPlaying(shouldPlay) {
      if (shouldPlay === isPlaying) return;
      isPlaying = shouldPlay;
      if (!isPlaying) return;
      lastFrameTime = performance.now();
      requestAnimationFrame(playNextFrame);
    },
  };
}
