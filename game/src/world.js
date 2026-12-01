// Garden state and rules: beds, moisture that carries between days,
// the season calendar, orders, the market and the day/year flow.
import {
  BED_COLS, BED_ROWS, CAN_CAPACITY, DAY_ENERGY, DAYS_PER_SEASON,
  MOISTURE_DECAY, MOISTURE_TO_GROW, SEASONS, START_COINS, YEAR_DAYS,
} from './config.js';
import { CROPS, cropById, sellValue } from './crops.js';
import { rngInt, rngPick } from './rng.js';

export function seasonOfDay(day) {
  const idx = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[idx];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

function emptyPlot() {
  return { crop: null, progress: 0, moisture: 0.45, richness: 1 };
}

export function createWorld(rng) {
  const plots = [];
  for (let i = 0; i < BED_COLS * BED_ROWS; i++) plots.push(emptyPlot());
  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) {
    seeds[crop.id] = crop.id === 'radish' ? 6 : 3;
    harvest[crop.id] = 0;
  }
  const world = {
    mode: 'title',
    rng,
    day: 1,
    coins: START_COINS,
    energy: DAY_ENERGY,
    plots,
    seeds,
    harvest,
    tool: 'plant',
    seedChoice: 'radish',
    canWater: CAN_CAPACITY,
    gardener: { x: 420, y: 560, facing: 1, pourT: 0, stepT: 0 },
    weather: 'sunny',
    tomorrow: 'sunny',
    order: null,
    ordersDone: 0,
    totalHarvested: 0,
    totalEarned: 0,
    toast: '',
    toastT: 0,
    particles: [],
    daySummary: null,
    selectedPlot: 7,
    best: 0,
  };
  world.order = makeOrder(world);
  world.tomorrow = rollWeather(world);
  return world;
}

function rollWeather(world) {
  const season = seasonOfDay(world.day).id;
  const rainChance = season === 'spring' ? 0.4 : season === 'winter' ? 0.2 : 0.25;
  return world.rng() < rainChance ? 'rain' : 'sunny';
}

function makeOrder(world) {
  const season = seasonOfDay(world.day).id;
  const inSeason = CROPS.filter((c) => c.season === season);
  const crop = rngPick(world.rng, inSeason.length ? inSeason : CROPS);
  const count = rngInt(world.rng, 2, 4);
  const reward = Math.round(sellValue(crop, season) * count * 1.6);
  return { crop: crop.id, count, reward, dueDay: Math.min(YEAR_DAYS, world.day + rngInt(world.rng, 3, 5)) };
}

export function startYear(world) {
  const fresh = createWorld(world.rng);
  fresh.best = world.best;
  fresh.mode = 'play';
  return fresh;
}

function spendEnergy(world, cost) {
  if (world.energy < cost) {
    world.toast = 'Too tired — press N to end the day and rest.';
    world.toastT = 2.4;
    return false;
  }
  world.energy -= cost;
  return true;
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y,
      vx: (world.rng() - 0.5) * 90,
      vy: -30 - world.rng() * 70,
      life: 0.5 + world.rng() * 0.5,
      color,
    });
  }
}

export function plotCenter(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return { col, row };
}

// Apply the current tool to a bed. Returns a short event name for sound.
export function useToolOnPlot(world, index, plotXY) {
  const plot = world.plots[index];
  world.selectedPlot = index;
  if (world.tool === 'plant') {
    if (plot.crop) return 'blocked';
    if (world.seeds[world.seedChoice] <= 0) {
      world.toast = `Out of ${cropById(world.seedChoice).name} seeds — buy more at the market (click a seed card).`;
      world.toastT = 2.6;
      return 'blocked';
    }
    if (!spendEnergy(world, 1)) return 'blocked';
    world.seeds[world.seedChoice] -= 1;
    plot.crop = world.seedChoice;
    plot.progress = 0;
    burst(world, plotXY.x, plotXY.y, cropById(plot.crop).seedColor, 6);
    return 'plant';
  }
  if (world.tool === 'water') {
    if (world.canWater <= 0) {
      world.toast = 'The watering can is empty — click the well to refill it.';
      world.toastT = 2.6;
      return 'blocked';
    }
    if (!spendEnergy(world, 1)) return 'blocked';
    world.canWater -= 1;
    plot.moisture = Math.min(1, plot.moisture + 0.55);
    world.gardener.pourT = 0.7;
    burst(world, plotXY.x, plotXY.y - 14, '#7ec8f7', 10);
    return 'water';
  }
  if (world.tool === 'harvest') {
    if (!plot.crop) return 'blocked';
    const crop = cropById(plot.crop);
    if (plot.progress < crop.growDays) {
      world.toast = `${crop.name} needs ${crop.growDays - plot.progress} more watered day(s).`;
      world.toastT = 2.2;
      return 'blocked';
    }
    if (!spendEnergy(world, 1)) return 'blocked';
    const yieldCount = plot.richness >= 0.75 ? 2 : 1;
    world.harvest[plot.crop] += yieldCount;
    world.totalHarvested += yieldCount;
    plot.richness = Math.max(0.4, plot.richness - 0.2);
    burst(world, plotXY.x, plotXY.y, crop.fruit, 12);
    plot.crop = null;
    plot.progress = 0;
    return 'harvest';
  }
  // shovel: clear a bed and turn the soil back to full richness
  if (!spendEnergy(world, 1)) return 'blocked';
  plot.crop = null;
  plot.progress = 0;
  plot.richness = 1;
  burst(world, plotXY.x, plotXY.y, '#a9744f', 8);
  return 'shovel';
}

