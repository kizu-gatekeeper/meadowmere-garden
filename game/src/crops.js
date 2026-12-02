// Meadowmere Garden: how crops grow, what a day does to the garden,
// and what each tool does to a bed. Pure rules — no drawing here.

import { CROPS, TOTAL_DAYS, weatherForDay, seasonForDay } from './config.js';

// 0 seed, 1 sprout, 2 growing, 3 ripe and ready to harvest.
export function growthStage(bed) {
  if (!bed.crop) return -1;
  const crop = CROPS[bed.crop];
  if (bed.progress >= crop.days) return 3;
  if (bed.progress <= 0) return 0;
  return bed.progress / crop.days < 0.5 ? 1 : 2;
}

export function isRipe(bed) {
  return bed.crop !== null && growthStage(bed) === 3;
}

export function likesSeason(cropId, seasonName) {
  return CROPS[cropId].seasons.includes(seasonName);
}

// One day passes: rain soaks every bed for free, watered crops grow
// (a full day in their favourite season, half a day outside it), and
// the soil dries out again by morning.
export function endDay(state) {
  if (state.over) return;
  const weather = weatherForDay(state.day);
  const season = seasonForDay(state.day);
  let grew = 0;
  let rained = false;
  if (weather === 'rainy') {
    rained = true;
    for (const bed of state.beds) if (bed.crop) bed.watered = true;
  }
  for (const bed of state.beds) {
    if (!bed.crop || !bed.watered) continue;
    const before = growthStage(bed);
    bed.progress += likesSeason(bed.crop, season.name) ? 1 : 0.5;
    bed.watered = false;
    if (growthStage(bed) > before) grew++;
  }
  state.day++;
  if (rained) {
    state.message = `Rain fell overnight — every bed is soaked. ${grew} crop${grew === 1 ? '' : 's'} grew a stage.`;
  } else if (grew > 0) {
    state.message = `A new day dawns. ${grew} crop${grew === 1 ? '' : 's'} grew a stage. Soil is dry — water again!`;
  } else {
    state.message = 'A new day dawns. Nothing grew — thirsty crops do not grow. Water them!';
  }
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.earned >= 150;
  }
}

export function plantSeed(state, index) {
  const bed = state.beds[index];
  if (bed.crop) { state.message = 'That bed is already planted. Harvest or clear it first.'; return false; }
  const id = state.selectedSeed;
  if (state.seeds[id] <= 0) { state.message = `No ${CROPS[id].name} seeds left — buy more from the seed pouch!`; return false; }
  state.seeds[id]--;
  bed.crop = id;
  bed.progress = 0;
  bed.watered = false;
  state.message = `${CROPS[id].name} planted! Water it so it can grow.`;
  return true;
}

export function waterBed(state, index) {
  const bed = state.beds[index];
  if (!bed.crop) { state.message = 'Nothing planted here yet — pick a seed and plant first.'; return false; }
  if (bed.watered) { state.message = 'This bed is already nicely soaked.'; return false; }
  bed.watered = true;
  state.message = `Splish splash! The ${CROPS[bed.crop].name} is watered.`;
  return true;
}

export function harvestBed(state, index) {
  const bed = state.beds[index];
  if (!bed.crop) { state.message = 'Nothing to harvest in this bed.'; return false; }
  if (!isRipe(bed)) { state.message = `The ${CROPS[bed.crop].name} is not ripe yet — give it time and water.`; return false; }
  const crop = CROPS[bed.crop];
  state.harvest[bed.crop]++;
  state.harvested++;
  state.coins += crop.value;
  state.earned += crop.value;
  state.message = `Harvested a ${crop.name} for ${crop.value} coins!`;
  state.beds[index] = { crop: null, progress: 0, watered: false };
  return true;
}

export function clearBed(state, index) {
  const bed = state.beds[index];
  if (!bed.crop) { state.message = 'This bed is already empty.'; return false; }
  state.message = `Cleared the ${CROPS[bed.crop].name} from the bed.`;
  state.beds[index] = { crop: null, progress: 0, watered: false };
  return true;
}

export function buySeed(state, id) {
  const crop = CROPS[id];
  if (state.coins < crop.price) { state.message = `Not enough coins for ${crop.name} seeds (${crop.price} coins).`; return false; }
  state.coins -= crop.price;
  state.seeds[id]++;
  state.message = `Bought a ${crop.name} seed for ${crop.price} coins.`;
  return true;
}
