// Meadowmere Garden: every tunable number and definition lives here.
// Crops, seasons, the goal and the garden layout. Nothing in this file
// knows about the canvas or the mouse; it only describes the game.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const GOAL_COINS = 150;
export const SEASON_DAYS = 7;
export const TOTAL_DAYS = 28;
export const START_COINS = 30;

export const SEASONS = [
  { name: 'Spring', color: '#8fd694', sky: '#bfe8ff', leaf: '#69b578' },
  { name: 'Summer', color: '#ffd94d', sky: '#aee3ff', leaf: '#3f9e4d' },
  { name: 'Autumn', color: '#f2a541', sky: '#ffe3b3', leaf: '#c96f2e' },
  { name: 'Winter', color: '#bcd8f0', sky: '#dfeefc', leaf: '#7fa3c4' },
];

// A crop pays off on its own schedule: cheap fast berries against slow
// rich melons, and every crop has seasons it loves and seasons it sulks in.
export const CROPS = {
  sunberry: {
    id: 'sunberry', name: 'Sunberry', price: 3, value: 6, days: 2,
    seasons: ['Spring', 'Summer'],
    sprout: '#7ed957', leaf: '#3f9e4d', fruit: '#ff5d8f',
    blurb: 'Fast and cheerful. Ripe in 2 days.',
  },
  cloudcarrot: {
    id: 'cloudcarrot', name: 'Cloudcarrot', price: 5, value: 10, days: 3,
    seasons: ['Spring', 'Autumn'],
    sprout: '#8be06a', leaf: '#2f8f3a', fruit: '#ff8c42',
    blurb: 'Sweet roots. Ripe in 3 days.',
  },
  starpepper: {
    id: 'starpepper', name: 'Starpepper', price: 8, value: 16, days: 4,
    seasons: ['Summer'],
    sprout: '#9be15d', leaf: '#2e7d32', fruit: '#ffd23f',
    blurb: 'Hot little stars. Ripe in 4 days.',
  },
  moonmelon: {
    id: 'moonmelon', name: 'Moonmelon', price: 12, value: 26, days: 5,
    seasons: ['Summer', 'Autumn'],
    sprout: '#7fd8a4', leaf: '#1f7a4d', fruit: '#2ec4b6',
    blurb: 'Slow, heavy, worth it. Ripe in 5 days.',
  },
};

export const CROP_ORDER = ['sunberry', 'cloudcarrot', 'starpepper', 'moonmelon'];

// The garden: 4 columns by 3 rows of beds in the middle of the screen.
export const GARDEN = { x: 252, y: 84, cols: 4, rows: 3, bedW: 182, bedH: 196, gapX: 14, gapY: 16 };

// Weather is deterministic per day so the season calendar can show a
// forecast that always comes true: sunny, rainy or cloudy.
export function weatherForDay(day) {
  const roll = (day * 2654435761) % 100;
  if (roll < 58) return 'sunny';
  if (roll < 82) return 'rainy';
  return 'cloudy';
}

export function seasonForDay(day) {
  return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}