export function refillCan(world) {
  world.canWater = CAN_CAPACITY;
  world.toast = 'Watering can refilled at the well.';
  world.toastT = 1.8;
  return 'refill';
}

export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (world.coins < crop.seedCost) {
    world.toast = 'Not enough coins for that seed packet.';
    world.toastT = 2;
    return 'blocked';
  }
  world.coins -= crop.seedCost;
  world.seeds[cropId] += 2;
  world.toast = `Bought 2 × ${crop.name} seeds for ${crop.seedCost}c.`;
  world.toastT = 1.8;
  return 'buy';
}

export function sellHarvest(world, cropId) {
  const count = world.harvest[cropId];
  if (count <= 0) return 'blocked';
  const season = seasonOfDay(world.day).id;
  const gain = sellValue(cropById(cropId), season) * count;
  world.coins += gain;
  world.totalEarned += gain;
  world.harvest[cropId] = 0;
  world.toast = `Sold ${count} × ${cropById(cropId).name} for ${gain}c.`;
  world.toastT = 2;
  return 'sell';
}

export function deliverOrder(world) {
  const order = world.order;
  if (!order) return 'blocked';
  if (world.harvest[order.crop] < order.count) {
    world.toast = `The order needs ${order.count} × ${cropById(order.crop).name} in your harvest basket.`;
    world.toastT = 2.4;
    return 'blocked';
  }
  world.harvest[order.crop] -= order.count;
  world.coins += order.reward;
  world.totalEarned += order.reward;
  world.ordersDone += 1;
  world.toast = `Order delivered! +${order.reward}c bonus.`;
  world.toastT = 2.4;
  world.order = makeOrder(world);
  return 'order';
}

// End the day: watered crops grow, soil dries a little, rain soaks every
// bed, the calendar turns, and the year closes after day 28.
export function endDay(world) {
  const season = seasonOfDay(world.day);
  let grew = 0;
  let ripened = 0;
  for (const plot of world.plots) {
    if (world.weather === 'rain') plot.moisture = Math.min(1, plot.moisture + 0.5);
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const wasRipe = plot.progress >= crop.growDays;
      if (plot.moisture >= MOISTURE_TO_GROW) {
        let step = 1;
        if (crop.season === season.id && world.rng() < 0.35) step += 1;
        if (season.id === 'winter' && crop.season !== 'winter') step = world.rng() < 0.4 ? 1 : 0;
        plot.progress = Math.min(crop.growDays, plot.progress + step);
        if (step > 0) grew += 1;
        if (!wasRipe && plot.progress >= crop.growDays) ripened += 1;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY);
  }
  world.daySummary = {
    day: world.day,
    season: season.name,
    weather: world.weather,
    grew,
    ripened,
    coins: world.coins,
  };
  if (world.order && world.day >= world.order.dueDay) {
    world.toast = 'An order expired undelivered — a new one is on the board.';
    world.toastT = 2.6;
    world.order = makeOrder(world);
  }
  if (world.day >= YEAR_DAYS) {
    world.mode = 'yearend';
    world.best = Math.max(world.best, world.coins);
    return 'yearend';
  }
  world.day += 1;
  world.energy = DAY_ENERGY;
  world.weather = world.tomorrow;
  world.tomorrow = rollWeather(world);
  world.mode = 'dayend';
  return 'dayend';
}

export function yearGrade(coins) {
  if (coins >= 260) return 'S — Master Gardener';
  if (coins >= 190) return 'A — Seasoned Grower';
  if (coins >= 130) return 'B — Steady Hand';
  if (coins >= 80) return 'C — Budding Planter';
  return 'D — Seedling Start';
}

export function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 220 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  if (world.toastT > 0) world.toastT -= dt;
  if (world.gardener.pourT > 0) world.gardener.pourT -= dt;
}
