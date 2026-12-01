// All canvas drawing for Furrowlight Garden: the season-tinted garden,
// beds with crops at every growth stage, the gardener with a watering
// can in hand, the seed and harvest inventory, and the season calendar.
import {
  BED_COLS, BED_GAP_X, BED_GAP_Y, BED_H, BED_ROWS, BED_W, BED_X, BED_Y,
  CAN_CAPACITY, DAYS_PER_SEASON, DAY_ENERGY, SEASONS, TOOL_LABELS, TOOLS,
  VIEW_H, VIEW_W,
} from './config.js';
import { CROPS, cropById, sellValue, stageOf } from './crops.js';
import { dayInSeason, seasonOfDay, yearGrade } from './world.js';

export function bedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return {
    x: BED_X + col * (BED_W + BED_GAP_X),
    y: BED_Y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

export function plotAt(x, y) {
  for (let i = 0; i < BED_COLS * BED_ROWS; i++) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function wellRect() {
  return { x: 878, y: 436, w: 56, h: 104 };
}

// Clickable regions, rebuilt each frame from state so main.js can route
// mouse clicks without duplicating layout numbers.
export function uiButtons(world) {
  const buttons = [];
  TOOLS.forEach((tool, i) => {
    buttons.push({ id: `tool:${tool}`, x: 48 + i * 168, y: 648, w: 156, h: 52 });
  });
  buttons.push({ id: 'endday', x: 956, y: 636, w: 300, h: 56 });
  buttons.push({ id: 'well', ...wellRect() });
  buttons.push({ id: 'deliver', x: 956, y: 300, w: 300, h: 44 });
  CROPS.forEach((crop, i) => {
    buttons.push({ id: `seed:${crop.id}`, x: 48 + i * 168, y: 572, w: 156, h: 66 });
    buttons.push({ id: `sell:${crop.id}`, x: 956, y: 372 + i * 46, w: 300, h: 40 });
  });
  if (world.mode === 'title') buttons.push({ id: 'start', x: 440, y: 470, w: 400, h: 64 });
  if (world.mode === 'dayend') buttons.push({ id: 'nextday', x: 440, y: 470, w: 400, h: 64 });
  if (world.mode === 'yearend') buttons.push({ id: 'restart', x: 440, y: 520, w: 400, h: 64 });
  return buttons;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(size / 2, 0, size / 2, size / 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, x, y, crop, stage, sway) {
  const lean = Math.sin(sway) * 2;
  if (stage === 0) {
    ctx.fillStyle = crop.seedColor;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x + i * 12, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const stemH = stage === 1 ? 16 : stage === 2 ? 30 : crop.id === 'sunflower' ? 62 : 42;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = stage === 1 ? 2.4 : 3.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean, y - stemH / 2, x + lean * 1.4, y - stemH);
  ctx.stroke();
  const topX = x + lean * 1.4;
  const topY = y - stemH;
  if (stage === 1) {
    drawLeaf(ctx, x, y - 8, 13, -0.7, crop.leaf);
    drawLeaf(ctx, x, y - 8, 13, Math.PI + 0.7, crop.leaf);
    return;
  }
  drawLeaf(ctx, x, y - stemH * 0.45, 22, -0.6, crop.leaf);
  drawLeaf(ctx, x, y - stemH * 0.45, 22, Math.PI + 0.6, crop.leaf);
  drawLeaf(ctx, x, y - stemH * 0.7, 17, -0.9, crop.leaf);
  if (stage === 2) {
    ctx.fillStyle = crop.fruit;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(topX, topY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  // Ripe: each crop shows its harvest shape.
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'sunflower') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(topX + Math.cos(a) * 11, topY + Math.sin(a) * 11, 7, 3.6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath();
    ctx.arc(topX, topY, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(x + 8, y - 7, 15, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,10,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x + 8, y - 7, 8, 10.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (crop.id === 'radish') {
    ctx.beginPath();
    ctx.arc(x, y - 3, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - 3, y + 3);
    ctx.lineTo(x + 3, y + 3);
    ctx.lineTo(x, y + 11);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'pea') {
    ctx.save();
    ctx.translate(topX + 6, topY + 8);
    ctx.rotate(0.5);
    roundRect(ctx, -4, -11, 8, 22, 4);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(topX - 7, topY + 4, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(topX, topY + 2, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(topX - 11, topY + 9, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBed(ctx, world, index, time) {
  const r = bedRect(index);
  const plot = world.plots[index];
  const dry = '#8a5a33';
  const wet = '#5d3d22';
  ctx.fillStyle = plot.moisture >= 0.3 ? wet : dry;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = index === world.selectedPlot ? '#ffe9a8' : '#6e4525';
  ctx.lineWidth = index === world.selectedPlot ? 3.4 : 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.stroke();
  // Furrows
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  if (plot.crop) {
    const crop = cropById(plot.crop);
    const stage = stageOf(plot);
    const spots = [
      { x: r.x + 38, y: r.y + 74 },
      { x: r.x + 76, y: r.y + 82 },
      { x: r.x + 114, y: r.y + 74 },
    ];
    spots.forEach((s, i) => drawPlant(ctx, s.x, s.y, crop, stage, time * 1.6 + index + i * 1.3));
    text(ctx, crop.name, r.x + r.w / 2, r.y + 14, 12.5, '#fff3d6', 'center', true);
    if (stage === 3) text(ctx, 'RIPE — harvest!', r.x + r.w / 2, r.y + r.h - 11, 12, '#b6ff9e', 'center', true);
  } else {
    text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h / 2, 13, 'rgba(255,243,214,0.6)', 'center');
  }
  // Moisture meter
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, r.x + 8, r.y + r.h - 24, 64, 7, 3);
  ctx.fill();
  ctx.fillStyle = plot.moisture >= 0.3 ? '#6ec3f7' : '#e0a458';
  roundRect(ctx, r.x + 8, r.y + r.h - 24, 64 * plot.moisture, 7, 3);
  ctx.fill();
  text(ctx, 'water', r.x + 76, r.y + r.h - 20, 10.5, '#cfe8ff');
}

function drawWateringCan(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#4f83b8';
  roundRect(ctx, -13, -8, 26, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#3a6491';
  ctx.beginPath();
  ctx.moveTo(11, -4);
  ctx.lineTo(30, 4);
  ctx.lineTo(28, 9);
  ctx.lineTo(11, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a6491';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(-6, -10, 9, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawGardener(ctx, world, time) {
  const g = world.gardener;
  const bob = Math.sin(g.stepT * 10) * 1.6;
  const x = g.x;
  const y = g.y + bob;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 26, 17, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // legs + body
  ctx.fillStyle = '#5b4a8a';
  ctx.fillRect(x - 9, y + 8, 7, 17);
  ctx.fillRect(x + 3, y + 8, 7, 17);
  ctx.fillStyle = '#d96f4e';
  roundRect(ctx, x - 12, y - 16, 24, 27, 7);
  ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#f2c894';
  ctx.beginPath();
  ctx.arc(x, y - 24, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(x, y - 30, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 8, y - 39, 16, 9);
  // arm toward facing side, holding the current tool in hand
  const hx = x + g.facing * 20;
  const hy = y - 4;
  ctx.strokeStyle = '#d96f4e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + g.facing * 9, y - 10);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  if (world.tool === 'water') {
    const tilt = g.pourT > 0 ? 0.55 : 0.08;
    drawWateringCan(ctx, hx + g.facing * 8, hy + 4, g.facing * tilt);
    if (g.pourT > 0) {
      ctx.fillStyle = 'rgba(140,205,250,0.9)';
      for (let i = 0; i < 7; i++) {
        const dx = hx + g.facing * (34 + i * 3) + Math.sin(time * 22 + i) * 2;
        ctx.beginPath();
        ctx.arc(dx, hy + 12 + (i % 3) * 7, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (world.tool === 'plant') {
    ctx.fillStyle = '#c9a227';
    roundRect(ctx, hx - 7, hy - 4, 15, 17, 4);
    ctx.fill();
    text(ctx, 'S', hx, hy + 5, 11, '#fff8dc', 'center', true);
  } else if (world.tool === 'harvest') {
    ctx.fillStyle = '#a9744f';
    ctx.beginPath();
    ctx.moveTo(hx - 13, hy);
    ctx.lineTo(hx + 13, hy);
    ctx.lineTo(hx + 9, hy + 14);
    ctx.lineTo(hx - 9, hy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.arc(hx - 4, hy - 2, 5, 0, Math.PI * 2);
    ctx.arc(hx + 5, hy - 2, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 8);
    ctx.lineTo(hx + g.facing * 6, hy + 12);
    ctx.stroke();
    ctx.fillStyle = '#9aa5ad';
    ctx.beginPath();
    ctx.moveTo(hx + g.facing * 2, hy + 10);
    ctx.lineTo(hx + g.facing * 11, hy + 12);
    ctx.lineTo(hx + g.facing * 6, hy + 22);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCalendar(ctx, world) {
  const season = seasonOfDay(world.day);
  text(ctx, `Season calendar — ${season.name}, day ${dayInSeason(world.day)} of ${DAYS_PER_SEASON}  ·  Year day ${world.day} of 28`, 48, 80, 15, '#fff8dc', 'left', true);
  const cellW = 29;
  const startX = 48;
  SEASONS.forEach((s, si) => {
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dayNum = si * DAYS_PER_SEASON + d + 1;
      const x = startX + (dayNum - 1) * (cellW + 3);
      const isToday = dayNum === world.day;
      ctx.fillStyle = isToday ? '#ffe066' : s.accent;
      ctx.globalAlpha = dayNum < world.day ? 0.45 : 1;
      roundRect(ctx, x, 94, cellW, 26, 5);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (isToday) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2.4;
        roundRect(ctx, x, 94, cellW, 26, 5);
        ctx.stroke();
      }
      text(ctx, String(d + 1), x + cellW / 2, 107, 12, '#26331f', 'center', true);
    }
    text(ctx, s.name, startX + si * DAYS_PER_SEASON * (cellW + 3) + 100, 132, 12.5, '#e8f3d8', 'center', true);
  });
  const wx = startX + 28 * (cellW + 3) + 14;
  text(ctx, `Today: ${world.weather === 'rain' ? 'RAIN (beds soak)' : 'sunny'}`, wx, 100, 14, '#cfe8ff', 'left', true);
  text(ctx, `Tomorrow: ${world.tomorrow === 'rain' ? 'rain expected' : 'sun expected'}`, wx, 120, 13, '#e8f3d8');
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(24,38,18,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  text(ctx, 'FURROWLIGHT GARDEN', 48, 32, 24, '#ffe9a8', 'left', true);
  text(ctx, `Coins: ${world.coins}c`, 520, 32, 19, '#ffd94d', 'left', true);
  text(ctx, `Energy: ${world.energy}/${DAY_ENERGY}`, 700, 32, 17, '#b6ff9e');
  text(ctx, `Watering can: ${world.canWater}/${CAN_CAPACITY}`, 900, 32, 17, '#9ed8ff');
  text(ctx, `Best year: ${world.best}c`, 1130, 32, 15, '#e8f3d8');
}

function drawInventory(ctx, world) {
  ctx.fillStyle = 'rgba(24,38,18,0.92)';
  ctx.fillRect(0, 560, 884, 160);
  text(ctx, 'SEED & HARVEST INVENTORY — click a seed card to select it, click again to buy 2 more', 48, 566, 13.5, '#ffe9a8', 'left', true);
  const seasonId = seasonOfDay(world.day).id;
  CROPS.forEach((crop, i) => {
    const x = 48 + i * 168;
    const selected = world.seedChoice === crop.id;
    ctx.fillStyle = selected ? '#4a6b35' : '#33492a';
    roundRect(ctx, x, 572, 156, 66, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffe066' : '#5d7a4a';
    ctx.lineWidth = selected ? 3 : 1.6;
    roundRect(ctx, x, 572, 156, 66, 9);
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + 18, 592, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, x + 34, 588, 12.5, '#fff8dc', 'left', true);
    text(ctx, `seeds ×${world.seeds[crop.id]}  ·  ${crop.growDays}d`, x + 12, 606, 12, '#e8f3d8');
    text(ctx, `harvest ×${world.harvest[crop.id]}  ·  sells ${sellValue(crop, seasonId)}c`, x + 12, 622, 12, '#ffd94d');
    if (crop.season === seasonId) text(ctx, 'IN SEASON ×1.5', x + 12, 634, 10, '#b6ff9e', 'left', true);
  });
  TOOLS.forEach((tool, i) => {
    const x = 48 + i * 168;
    const active = world.tool === tool;
    ctx.fillStyle = active ? '#7a5c2e' : '#3d4a33';
    roundRect(ctx, x, 648, 156, 52, 9);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffe066' : '#5d7a4a';
    ctx.lineWidth = active ? 3 : 1.6;
    roundRect(ctx, x, 648, 156, 52, 9);
    ctx.stroke();
    text(ctx, `${i + 1}. ${TOOL_LABELS[tool]}`, x + 78, 674, 13.5, '#fff8dc', 'center', true);
  });
}

function drawSidePanel(ctx, world) {
  ctx.fillStyle = 'rgba(24,38,18,0.92)';
  ctx.fillRect(940, 140, 340, 580);
  text(ctx, 'ORDER BOARD', 956, 162, 17, '#ffe9a8', 'left', true);
  const order = world.order;
  if (order) {
    const crop = cropById(order.crop);
    text(ctx, `Deliver ${order.count} × ${crop.name}`, 956, 190, 15.5, '#fff8dc', 'left', true);
    text(ctx, `Bonus ${order.reward}c · due by day ${order.dueDay}`, 956, 214, 14, '#ffd94d');
    text(ctx, `In basket: ${world.harvest[order.crop]} / ${order.count}`, 956, 236, 14, '#e8f3d8');
    text(ctx, `Orders completed: ${world.ordersDone}`, 956, 258, 13, '#b6ff9e');
  }
  ctx.fillStyle = '#7a5c2e';
  roundRect(ctx, 956, 300, 300, 44, 9);
  ctx.fill();
  text(ctx, 'DELIVER ORDER', 1106, 322, 16, '#fff8dc', 'center', true);
  text(ctx, 'MARKET — click to sell the whole basket lot', 956, 362, 12.5, '#ffe9a8', 'left', true);
  const seasonId = seasonOfDay(world.day).id;
  CROPS.forEach((crop, i) => {
    const y = 372 + i * 46;
    ctx.fillStyle = '#33492a';
    roundRect(ctx, 956, y, 300, 40, 8);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(974, y + 20, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.name}: ×${world.harvest[crop.id]} @ ${sellValue(crop, seasonId)}c`, 990, y + 20, 13, '#fff8dc');
  });
  ctx.fillStyle = '#b3542e';
  roundRect(ctx, 956, 636, 300, 56, 10);
  ctx.fill();
  text(ctx, 'END DAY  (N)', 1106, 664, 19, '#ffffff', 'center', true);
  text(ctx, 'WASD move · E / click bed uses tool · Q cycles seed', 956, 612, 11.5, '#cfe8ff');
}

function drawWell(ctx) {
  const w = wellRect();
  ctx.fillStyle = '#8d9aa5';
  roundRect(ctx, w.x, w.y + 34, w.w, w.h - 34, 8);
  ctx.fill();
  ctx.fillStyle = '#6ec3f7';
  ctx.beginPath();
  ctx.ellipse(w.x + w.w / 2, w.y + 40, 20, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6e4525';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w.x + 8, w.y + 36);
  ctx.lineTo(w.x + 8, w.y + 4);
  ctx.moveTo(w.x + w.w - 8, w.y + 36);
  ctx.lineTo(w.x + w.w - 8, w.y + 4);
  ctx.stroke();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(w.x - 4, w.y + 8);
  ctx.lineTo(w.x + w.w / 2, w.y - 12);
  ctx.lineTo(w.x + w.w + 4, w.y + 8);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'WELL', w.x + w.w / 2, w.y + w.h + 10, 11, '#cfe8ff', 'center', true);
  text(ctx, 'refill can', w.x + w.w / 2, w.y + w.h + 23, 10, '#cfe8ff', 'center');
}

function drawOverlayPanel(ctx, title, lines, buttonLabel) {
  ctx.fillStyle = 'rgba(16,26,12,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#2c4423';
  roundRect(ctx, 340, 150, 600, 420, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 150, 600, 420, 18);
  ctx.stroke();
  text(ctx, title, VIEW_W / 2, 205, 34, '#ffe9a8', 'center', true);
  lines.forEach((line, i) => text(ctx, line, VIEW_W / 2, 258 + i * 30, 17, '#fff8dc', 'center'));
  ctx.fillStyle = '#b3542e';
  roundRect(ctx, 440, 470, 400, 64, 12);
  ctx.fill();
  text(ctx, buttonLabel, VIEW_W / 2, 502, 20, '#ffffff', 'center', true);
}

export function draw(ctx, world, time = 0) {
  const season = seasonOfDay(world.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, 150);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 140, VIEW_W, VIEW_H - 140);
  // Distant hedge line
  ctx.fillStyle = 'rgba(30,60,25,0.5)';
  for (let x = 0; x < VIEW_W; x += 46) {
    ctx.beginPath();
    ctx.arc(x + 23, 150, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < BED_COLS * BED_ROWS; i++) drawBed(ctx, world, i, time);
  drawWell(ctx);
  drawGardener(ctx, world, time);
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawTopBar(ctx, world);
  drawCalendar(ctx, world);
  drawInventory(ctx, world);
  drawSidePanel(ctx, world);
  if (world.toastT > 0 && world.toast) {
    ctx.fillStyle = 'rgba(20,32,14,0.92)';
    roundRect(ctx, 240, 116, 560, 36, 9);
    ctx.fill();
    text(ctx, world.toast, 520, 134, 14.5, '#fff3d6', 'center', true);
  }
  if (world.mode === 'title') {
    drawOverlayPanel(ctx, 'FURROWLIGHT GARDEN', [
      'A cozy year of planting, watering and harvesting.',
      'Beds keep their water between days — plan for the season,',
      'fill orders for bonuses, and finish the year rich.',
      'WASD / arrows move · click a bed to use your tool',
      '1–4 pick a tool · Q cycles seeds · N ends the day',
    ], 'START THE YEAR  (Enter)');
  } else if (world.mode === 'dayend' && world.daySummary) {
    const s = world.daySummary;
    drawOverlayPanel(ctx, `Day ${s.day} complete — ${s.season}`, [
      `Weather: ${s.weather === 'rain' ? 'rain soaked every bed' : 'sunny and dry'}`,
      `Crops that grew: ${s.grew} · newly ripe: ${s.ripened}`,
      `Coins in purse: ${s.coins}c`,
      'Watered crops grow overnight. Dry beds wait.',
    ], 'START NEXT DAY  (Enter)');
  } else if (world.mode === 'yearend') {
    drawOverlayPanel(ctx, 'THE YEAR IS COMPLETE', [
      `Final purse: ${world.coins}c`,
      `Total harvested: ${world.totalHarvested} · Orders filled: ${world.ordersDone}`,
      `Lifetime earnings: ${world.totalEarned}c`,
      `Grade: ${yearGrade(world.coins)}`,
      `Best year so far: ${world.best}c`,
    ], 'PLANT A NEW YEAR  (Enter)');
  }
}
