// Shared constants for Furrowlight Garden: canvas, beds, calendar, energy.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const BED_COLS = 5;
export const BED_ROWS = 3;
export const BED_X = 48;
export const BED_Y = 150;
export const BED_W = 150;
export const BED_H = 118;
export const BED_GAP_X = 18;
export const BED_GAP_Y = 22;

export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: '#a8d8f0', grass: '#5da24a', accent: '#ffb7d5' },
  { id: 'summer', name: 'Summer', sky: '#8ecdf5', grass: '#4c9a3f', accent: '#ffd94d' },
  { id: 'autumn', name: 'Autumn', sky: '#f2c48d', grass: '#7a9a3f', accent: '#e07b39' },
  { id: 'winter', name: 'Winter', sky: '#cfdbe8', grass: '#9db8a4', accent: '#7fb2d9' },
];
export const DAYS_PER_SEASON = 7;
export const YEAR_DAYS = DAYS_PER_SEASON * SEASONS.length;

export const START_COINS = 40;
export const DAY_ENERGY = 24;
export const CAN_CAPACITY = 6;
export const MOISTURE_TO_GROW = 0.3;
export const MOISTURE_DECAY = 0.34;

export const TOOLS = ['plant', 'water', 'harvest', 'shovel'];
export const TOOL_LABELS = {
  plant: 'Plant seeds',
  water: 'Watering can',
  harvest: 'Harvest basket',
  shovel: 'Shovel (clear bed)',
};
