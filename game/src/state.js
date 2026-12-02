// Meadowmere Garden: the whole game state in one plain object, plus the
// fresh-game factory and the demo presets the screenshots use (?shot=).
// A bed holds one crop, its growth progress in days, and whether its soil
// is wet. Water and soil carry between days until the soil dries out.

import { CROP_ORDER, CROPS, START_COINS } from './config.js';

export function emptyBed() {
  return { crop: null, progress: 0, watered: false };
}

export function freshState() {
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) { seeds[id] = 0; harvest[id] = 0; }
  seeds.sunberry = 5;
  seeds.cloudcarrot = 4;
  seeds.starpepper = 3;
  seeds.moonmelon = 2;
  return {
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    seeds,
    harvest,
    beds: Array.from({ length: 12 }, () => emptyBed()),
    tool: 'can',
    selectedSeed: 'sunberry',
    message: 'Welcome to Meadowmere! Pick a seed, plant it, water it, harvest it.',
    over: false,
    won: false,
    sound: true,
    fx: [],
    mouse: { x: -100, y: -100, inside: false },
    hoverBed: -1,
    time: 0,
  };
}

// Plant a crop straight into a bed (used by the demo presets).
export function plantInBed(state, index, cropId, progress, watered) {
  const bed = state.beds[index];
  bed.crop = cropId;
  bed.progress = progress;
  bed.watered = !!watered;
}

// Screenshot presets: real game states, rendered by the game itself.
// start  — day 1, fresh tilled beds, watering can in hand.
// grow   — day 4, beds at every stage of growth, some soil freshly watered.
// harvest— day 6, ripe crops glowing, basket full, coins rolling in.
// autumn — day 18, Autumn, mixed beds under a golden sky.
export function applyDemoPreset(state, shot) {
  if (shot === 'grow') {
    state.day = 4;
    state.coins = 48;
    state.earned = 18;
    state.harvest.sunberry = 3;
    state.harvested = 3;
    plantInBed(state, 0, 'sunberry', 2, false);
    plantInBed(state, 1, 'cloudcarrot', 1.5, true);
    plantInBed(state, 2, 'starpepper', 1, true);
    plantInBed(state, 3, 'moonmelon', 0.5, false);
    plantInBed(state, 4, 'sunberry', 0.5, true);
    plantInBed(state, 5, null, 0, true);
    plantInBed(state, 6, 'cloudcarrot', 3, false);
    plantInBed(state, 7, 'starpepper', 2, true);
    plantInBed(state, 8, 'moonmelon', 2.5, false);
    plantInBed(state, 9, 'sunberry', 1, false);
    state.tool = 'can';
    state.selectedSeed = 'cloudcarrot';
    state.message = 'Day 4 — look at them grow! Water the dry beds before nightfall.';
    state.mouse = { x: 700, y: 400, inside: true };
  } else if (shot === 'harvest') {
    state.day = 6;
    state.coins = 87;
    state.earned = 62;
    state.harvest.sunberry = 6;
    state.harvest.cloudcarrot = 3;
    state.harvested = 9;
    plantInBed(state, 0, 'sunberry', 2, false);
    plantInBed(state, 1, 'cloudcarrot', 3, false);
    plantInBed(state, 2, 'sunberry', 2, false);
    plantInBed(state, 3, 'starpepper', 3, true);
    plantInBed(state, 4, 'moonmelon', 4, true);
    plantInBed(state, 5, 'cloudcarrot', 3, false);
    plantInBed(state, 6, 'starpepper', 1, false);
    plantInBed(state, 7, null, 0, true);
    plantInBed(state, 8, 'sunberry', 1, true);
    state.tool = 'basket';
    state.selectedSeed = 'sunberry';
    state.message = 'Ripe crops are glowing! Grab the basket and harvest them.';
    state.mouse = { x: 520, y: 330, inside: true };
  } else if (shot === 'autumn') {
    state.day = 18;
    state.coins = 121;
    state.earned = 104;
    state.harvest.sunberry = 8;
    state.harvest.cloudcarrot = 5;
    state.harvest.starpepper = 2;
    state.harvest.moonmelon = 1;
    state.harvested = 16;
    plantInBed(state, 0, 'moonmelon', 5, false);
    plantInBed(state, 1, 'cloudcarrot', 3, false);
    plantInBed(state, 2, 'starpepper', 4, true);
    plantInBed(state, 3, 'sunberry', 2, true);
    plantInBed(state, 4, 'moonmelon', 1.5, false);
    plantInBed(state, 5, 'cloudcarrot', 1, true);
    plantInBed(state, 6, null, 0, false);
    plantInBed(state, 7, 'sunberry', 0.5, true);
    plantInBed(state, 8, 'moonmelon', 3.5, false);
    plantInBed(state, 9, 'cloudcarrot', 2, false);
    state.tool = 'can';
    state.selectedSeed = 'moonmelon';
    state.message = 'Autumn, day 4 — Moonmelons love this season. Keep them watered!';
    state.mouse = { x: 880, y: 520, inside: true };
  } else {
    // start: fresh beds, can already in hand over the middle bed.
    state.mouse = { x: 620, y: 330, inside: true };
  }
  return state;
}
