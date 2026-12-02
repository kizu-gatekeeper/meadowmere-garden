// Meadowmere Garden: everything the player sees, drawn on one canvas.
// The beds are the hero; the panels frame them. All art is drawn in code,
// so the game needs no image files at all.

import {
  VIEW_W, VIEW_H, GARDEN, CROP_ORDER, CROPS, GOAL_COINS,
  SEASON_DAYS, TOTAL_DAYS, seasonForDay, dayInSeason, weatherForDay,
} from './config.js';
import { growthStage, isRipe, likesSeason } from './crops.js';

const PANEL = '#fff8e7';
const PANEL_EDGE = '#d9c49a';
const INK = '#3a2c17';
const GREEN = '#2f7a3d';

// Where the clickable things are, so input.js can hit-test them.
export function hitRegions() {
  const beds = [];
  for (let r = 0; r < GARDEN.rows; r++) {
    for (let c = 0; c < GARDEN.cols; c++) {
      beds.push({
        x: GARDEN.x + c * (GARDEN.bedW + GARDEN.gapX),
        y: GARDEN.y + r * (GARDEN.bedH + GARDEN.gapY),
        w: GARDEN.bedW, h: GARDEN.bedH,
      });
    }
  }
  const seedRows = CROP_ORDER.map((id, i) => ({
    id, x: 16, y: 128 + i * 74, w: 212, h: 66,
    buy: { x: 196, y: 128 + i * 74 + 8, w: 32, h: 50 },
  }));
  const tools = [
    { tool: 'can', x: 16, y: 664, w: 66, h: 62 },
    { tool: 'basket', x: 90, y: 664, w: 66, h: 62 },
    { tool: 'shovel', x: 164, y: 664, w: 66, h: 62 },
  ];
  return {
    beds, seedRows, tools,
    endDay: { x: 1120, y: 10, w: 144, h: 40 },
    sound: { x: 1064, y: 10, w: 46, h: 40 },
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = INK;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 12, y + 24);
  }
}

