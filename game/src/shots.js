// Staged screenshot scenes (?shot=...) and the headless selftest
// (?selftest=1). Scenes are deterministic from a seed and show the
// garden exactly as the game renders it — beds at several growth
// stages, the watering can in hand, inventory and calendar on screen.
import { bedRect } from './render.js';
import { createWorld, endDay, sellHarvest, startYear, useToolOnPlot } from './world.js';
import { makeRng } from './rng.js';

function setPlot(world, index, crop, progress, moisture) {
  const plot = world.plots[index];
  plot.crop = crop;
  plot.progress = progress;
  plot.moisture = moisture;
}

function lushGarden(world) {
  // A mid-summer garden: every bed busy, crops at seed, sprout,
  // leafy and ripe stages side by side.
  setPlot(world, 0, 'tomato', 4, 0.85);
  setPlot(world, 1, 'sunflower', 5, 0.8);
  setPlot(world, 2, 'tomato', 2, 0.7);
  setPlot(world, 3, 'radish', 2, 0.9);
  setPlot(world, 4, 'sunflower', 2, 0.6);
  setPlot(world, 5, 'tomato', 1, 0.75);
  setPlot(world, 6, 'radish', 0, 0.65);
  setPlot(world, 7, 'sunflower', 3, 0.85);
  setPlot(world, 8, 'tomato', 4, 0.55);
  setPlot(world, 9, 'pumpkin', 3, 0.7);
  setPlot(world, 10, 'pea', 1, 0.8);
  setPlot(world, 11, 'radish', 1, 0.5);
  setPlot(world, 12, 'tomato', 3, 0.9);
  setPlot(world, 13, 'sunflower', 4, 0.65);
  setPlot(world, 14, 'pumpkin', 1, 0.75);
}

export function stageShot(name, seed) {
  const rng = makeRng(seed);
  let world = startYear(createWorld(rng));
  if (name === 'title') {
    world.mode = 'title';
    lushGarden(world);
    world.day = 10;
    world.tool = 'water';
    world.gardener.x = 470;
    world.gardener.y = 300;
    return world;
  }
  if (name === 'play') {
    world.day = 11;
    world.weather = 'sunny';
    world.tomorrow = 'rain';
    world.coins = 86;
    world.energy = 17;
    lushGarden(world);
    world.harvest.tomato = 4;
    world.harvest.radish = 3;
    world.harvest.sunflower = 2;
    world.seeds.tomato = 5;
    world.seeds.sunflower = 4;
    world.tool = 'water';
    world.canWater = 4;
    world.selectedPlot = 7;
    const r = bedRect(7);
    world.gardener.x = r.x + 30;
    world.gardener.y = r.y + r.h + 26;
    world.gardener.facing = 1;
    world.gardener.pourT = 0.7;
    world.order = { crop: 'tomato', count: 3, reward: 67, dueDay: 14 };
    world.ordersDone = 1;
    return world;
  }
  if (name === 'harvest') {
    world.day = 22;
    world.weather = 'sunny';
    world.tomorrow = 'sunny';
    world.coins = 154;
    world.energy = 12;
    setPlot(world, 0, 'pumpkin', 7, 0.8);
    setPlot(world, 1, 'pumpkin', 5, 0.7);
    setPlot(world, 2, 'tomato', 4, 0.6);
    setPlot(world, 3, 'pumpkin', 2, 0.85);
    setPlot(world, 4, 'sunflower', 5, 0.5);
    setPlot(world, 5, 'pumpkin', 7, 0.9);
    setPlot(world, 6, 'radish', 2, 0.75);
    setPlot(world, 7, 'pumpkin', 4, 0.65);
    setPlot(world, 8, 'pea', 2, 0.8);
    setPlot(world, 9, 'pumpkin', 6, 0.55);
    setPlot(world, 10, 'tomato', 1, 0.7);
    setPlot(world, 11, 'pumpkin', 7, 0.85);
    setPlot(world, 12, 'sunflower', 3, 0.6);
    setPlot(world, 13, 'pumpkin', 1, 0.9);
    setPlot(world, 14, 'pea', 0, 0.65);
    world.harvest.pumpkin = 6;
    world.harvest.tomato = 5;
    world.harvest.radish = 2;
    world.tool = 'harvest';
    world.selectedPlot = 5;
    const r = bedRect(5);
    world.gardener.x = r.x + 96;
    world.gardener.y = r.y + r.h + 24;
    world.gardener.facing = -1;
    world.order = { crop: 'pumpkin', count: 4, reward: 180, dueDay: 25 };
    world.ordersDone = 3;
    return world;
  }
  // yearend
  world.day = 28;
  world.coins = 238;
  world.totalHarvested = 64;
  world.totalEarned = 412;
  world.ordersDone = 5;
  world.best = 238;
  lushGarden(world);
  world.mode = 'yearend';
  return world;
}

export function runSelftest() {
  const lines = [];
  const check = (name, ok) => lines.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  const rng = makeRng(7);
  let world = createWorld(rng);
  check('title mode on boot', world.mode === 'title');
  world = startYear(world);
  check('year starts in play mode', world.mode === 'play' && world.day === 1);
  check('fifteen beds exist', world.plots.length === 15);
  const c = { x: 100, y: 200 };
  world.tool = 'plant';
  world.seedChoice = 'radish';
  const before = world.seeds.radish;
  check('planting sows a seed', useToolOnPlot(world, 0, c) === 'plant' && world.plots[0].crop === 'radish' && world.seeds.radish === before - 1);
  world.tool = 'water';
  check('watering soaks the bed', useToolOnPlot(world, 0, c) === 'water' && world.plots[0].moisture > 0.9);
  check('day ends into summary', endDay(world) === 'dayend' && world.day === 2);
  check('watered radish grew', world.plots[0].progress >= 1);
  world.mode = 'play';
  world.tool = 'water';
  useToolOnPlot(world, 0, c);
  endDay(world);
  world.mode = 'play';
  check('radish ripens on schedule', world.plots[0].progress >= 2);
  world.tool = 'harvest';
  const coinsBefore = world.coins;
  check('harvest fills the basket', useToolOnPlot(world, 0, c) === 'harvest' && world.harvest.radish >= 1);
  check('selling pays coins', sellHarvest(world, 'radish') === 'sell' && world.coins > coinsBefore);
  const a = createWorld(makeRng(42));
  const b = createWorld(makeRng(42));
  check('same seed same weather', a.tomorrow === b.tomorrow && a.order.crop === b.order.crop);
  const failed = lines.filter((l) => l.startsWith('FAIL')).length;
  lines.push(failed === 0 ? `SELFTEST PASS ${lines.length}/${lines.length}` : `SELFTEST FAIL ${failed}`);
  return lines.join('\n');
}
