import { rankVendors } from './ranking.mjs';

// A microscopic gap from floating-point arithmetic is not a decision reversal.
const TIE_TOLERANCE = 1e-9;

/** Find the nearest whole-number slider setting in each direction with a new outright leader. */
export function findSwitches(data, weights) {
  if (data.criteria.some(key => !Number.isInteger(weights[key]) || weights[key] < 0 || weights[key] > 100)) {
    throw new RangeError('Sensitivity requires whole-number weights from 0 to 100.');
  }
  const original = rankVendors(data, weights);
  if (original.length < 2) return [];
  const leaders = new Set(original.filter(row => original[0].total - row.total <= TIE_TOLERANCE).map(row => row.name));
  const options = [];
  for (const key of data.criteria) {
    const from = weights[key];
    const otherWeight = data.criteria.reduce((sum, other) => sum + (other === key ? 0 : weights[other]), 0);
    for (const step of [-1, 1]) {
      for (let to = from + step; to >= 0 && to <= 100; to += step) {
        if (otherWeight + to === 0) continue;
        const rows = rankVendors(data, { ...weights, [key]: to });
        if (!leaders.has(rows[0].name) && rows[0].total - rows[1].total > TIE_TOLERANCE) {
          options.push({ key, from, to, vendor: rows[0].name, margin: rows[0].total - rows[1].total });
          break;
        }
      }
    }
  }
  return options.sort((first, second) => Math.abs(first.to - first.from) - Math.abs(second.to - second.from));
}