function coin(ctx, x, y, r) {
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c89300'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#a86e00';
  ctx.font = `bold ${Math.round(r * 1.1)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
}

function weatherIcon(ctx, x, y, kind, s) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'sunny') {
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath(); ctx.arc(0, 0, 9 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 3 * s;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12 * s, Math.sin(a) * 12 * s);
      ctx.lineTo(Math.cos(a) * 16 * s, Math.sin(a) * 16 * s);
      ctx.stroke();
    }
  } else if (kind === 'rainy') {
    ctx.fillStyle = '#b8c4cc';
    ctx.beginPath(); ctx.arc(-4 * s, 0, 7 * s, 0, Math.PI * 2); ctx.arc(5 * s, -2 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4aa3df';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.arc(i * 7 * s, 12 * s, 2.5 * s, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath(); ctx.arc(-4 * s, 0, 7 * s, 0, Math.PI * 2); ctx.arc(5 * s, -2 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// One plant, drawn by crop and growth stage, centred at (cx, baseY).
function drawPlant(ctx, crop, stage, cx, baseY, t) {
  const sway = Math.sin(t / 600 + cx) * 2;
  if (stage === 0) {
    ctx.fillStyle = '#8a6b46';
    ctx.beginPath(); ctx.arc(cx - 12, baseY - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 12, baseY - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, baseY - 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b4f2e';
    ctx.beginPath(); ctx.ellipse(cx, baseY, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const h = stage === 1 ? 26 : stage === 2 ? 46 : 62;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx + sway, baseY - h / 2, cx + sway * 1.5, baseY - h); ctx.stroke();
  ctx.fillStyle = crop.sprout;
  const leaf = (dx, dy, ang) => {
    ctx.save(); ctx.translate(cx + dx, baseY + dy); ctx.rotate(ang);
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  };
  leaf(-10, -h * 0.45, -0.6); leaf(10, -h * 0.55, 0.6);
  if (stage >= 2) { leaf(-13, -h * 0.75, -0.9); leaf(13, -h * 0.8, 0.9); }
  if (stage === 2) {
    ctx.fillStyle = crop.fruit;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(cx + sway, baseY - h - 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (stage === 3) {
    ctx.fillStyle = crop.fruit;
    const spots = [[-16, -h + 6], [14, -h - 2], [0, -h - 14], [-6, -h + 16], [18, -h + 10]];
    for (const [dx, dy] of spots) {
      ctx.beginPath(); ctx.arc(cx + dx + sway * 0.5, baseY + dy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(cx + dx - 2 + sway * 0.5, baseY + dy - 2, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
    // Ripe sparkle, gently pulsing so the player can spot it at a glance.
    const p = 0.6 + 0.4 * Math.sin(t / 280 + cx);
    ctx.fillStyle = `rgba(255, 223, 63, ${p})`;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx - 26, baseY - h - 16);
    ctx.fillText('✦', cx + 26, baseY - h - 22);
  }
}

function drawBed(ctx, state, index, rect, t) {
  const bed = state.beds[index];
  ctx.fillStyle = bed.watered ? '#5d3f22' : '#8a6b46';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.strokeStyle = bed.watered ? '#3f2a15' : '#6b4f2e';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Tilled furrows.
  ctx.strokeStyle = bed.watered ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 4;
  for (let i = 1; i <= 3; i++) {
    const y = rect.y + (rect.h / 4) * i;
    ctx.beginPath(); ctx.moveTo(rect.x + 14, y); ctx.lineTo(rect.x + rect.w - 14, y); ctx.stroke();
  }
  if (bed.crop) {
    const crop = CROPS[bed.crop];
    const stage = growthStage(bed);
    const cx = rect.x + rect.w / 2;
    const baseY = rect.y + rect.h - 42;
    drawPlant(ctx, crop, stage, cx, baseY, t);
    ctx.fillStyle = 'rgba(255,248,231,0.95)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    const nameW = ctx.measureText(crop.name).width;
    rr(ctx, rect.x + 10, rect.y + 8, nameW + 14, 22, 8); ctx.fill();
    ctx.fillStyle = INK;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(crop.name, rect.x + 17, rect.y + 19);
    if (stage === 3) {
      ctx.fillStyle = '#2f7a3d';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('READY!', rect.x + rect.w - 10, rect.y + 20);
    } else {
      ctx.fillStyle = bed.watered ? '#8fd0f0' : '#ffcf5e';
      ctx.textAlign = 'right';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(bed.watered ? 'WET ✓' : 'DRY!', rect.x + rect.w - 10, rect.y + 19);
    }
    if (!likesSeason(bed.crop, seasonForDay(state.day).name)) {
      ctx.fillStyle = '#e8c88a';
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('out of season — grows slowly', rect.x + 12, rect.y + rect.h - 12);
    }
  } else {
    ctx.fillStyle = 'rgba(255,248,231,0.75)';
    ctx.font = 'italic 14px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(bed.watered ? 'wet & ready' : 'empty bed', rect.x + rect.w / 2, rect.y + rect.h / 2);
  }
  if (state.hoverBed === index) {
    ctx.strokeStyle = state.tool === 'basket' && isRipe(bed) ? '#ffd23f' : '#ffffff';
    ctx.lineWidth = 3;
    rr(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 16);
    ctx.stroke();
  }
}

function drawWateringCan(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  // Spout with drips.
  ctx.strokeStyle = '#2e7d8c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-34, -6); ctx.quadraticCurveTo(-52, -14, -58, -2); ctx.stroke();
  ctx.fillStyle = '#2e7d8c';
  ctx.beginPath(); ctx.arc(-60, 0, 7, 0, Math.PI * 2); ctx.fill();
  // Body.
  ctx.fillStyle = '#3aa7a3';
  rr(ctx, -34, -26, 62, 44, 10); ctx.fill();
  ctx.strokeStyle = '#237a76'; ctx.lineWidth = 2.5; ctx.stroke();
  // Handle.
  ctx.strokeStyle = '#237a76'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(26, -20); ctx.quadraticCurveTo(44, -8, 26, 8); ctx.stroke();
  // A gardener's hand gripping the handle.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(30, -8, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0a878';
  ctx.beginPath(); ctx.arc(34, -4, 4, 0, Math.PI * 2); ctx.fill();
  // Falling droplets.
  ctx.fillStyle = '#7ec8f0';
  const drop = (t / 300) % 1;
  for (let i = 0; i < 3; i++) {
    const yy = 8 + ((drop + i / 3) % 1) * 34;
    ctx.globalAlpha = 1 - ((drop + i / 3) % 1);
    ctx.beginPath(); ctx.arc(-62 + i * 7, yy, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawBasket(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-22, -8); ctx.quadraticCurveTo(0, -30, 22, -8); ctx.stroke();
  ctx.fillStyle = '#b98a4e';
  ctx.beginPath(); ctx.moveTo(-26, -8); ctx.lineTo(26, -8); ctx.lineTo(20, 14); ctx.lineTo(-20, 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-26, -8); ctx.lineTo(26, -8); ctx.lineTo(20, 14); ctx.lineTo(-20, 14); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#ff5d8f'; ctx.beginPath(); ctx.arc(-10, -12, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff8c42'; ctx.beginPath(); ctx.arc(4, -14, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(14, -10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawShovel(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(0.5);
  ctx.strokeStyle = '#8a6b46'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 8); ctx.stroke();
  ctx.fillStyle = '#9aa5ad';
  ctx.beginPath(); ctx.moveTo(-9, 6); ctx.lineTo(9, 6); ctx.lineTo(6, 26); ctx.quadraticCurveTo(0, 32, -6, 26); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawToolIcon(ctx, tool, x, y, scale) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  if (tool === 'can') drawWateringCan(ctx, 0, 0, 0);
  else if (tool === 'basket') drawBasket(ctx, 0, 0);
  else drawShovel(ctx, 0, 0);
  ctx.restore();
}

export function render(ctx, state) {
  const t = state.time;
  const season = seasonForDay(state.day);
  const regions = hitRegions();

  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.45, '#cfeec0');
  sky.addColorStop(0.451, '#79bd5a');
  sky.addColorStop(1, '#5da244');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(180 + Math.sin(t / 9000) * 20, 40, 60, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1080, 30, 70, 18, 0, 0, Math.PI * 2); ctx.fill();

  // --- Top bar ---
  ctx.fillStyle = 'rgba(46,74,47,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 58);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Meadowmere Garden', 16, 30);
  coin(ctx, 312, 30, 13);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${state.coins}`, 332, 30);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${state.day} of ${TOTAL_DAYS}  •  ${season.name} ${dayInSeason(state.day)}/${SEASON_DAYS}`, 392, 30);
  ctx.fillStyle = '#bfe8c0';
  ctx.textAlign = 'left';
  ctx.fillText(`Goal: earn ${GOAL_COINS}¢  •  earned ${state.earned}¢`, 672, 30);
  // Sound toggle.
  ctx.fillStyle = '#fff8e7';
  rr(ctx, regions.sound.x, regions.sound.y, regions.sound.w, regions.sound.h, 8); ctx.fill();
  ctx.fillStyle = INK; ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(state.sound ? '🔊' : '🔇', regions.sound.x + 23, regions.sound.y + 21);
  // End Day button.
  ctx.fillStyle = '#ffb703';
  rr(ctx, regions.endDay.x, regions.endDay.y, regions.endDay.w, regions.endDay.h, 8); ctx.fill();
  ctx.fillStyle = '#3a2c17'; ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(state.over ? 'Season over' : 'End Day ⏰ [N]', regions.endDay.x + 72, regions.endDay.y + 21);

  // --- Left panel: seed pouch ---
  panel(ctx, 8, 70, 228, 330, '🌱 Seed Pouch');
  ctx.fillStyle = '#7a6a4f'; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Click a seed, then a bed.', 20, 104);
  for (const row of regions.seedRows) {
    const crop = CROPS[row.id];
    const selected = state.selectedSeed === row.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
    rr(ctx, row.x, row.y, row.w, row.h, 9); ctx.fill();
    ctx.strokeStyle = selected ? '#e0a800' : '#e3d3ae'; ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
    drawPlant(ctx, crop, 2, row.x + 26, row.y + 52, t);
    ctx.fillStyle = INK; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(crop.name, row.x + 48, row.y + 22);
    ctx.fillStyle = '#7a6a4f'; ctx.font = '12px system-ui, sans-serif';
    const shortSeasons = crop.seasons.map((s) => s.slice(0, 3)).join('/');
    ctx.fillText(`${crop.days}d • ${crop.value}¢ • ${shortSeasons}`, row.x + 48, row.y + 40);
    ctx.fillStyle = INK; ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`× ${state.seeds[row.id]}`, row.x + 48, row.y + 57);
    ctx.fillStyle = '#2f7a3d';
    rr(ctx, row.buy.x, row.buy.y, row.buy.w, row.buy.h, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`+1`, row.buy.x + 16, row.buy.y + 19);
    ctx.fillText(`${crop.price}¢`, row.buy.x + 16, row.buy.y + 36);
  }

  // --- Left panel: harvest basket ---
  panel(ctx, 8, 412, 228, 196, '🧺 Harvest Basket');
  let hy = 458;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    ctx.fillStyle = INK; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(crop.name, 20, hy);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(150, hy - 5, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(`× ${state.harvest[id]}`, 224, hy);
    hy += 26;
  }
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(20, hy + 2); ctx.lineTo(224, hy + 2); ctx.stroke();
  ctx.fillStyle = INK; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Total harvested', 20, hy + 24);
  ctx.textAlign = 'right';
  ctx.fillText(`${state.harvested}`, 224, hy + 24);

  // --- Left panel: tools ---
  panel(ctx, 8, 620, 228, 126, '🧰 Tools  [1/2/3]');
  for (const tool of regions.tools) {
    const active = state.tool === tool.tool;
    ctx.fillStyle = active ? '#ffe9a8' : '#ffffff';
    rr(ctx, tool.x, tool.y, tool.w, tool.h, 9); ctx.fill();
    ctx.strokeStyle = active ? '#e0a800' : '#e3d3ae'; ctx.lineWidth = active ? 3 : 1.5; ctx.stroke();
    drawToolIcon(ctx, tool.tool, tool.x + 33, tool.y + 30, 0.62);
    ctx.fillStyle = INK; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(tool.tool === 'can' ? 'Water [1]' : tool.tool === 'basket' ? 'Harvest [2]' : 'Clear [3]', tool.x + 33, tool.y + 56);
  }

  // --- Garden ---
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  rr(ctx, GARDEN.x - 12, GARDEN.y - 12, GARDEN.cols * (GARDEN.bedW + GARDEN.gapX) - GARDEN.gapX + 24, GARDEN.rows * (GARDEN.bedH + GARDEN.gapY) - GARDEN.gapY + 24, 18);
  ctx.fill();
  for (let i = 0; i < regions.beds.length; i++) drawBed(ctx, state, i, regions.beds[i], t);

  // --- Right panel: season calendar ---
  panel(ctx, 1040, 70, 232, 330, '📅 Season Calendar');
  ctx.fillStyle = season.color;
  rr(ctx, 1052, 102, 208, 52, 10); ctx.fill();
  ctx.fillStyle = INK; ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${season.name}`, 1156, 126);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`Day ${dayInSeason(state.day)} of ${SEASON_DAYS}`, 1156, 146);
  const seasonStart = (Math.floor((state.day - 1) / SEASON_DAYS)) * SEASON_DAYS + 1;
  for (let d = 0; d < SEASON_DAYS; d++) {
    const dayNum = seasonStart + d;
    const x = 1052 + d * 30;
    const y = 168;
    const today = dayNum === state.day;
    ctx.fillStyle = today ? '#ffe9a8' : '#ffffff';
    rr(ctx, x, y, 26, 52, 7); ctx.fill();
    ctx.strokeStyle = today ? '#e0a800' : '#e3d3ae'; ctx.lineWidth = today ? 2.5 : 1.5; ctx.stroke();
    ctx.fillStyle = INK; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${dayNum}`, x + 13, y + 16);
    weatherIcon(ctx, x + 13, y + 34, weatherForDay(dayNum), 0.62);
  }
  ctx.fillStyle = INK; ctx.font = '14px system-ui, sans-serif'; ctx.textAlign = 'left';
  const todayWeather = weatherForDay(state.day);
  ctx.fillText('Today:', 1052, 248);
  weatherIcon(ctx, 1108, 244, todayWeather, 0.9);
  ctx.fillText(todayWeather === 'rainy' ? 'Rain' : todayWeather === 'sunny' ? 'Sunny' : 'Cloudy', 1128, 248);
  ctx.fillStyle = '#7a6a4f'; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(todayWeather === 'rainy' ? 'Rain waters every bed free.' : todayWeather === 'sunny' ? 'Sunny — water your beds.' : 'Cloudy — a calm growing day.', 1052, 270);
  ctx.fillStyle = '#7a6a4f'; ctx.font = '13px system-ui, sans-serif';
  const loved = CROP_ORDER.filter((id) => likesSeason(id, season.name)).map((id) => CROPS[id].name);
  ctx.fillText(`Loves: ${loved.join(', ')}.`, 1052, 294);
  ctx.fillText('Out-of-season crops grow', 1052, 314);
  ctx.fillText('half as fast.', 1052, 332);
  ctx.fillStyle = INK; ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('Season progress', 1052, 360);
  ctx.fillStyle = '#e8dcc0';
  rr(ctx, 1052, 368, 208, 12, 6); ctx.fill();
  ctx.fillStyle = season.color;
  rr(ctx, 1052, 368, 208 * (dayInSeason(state.day) / SEASON_DAYS), 12, 6); ctx.fill();

  // --- Right panel: how to play ---
  panel(ctx, 1040, 412, 232, 334, '❓ How to play');
  const tips = [
    '1. Click a seed in the pouch.',
    '2. Click a bed to plant it.',
    '3. Water it with the can [1].',
    '4. End the day [N] to grow.',
    '5. Harvest ripe crops [2].',
    '6. Sell them for coins —',
    '   reach 150¢ in 28 days!',
    '',
    'Rain waters everything free.',
    'In-season crops grow twice',
    'as fast. Watch the calendar!',
  ];
  ctx.fillStyle = INK; ctx.font = '14px system-ui, sans-serif'; ctx.textAlign = 'left';
  let ty = 452;
  for (const line of tips) { ctx.fillText(line, 1052, ty); ty += 22; }

  // --- Bottom bar: message ---
  ctx.fillStyle = 'rgba(46,74,47,0.92)';
  ctx.fillRect(0, 752, VIEW_W, 48);
  ctx.fillStyle = '#fff8e7'; ctx.font = '16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(state.message, 16, 782);

  // --- Particles ---
  for (const p of state.fx) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    if (p.kind === 'drop') {
      ctx.fillStyle = '#7ec8f0';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'coin') {
      coin(ctx, p.x, p.y, 8);
    } else {
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('✦', p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  // --- Tool in hand, following the mouse ---
  if (state.mouse.inside && !state.over) {
    const { x, y } = state.mouse;
    if (state.tool === 'can') drawWateringCan(ctx, x, y, t);
    else if (state.tool === 'basket') drawBasket(ctx, x, y);
    else drawShovel(ctx, x, y);
    ctx.fillStyle = 'rgba(46,74,47,0.9)';
    rr(ctx, x + 14, y + 22, 92, 20, 8); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(state.tool === 'can' ? 'Watering can' : state.tool === 'basket' ? 'Harvest basket' : 'Shovel', x + 20, y + 36);
  }

  // --- Season-over overlay ---
  if (state.over) {
    ctx.fillStyle = 'rgba(30,40,25,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = PANEL;
    rr(ctx, 390, 240, 500, 300, 18); ctx.fill();
    ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = GREEN; ctx.font = 'bold 34px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state.won ? '🎉 Harvest Hero!' : '🌱 Season Over', 640, 310);
    ctx.fillStyle = INK; ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(`You earned ${state.earned}¢ and harvested ${state.harvested} crops`, 640, 360);
    ctx.fillText(`in ${TOTAL_DAYS} days across 4 seasons.`, 640, 390);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(state.won ? `Goal reached — ${GOAL_COINS}¢ and beyond!` : `Goal was ${GOAL_COINS}¢ — plant earlier, water daily!`, 640, 430);
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('Refresh to play again.', 640, 490);
  }
}

export function updateFx(state, dt) {
  for (const p of state.fx) {
    p.x += p.vx * dt / 16;
    p.y += p.vy * dt / 16;
    p.vy += 0.12 * dt / 16;
    p.life -= dt / 16;
  }
  state.fx = state.fx.filter((p) => p.life > 0);
}

export function burst(state, x, y, kind, n) {
  for (let i = 0; i < n; i++) {
    state.fx.push({
      x: x + (Math.random() - 0.5) * 40,
      y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 2.4,
      vy: -Math.random() * 2 - 0.5,
      life: 40, max: 40, kind,
    });
  }
}
