import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { parseRelease, assessRelease } from '../src/assessment.ts';

const examples = new URL('../examples/', import.meta.url);
const expected = {
  'ready.json': { decision: 'ready', passRate: 0.99, blockers: [], reviews: [] },
  'review.json': { decision: 'review', passRate: 0.96, blockers: [], reviews: ['high'] },
  'blocked.json': {
    decision: 'blocked', passRate: 0.89,
    blockers: ['tests', 'critical', 'ci', 'approvals'], reviews: ['high']
  }
};

test('every downloadable JSON example has explicit contract expectations', async () => {
  const files = (await readdir(examples)).filter(name => name.endsWith('.json')).sort();
  assert.deepEqual(files, Object.keys(expected).sort());
});

for (const [filename, expectation] of Object.entries(expected)) {
  test(`${filename}: validates, explains its decision, and survives export/reimport`, async () => {
    const bytes = await readFile(new URL(filename, examples));
    assert.ok(bytes.byteLength <= 100_000, 'must fit the console import limit');
    const source = JSON.parse(bytes.toString('utf8'));
    const evidence = parseRelease(source);
    // Sample evidence must not rely on parser cleanup or extra metadata.
    assert.deepEqual(evidence, source);
    const result = assessRelease(evidence, { minimumPassRate: 0.95 });
    assert.equal(result.decision, expectation.decision);
    assert.equal(result.passRate, expectation.passRate);
    assert.deepEqual(result.findings.filter(f => f.status === 'block').map(f => f.id), expectation.blockers);
    assert.deepEqual(result.findings.filter(f => f.status === 'warn').map(f => f.id), expectation.reviews);

    // Match the app's JSON formatting without coupling this test to the DOM.
    const exported = JSON.stringify(evidence, null, 2);
    const reimported = parseRelease(JSON.parse(exported));
    assert.deepEqual(reimported, evidence);
    assert.deepEqual(assessRelease(reimported, { minimumPassRate: 0.95 }), result);
    assert.equal(JSON.stringify(reimported, null, 2), exported);
  });
}
