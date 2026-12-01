// The crop catalog: every crop pays off on its own schedule and loves
// one season, so what you plant now is a real choice against the calendar.
export const CROPS = [
  {
    id: 'radish', name: 'Ember Radish', growDays: 2, seedCost: 2, sellPrice: 6,
    season: 'spring', fruit: '#e8483f', leaf: '#3f9e4d', seedColor: '#f5d76e',
    blurb: 'Fast spring crop. Ready in 2 watered days.',
  },
  {
    id: 'pea', name: 'Frost Pea', growDays: 3, seedCost: 3, sellPrice: 11,
    season: 'winter', fruit: '#7ed957', leaf: '#2e7d46', seedColor: '#b8e986',
    blurb: 'The only crop that thrives in winter cold.',
  },
  {
    id: 'tomato', name: 'Lantern Tomato', growDays: 4, seedCost: 4, sellPrice: 14,
    season: 'summer', fruit: '#ff5a3c', leaf: '#357a38', seedColor: '#ffd166',
    blurb: 'Steady summer earner on a 4-day schedule.',
  },
  {
    id: 'sunflower', name: 'Dawn Sunflower', growDays: 5, seedCost: 5, sellPrice: 20,
    season: 'summer', fruit: '#ffcf3f', leaf: '#4a8f3c', seedColor: '#8d6e63',
    blurb: 'Slow, tall and valuable. Loves long summer days.',
  },
  {
    id: 'pumpkin', name: 'Hearth Pumpkin', growDays: 7, seedCost: 6, sellPrice: 30,
    season: 'autumn', fruit: '#f08c28', leaf: '#5b8c3e', seedColor: '#ffe9b0',
    blurb: 'A full week in the bed, but the richest harvest.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || CROPS[0];
}

// Growth is counted in watered days. Stage 0 is the sown seed; the last
// stage (progress == growDays) is ripe and ready to harvest.
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  if (plot.progress >= crop.growDays) return 3;
  if (plot.progress <= 0) return 0;
  if (plot.progress < crop.growDays / 2) return 1;
  return 2;
}

export function seasonBonus(crop, seasonId) {
  return crop.season === seasonId ? 1.5 : 1;
}

export function sellValue(crop, seasonId) {
  return Math.round(crop.sellPrice * seasonBonus(crop, seasonId));
}
