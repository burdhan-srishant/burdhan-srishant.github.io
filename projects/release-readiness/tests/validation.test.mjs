import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRelease } from '../src/assessment.ts';

// Fresh inputs keep each invalid-field case independent of the other checks.
const validRelease = () => ({
  name: 'Validation example',
  tests: { passed: 95, total: 100 },
  criticalBugs: 0,
  highBugs: 0,
  ci: 'passed',
  approvals: { received: 2, required: 2 }
});

const countPaths = [
  ['tests', 'passed'], ['tests', 'total'],
  ['criticalBugs'], ['highBugs'],
  ['approvals', 'received'], ['approvals', 'required']
];

function replaceField(input, path, value) {
  const parent = path.length === 1 ? input : input[path[0]];
  parent[path.at(-1)] = value;
  return input;
}

test('every count rejects invalid numbers and values requiring coercion', async t => {
  const invalidCounts = [
    ['negative', -1], ['fractional', 0.5],
    ['NaN', NaN], ['positive infinity', Infinity],
    ['negative infinity', -Infinity],
    ['unsafe integer', Number.MAX_SAFE_INTEGER + 1],
    ['numeric string', '2'], ['empty string', ''],
    ['null', null], ['boolean', true],
    ['missing', undefined], ['array', []], ['object', {}]
  ];
  for (const path of countPaths) {
    for (const [label, value] of invalidCounts) {
      await t.test(`${path.join('.')}: ${label}`, () => {
        const input = replaceField(validRelease(), path, value);
        assert.throws(() => parseRelease(input), Error);
      });
    }
  }
});

test('counts accept zero and the safe-integer upper boundary', () => {
  for (const value of [0, Number.MAX_SAFE_INTEGER]) {
    let input = validRelease();
    for (const path of countPaths) input = replaceField(input, path, value);
    const parsed = parseRelease(input);
    assert.deepEqual(parsed, input);
  }
});

test('release and nested evidence containers must be objects, not arrays', () => {
  for (const value of [null, undefined, [], 'release', 42, true]) {
    assert.throws(() => parseRelease(value), /release name/i);
  }
  for (const key of ['tests', 'approvals']) {
    for (const value of [null, undefined, [], 'evidence', 42, true]) {
      assert.throws(() => parseRelease({ ...validRelease(), [key]: value }), Error);
    }
  }
});

test('names reject blanks and non-strings; trimming preserves the original input', () => {
  for (const name of ['', ' \t\n ', '\u00a0\u2003', null, undefined, 42, true, [], {}]) {
    assert.throws(() => parseRelease({ ...validRelease(), name }), /release name/i);
  }
  const input = { ...validRelease(), name: '  Customer portal \u2014 \u03b2  ' };
  assert.equal(parseRelease(input).name, 'Customer portal \u2014 \u03b2');
  assert.equal(input.name, '  Customer portal \u2014 \u03b2  ');
});

test('CI strings are case-sensitive and do not accept padding or missing values', () => {
  for (const ci of ['PASSED', ' passed ', '', 'success', 'unknown', null, undefined, 0, false]) {
    assert.throws(() => parseRelease({ ...validRelease(), ci }), /CI must be/);
  }
  for (const ci of ['passed', 'failed', 'pending']) {
    assert.equal(parseRelease({ ...validRelease(), ci }).ci, ci);
  }
});

test('imported CI status must be a string, not an array that converts to a valid status', () => {
  for (const ci of [['passed'], ['failed'], ['pending']]) {
    const imported = JSON.parse(JSON.stringify({ ...validRelease(), ci }));
    assert.throws(() => parseRelease(imported), /CI must be/);
  }
});

test('failed validation does not modify caller-owned evidence', () => {
  const input = validRelease();
  input.approvals.required = -1;
  const before = structuredClone(input);
  assert.throws(() => parseRelease(input));
  assert.deepEqual(input, before);
});

test('normalization returns independent evidence objects and omits unknown fields', () => {
  const input = { ...validRelease(), note: 'not part of the evidence contract' };
  input.tests.extra = 'ignored';
  input.approvals.extra = 'ignored';
  const before = structuredClone(input);
  const parsed = parseRelease(input);
  assert.deepEqual(parsed, validRelease());
  assert.notStrictEqual(parsed, input);
  assert.notStrictEqual(parsed.tests, input.tests);
  assert.notStrictEqual(parsed.approvals, input.approvals);
  parsed.tests.passed = 1;
  parsed.approvals.received = 0;
  assert.deepEqual(input, before);
});
