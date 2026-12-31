/*
 * Takes the still picture of 3D scenes and notes where their trail runs in it.
 *
 *   node render_stills.js [model ...]
 *
 * Needs Playwright with Chromium. The results go to .work/, update_scenes.py takes them from there.
 */

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const WORK = path.join(__dirname, '.work');
const ORIGIN = 'http://worlds.local';
const SCRIPTS = [
  'utils',
  'data/sample-data',
  'motion/wind',
  'scene3d/math',
  'scene3d/model',
  'scene3d/life',
  'scene3d/particles',
  'scene3d/shaders',
  'scene3d/renderer',
  'scene3d/backdrop',
  'scene3d/view',
];
const GRAPHICS_WITHOUT_CARD = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
];

const PAGE = `<!doctype html>
  <meta charset="utf-8" />
  <style>
    body { margin: 0; overflow: hidden }
    #backdrop, #scene { position: absolute; inset: 0; width: 100vw; height: 100vh }
  </style>
  <div id="backdrop"></div>
  <canvas id="scene"></canvas>
  ${SCRIPTS.map((name) => `<script src="js/${name}.js"></script>`).join('')}
  <script>
    const view = createSceneView({
      canvas: document.getElementById('scene'),
      backdrop: document.getElementById('backdrop'),
    });
    let cameraPosition;
    const lookAt = lookAtMatrix;
    lookAtMatrix = (position, target) => {
      cameraPosition = position;
      return lookAt(position, target);
    };
  </script>`;

/** Serves the files of the app without a web server. */
function serveFile(route) {
  const { pathname } = new URL(route.request().url());
  if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: PAGE });
  const file = path.join(ROOT, pathname);
  if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
  return route.fulfill({ path: file });
}

/** Runs in the page. Returns the camera and the trail in the coordinates of js/data/scenes.js. */
async function showModel(name) {
  const model = await loadModel(name);
  view.setFreeArea({ left: 170, right: 170, top: 62, bottom: 62 });
  view.setModel(model);
  view.setMarks([]);
  view.draw();
  const route = model.route?.map((point) => {
    const { x, y } = view.project(point);
    return [x * 2 - 320, y * 2 - 210];
  });
  return { camera: cameraPosition, route: route ?? null };
}

async function main() {
  const allModels = fs.readdirSync(path.join(ROOT, 'models')).map((file) => path.parse(file).name);
  const names = process.argv.length > 2 ? process.argv.slice(2) : allModels;
  fs.mkdirSync(WORK, { recursive: true });

  const browser = await chromium.launch({ args: GRAPHICS_WITHOUT_CARD });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 750 },
    deviceScaleFactor: 1.5,
  });
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.route('**/*', serveFile);
  await page.goto(`${ORIGIN}/`);
  for (const name of names) {
    const placement = await page.evaluate(showModel, name);
    await page.screenshot({ path: path.join(WORK, `${name}.png`) });
    fs.writeFileSync(path.join(WORK, `${name}.view.json`), JSON.stringify(placement));
  }
  await browser.close();
}

main();
