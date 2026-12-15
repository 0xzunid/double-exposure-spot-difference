// Double Exposure — bootstrap. Sizes the canvas to the window while keeping
// the 1280x720 bench intact, runs the frame loop, and honours ?shot= staging
// (start | play | glasshouse | observatory) for screenshots. Fully offline:
// no network, no fonts, no images — every plate is painted by scenes.js.

import { DoubleExposure, VIEW_W, VIEW_H } from './game.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const app = new DoubleExposure(canvas, status);

const shot = new URLSearchParams(location.search).get('shot');
if (shot) app.stage(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  app.update(dt);
  app.draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
