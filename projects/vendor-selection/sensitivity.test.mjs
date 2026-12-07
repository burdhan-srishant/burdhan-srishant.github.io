import test from 'node:test';
import assert from 'node:assert/strict';
import data from './vendor-data.mjs';
import { findSwitches } from './sensitivity.mjs';
import { rankVendors } from './ranking.mjs';

const model = (...scores) => ({
  criteria: ['cost', 'security'],
  vendors: scores.map(([name, cost, security], tieOrder) => ({ name, tieOrder, scores: { cost, security } })),
});

test('balanced example finds nearest cost increase without counting rounding noise as a reversal', () => {
  const results = findSwitches(data, data.weights);
  const cost = results.find(change => change.key === 'cost' && change.to > change.from);
  assert.deepEqual({ from: cost.from, to: cost.to, vendor: cost.vendor },
    { from: 30, to: 34, vendor: 'Alder Systems' });
  const effort = results.find(change => change.key === 'effort' && change.to > change.from);
  assert.equal(effort.to, 20);
  assert.ok(results.every(change => change.margin > 1e-9));
});

test('continues past an exact tie to find a genuine crossover', () => {
  const d = model(['A', 0, 100], ['B', 100, 0]);
  const result = findSwitches(d, { cost: 49, security: 50 });
  assert.deepEqual(result.map(({ key, to, vendor }) => ({ key, to, vendor })), [
    { key: 'cost', to: 51, vendor: 'B' },
    { key: 'security', to: 48, vendor: 'B' },
  ]);
});

test('does not report a member of the original tied group as a new leader', () => {
  const d = model(['A', 0, 100], ['B', 100, 0], ['C', 25, 25]);
  assert.deepEqual(findSwitches(d, { cost: 50, security: 50 }), []);
});

test('does not report a switch for an unbeatable vendor or rank an empty policy', () => {
  const d = model(['A', 100, 100], ['B', 0, 0]);
  assert.deepEqual(findSwitches(d, { cost: 1, security: 0 }), []);
  assert.throws(() => findSwitches(d, { cost: 0, security: 0 }), RangeError);
});

test('reported changes are reachable and no smaller step in that direction qualifies', () => {
  const baseline = rankVendors(data, data.weights)[0].name;
  for (const { key, from, to, vendor } of findSwitches(data, data.weights)) {
    const step = Math.sign(to - from);
    const score = value => rankVendors(data, { ...data.weights, [key]: value });
    for (let value = from + step; value !== to; value += step) {
      const [first, second] = score(value);
      assert.ok(first.name === baseline || first.total - second.total <= 1e-9);
    }
    const [first, second] = score(to);
    assert.equal(first.name, vendor);
    assert.ok(first.total - second.total > 1e-9);
  }
});
