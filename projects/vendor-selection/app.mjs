import data from './vendor-data.mjs';
import { rankVendors } from './ranking.mjs';

const labels = { cost: 'Annual cost', reliability: 'Reliability', security: 'Security', effort: 'Implementation effort' };
const form = document.querySelector('#weights');
const ranking = document.querySelector('#ranking');
const table = document.querySelector('#proposals');
const status = document.querySelector('#status');
const fields = Object.fromEntries(data.criteria.map(key => [key, form.elements.namedItem(key)]));
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function element(tag, content, className = '') {
  const node = document.createElement(tag);
  node.textContent = content;
  if (className) node.className = className;
  return node;
}

function render(announce = false) {
  const weights = Object.fromEntries(data.criteria.map(key => [key, fields[key].valueAsNumber]));
  for (const [key, value] of Object.entries(weights)) document.getElementById(key + '-value').value = value;
  let results;
  try {
    results = rankVendors(data, weights);
  } catch (error) {
    ranking.replaceChildren(element('li', error.message));
    status.textContent = error.message;
    return;
  }
  ranking.replaceChildren(...results.map((row, index) => {
    const item = element('li', '', index === 0 ? 'leader' : '');
    const text = element('span', row.name, 'vendor-name');
    if (index === 0) {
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
for (const key of data.criteria) fields[key].value = data.weights[key];
form.addEventListener('input', () => render());
form.addEventListener('change', () => render(true));
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('reset', event => {
  event.preventDefault();
  for (const [key, field] of Object.entries(fields)) field.value = data.weights[key];
  render(true);
});
for (const key of data.criteria) fields[key].setAttribute('aria-label', labels[key] + ' priority weight');
render();
status.textContent = 'Rankings update as you adjust the priorities.';
