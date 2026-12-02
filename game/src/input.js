// Meadowmere Garden: mouse and keyboard. Clicks are routed to the bed,
// the seed pouch, the toolbelt or the End Day button; keys mirror them.

import { CROP_ORDER, CROPS } from './config.js';
import { plantSeed, waterBed, harvestBed, clearBed, buySeed, endDay } from './crops.js';
import { hitRegions, burst } from './render.js';

function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function bedCenter(index) {
  const r = hitRegions().beds[index];
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function handleClick(state, px, py, sfx) {
  const regions = hitRegions();
  const p = { x: px, y: py };

  if (inside(p, regions.sound)) {
    state.sound = !state.sound;
    state.message = state.sound ? 'Sound on.' : 'Sound off.';
    return;
  }
  if (inside(p, regions.endDay) && !state.over) {
    endDay(state);
    sfx.day();
    return;
  }
  for (const row of regions.seedRows) {
    if (inside(p, row.buy)) { if (buySeed(state, row.id)) sfx.coin(); else sfx.error(); return; }
    if (inside(p, row)) {
      state.selectedSeed = row.id;
      state.tool = 'seed';
      state.message = `${CROPS[row.id].name} seed picked — click a bed to plant it.`;
      sfx.click();
      return;
    }
  }
  for (const tool of regions.tools) {
    if (inside(p, tool)) {
      state.tool = tool.tool;
      state.message = tool.tool === 'can' ? 'Watering can in hand — click a planted bed.'
        : tool.tool === 'basket' ? 'Basket in hand — click a ripe crop to harvest.'
        : 'Shovel in hand — click a bed to clear it.';
      sfx.click();
      return;
    }
  }
  for (let i = 0; i < regions.beds.length; i++) {
    if (!inside(p, regions.beds[i])) continue;
    const c = bedCenter(i);
    if (state.tool === 'seed') {
      if (plantSeed(state, i)) { sfx.plant(); burst(state, c.x, c.y - 30, 'spark', 8); }
      else sfx.error();
    } else if (state.tool === 'can') {
      if (waterBed(state, i)) { sfx.water(); burst(state, c.x, c.y - 20, 'drop', 12); }
      else sfx.error();
    } else if (state.tool === 'basket') {
      if (harvestBed(state, i)) { sfx.harvest(); burst(state, c.x, c.y - 30, 'coin', 6); }
      else sfx.error();
    } else if (state.tool === 'shovel') {
      if (clearBed(state, i)) sfx.click();
      else sfx.error();
    }
    return;
  }
}

export function handleKey(state, key, sfx) {
  const k = key.toLowerCase();
  if (k === 'n' || k === 'enter') {
    if (!state.over) { endDay(state); sfx.day(); }
    return;
  }
  if (k === '1') { state.tool = 'can'; state.message = 'Watering can in hand — click a planted bed.'; }
  else if (k === '2') { state.tool = 'basket'; state.message = 'Basket in hand — click a ripe crop to harvest.'; }
  else if (k === '3') { state.tool = 'shovel'; state.message = 'Shovel in hand — click a bed to clear it.'; }
  else if (k === 'q' || k === 'w' || k === 'e' || k === 'r') {
    const id = CROP_ORDER['qwer'.indexOf(k)];
    state.selectedSeed = id;
    state.tool = 'seed';
    state.message = 'Seed picked — click a bed to plant it.';
  } else return;
  sfx.click();
}

export function canvasPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * (canvas.width / rect.width),
    y: (clientY - rect.top) * (canvas.height / rect.height),
  };
}
