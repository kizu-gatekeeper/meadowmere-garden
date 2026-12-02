// Meadowmere Garden: boot, game loop and wiring.
// A cozy gardening game: plant seeds, water them, watch them grow through
// four seasons, harvest for coins, and reach 150 coins in 28 days.

import { VIEW_W, VIEW_H } from './config.js';
import { freshState, applyDemoPreset } from './state.js';
import { render, updateFx, hitRegions } from './render.js';
import { handleClick, handleKey, canvasPoint } from './input.js';
import { makeSfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const state = applyDemoPreset(freshState(), params.get('shot') || 'start');
const sfx = makeSfx(state);

function trackMouse(event) {
  const p = canvasPoint(canvas, event.clientX, event.clientY);
  state.mouse = { x: p.x, y: p.y, inside: true };
  const regions = hitRegions();
  state.hoverBed = -1;
  for (let i = 0; i < regions.beds.length; i++) {
    const r = regions.beds[i];
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) state.hoverBed = i;
  }
}

canvas.addEventListener('pointermove', trackMouse);
canvas.addEventListener('pointerleave', () => { state.mouse.inside = false; state.hoverBed = -1; });
canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(canvas, event.clientX, event.clientY);
  handleClick(state, p.x, p.y, sfx);
});
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  handleKey(state, event.key, sfx);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  state.time += dt;
  updateFx(state, dt);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
