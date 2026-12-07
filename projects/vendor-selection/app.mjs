import data from './vendor-data.mjs';
import { rankVendors } from './ranking.mjs';
import { findSwitches } from './sensitivity.mjs';

const labels = { cost: 'Annual cost', reliability: 'Reliability', security: 'Security', effort: 'Implementation effort' };
const form = document.querySelector('#weights');
const ranking = document.querySelector('#ranking');
const table = document.querySelector('#proposals');
const status = document.querySelector('#status');
const presets = {
  balanced: data.weights,
  budget: { cost: 65, reliability: 15, security: 10, effort: 10 },
  assurance: { cost: 10, reliability: 40, security: 40, effort: 10 },
  speed: { cost: 15, reliability: 10, security: 15, effort: 60 },
};
const presetButtons = document.querySelectorAll('[data-preset]');
const sensitivity = document.querySelector('#sensitivity-rows');
const sensitivityRegion = document.querySelector('#sensitivity-region');
const sensitivityNote = document.querySelector('#sensitivity-note');
const breakdown = document.querySelector('#contribution-rows');
const breakdownRegion = document.querySelector('#contribution-region');
const breakdownEmpty = document.querySelector('#contribution-empty');
const columns = Object.fromEntries([...document.querySelectorAll('[data-share]')]
  .map(column => [column.dataset.share, column]));
const fields = Object.fromEntries(data.criteria.map(key => [key, form.elements.namedItem(key)]));
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function element(tag, content, className = '') {
  const node = document.createElement(tag);
  node.textContent = content;
  if (className) node.className = className;
  return node;
}

function showBreakdown(rows, weights) {
  breakdownRegion.hidden = !rows.length;
  breakdownEmpty.hidden = Boolean(rows.length);
  breakdown.replaceChildren();
  if (!rows.length) return;
  const weightTotal = data.criteria.reduce((sum, key) => sum + weights[key], 0);
  for (const key of data.criteria) {
    const share = weights[key] / weightTotal * 100;
    columns[key].replaceChildren(document.createTextNode(labels[key]),
      element('small', share.toFixed(1) + '% weight', 'weight-share'));
  }
  for (const row of rows) {
    const tr = document.createElement('tr');
    const name = element('th', row.name);
    name.scope = 'row';
    tr.append(name, ...data.criteria.map(key => element('td', row.contributions[key].toFixed(1))),
      element('td', row.total.toFixed(1), 'breakdown-total'));
    breakdown.append(tr);
  }
}

function showSensitivity(weights) {
  const switches = weights ? findSwitches(data, weights) : [];
  sensitivity.replaceChildren();
  sensitivityRegion.hidden = !switches.length;
  sensitivityNote.hidden = Boolean(switches.length);
  sensitivityNote.textContent = weights
    ? 'No single slider change in the 0–100 range gives a new vendor an outright lead.'
    : 'Set at least one priority above zero to run the sensitivity check.';
  for (const result of switches) {
    const tr = document.createElement('tr');
    const label = element('th', labels[result.key]);
    label.scope = 'row';
    const verb = result.to > result.from ? 'Raise' : 'Lower';
    const margin = result.margin < .05 ? '<0.1 point' : result.margin.toFixed(1) + ' pts';
    tr.append(label, element('td', verb + ' ' + result.from + ' to ' + result.to),
      element('td', result.vendor), element('td', margin));
    sensitivity.append(tr);
  }
}

function render(announce = false) {
  const weights = Object.fromEntries(data.criteria.map(key => [key, fields[key].valueAsNumber]));
  for (const [key, value] of Object.entries(weights)) document.getElementById(key + '-value').value = value;
  for (const button of presetButtons) {
    const matches = data.criteria.every(key => presets[button.dataset.preset][key] === weights[key]);
    button.setAttribute('aria-pressed', String(matches));
  }
  let results;
  try {
    results = rankVendors(data, weights);
  } catch (error) {
    ranking.replaceChildren(element('li', error.message));
    showBreakdown([], weights);
    showSensitivity(null);
    if (announce) status.textContent = error.message;
    return;
  }
  ranking.replaceChildren(...results.map((row, index) => {
    const item = element('li', '', index === 0 ? 'leader' : '');
    const text = element('span', row.name, 'vendor-name');
    if (row.total === results[0].total) {
      const tied = results[1]?.total === row.total;
      text.append(element('small', tied ? 'Tied for highest' : 'Highest score'));
    }
    const meter = element('meter', '', 'score-meter');
    meter.min = 0;
    meter.max = 100;
    meter.value = row.total;
    meter.setAttribute('aria-label', row.name + ' weighted score');
    item.append(text, meter, element('strong', row.total.toFixed(1), 'score'));
    return item;
  }));
  showBreakdown(results, weights);
  showSensitivity(weights);
  const leader = results[0];
  if (announce) status.textContent = results[1]?.total === leader.total
    ? 'The highest score is tied.'
    : leader.name + ' leads with ' + leader.total.toFixed(1) + ' points.';
}

for (const row of data.vendors) {
  const tr = document.createElement('tr');
  const name = element('th', row.name);
  name.scope = 'row';
  tr.append(name, element('td', dollars.format(row.metrics.cost)),
    element('td', row.metrics.reliability.toFixed(2) + '%'),
    element('td', row.metrics.security + '%'),
    element('td', row.metrics.effort + ' weeks'));
  table.append(tr);
}
function applyWeights(weights) {
  for (const key of data.criteria) fields[key].value = weights[key];
}
applyWeights(data.weights);
for (const button of presetButtons) {
  button.addEventListener('click', () => {
    applyWeights(presets[button.dataset.preset]);
    render(true);
  });
}
form.addEventListener('input', () => render());
form.addEventListener('change', () => render(true));
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('reset', event => {
  event.preventDefault();
  applyWeights(data.weights);
  render(true);
});
for (const key of data.criteria) fields[key].setAttribute('aria-label', labels[key] + ' priority weight');
render();
status.textContent = 'Rankings update as you adjust the priorities.';
