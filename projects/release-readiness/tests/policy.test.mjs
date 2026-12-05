import test from 'node:test';
import assert from 'node:assert/strict';
import { assessRelease } from '../src/assessment.ts';

const release = () => ({
  name: 'Policy regression example',
  tests: { passed: 100, total: 100 },
  criticalBugs: 0,
  highBugs: 0,
  ci: 'passed',
  approvals: { received: 2, required: 2 }
});
const finding = (assessment, id) => assessment.findings.find(item => item.id === id);

test('a zero threshold permits failed tests but never missing test evidence', () => {
  const policy = { minimumPassRate: 0 };
  const withEvidence = assessRelease({ ...release(), tests: { passed: 0, total: 10 } }, policy);
  assert.equal(withEvidence.decision, 'ready');
  assert.equal(withEvidence.passRate, 0);
  const withoutEvidence = assessRelease({ ...release(), tests: { passed: 0, total: 0 } }, policy);
  assert.equal(withoutEvidence.decision, 'blocked');
  assert.equal(withoutEvidence.passRate, null);
  assert.equal(finding(withoutEvidence, 'tests').status, 'block');
});

test('a 100% policy distinguishes complete success from a single failed test', () => {
  const policy = { minimumPassRate: 1 };
  assert.equal(assessRelease({ ...release(), tests: { passed: 1, total: 1 } }, policy).decision, 'ready');
  assert.equal(assessRelease({ ...release(), tests: { passed: 999, total: 1000 } }, policy).decision, 'blocked');
});

test('custom fractional thresholds use the unrounded ratio at the boundary', () => {
  const policy = { minimumPassRate: 0.975 };
  assert.equal(assessRelease({ ...release(), tests: { passed: 39, total: 40 } }, policy).decision, 'ready');
  assert.equal(assessRelease({ ...release(), tests: { passed: 38, total: 40 } }, policy).decision, 'blocked');
  // Both ratios below display as 95.0%; only the exact boundary meets 95%.
  const exactBoundary = assessRelease({ ...release(), tests: { passed: 9500, total: 10000 } });
  const roundedBelow = assessRelease({ ...release(), tests: { passed: 9499, total: 10000 } });
  assert.equal((exactBoundary.passRate * 100).toFixed(1), '95.0');
  assert.equal(exactBoundary.decision, 'ready');
  assert.equal((roundedBelow.passRate * 100).toFixed(1), '95.0');
  assert.equal(roundedBelow.decision, 'blocked');
});

test('tightening the test policy cannot improve the same release decision', () => {
  const input = { ...release(), tests: { passed: 95, total: 100 } };
  const decisions = [0, 0.5, 0.95, 1].map(minimumPassRate => assessRelease(input, { minimumPassRate }).decision);
  assert.deepEqual(decisions, ['ready', 'ready', 'ready', 'blocked']);
});

test('approval policy handles no required approvals, surplus approvals, and a shortfall', () => {
  for (const [received, required, decision] of [[0, 0, 'ready'], [3, 2, 'ready'], [1, 2, 'blocked']]) {
    const result = assessRelease({ ...release(), approvals: { received, required } });
    assert.equal(result.decision, decision, `${received}/${required} approvals`);
    assert.equal(finding(result, 'approvals').status, decision === 'ready' ? 'pass' : 'block');
  }
});

test('each blocking gate takes precedence over a simultaneous high-priority warning', () => {
  const cases = [
    ['tests', { tests: { passed: 94, total: 100 } }],
    ['critical', { criticalBugs: 1 }],
    ['ci', { ci: 'failed' }],
    ['ci', { ci: 'pending' }],
    ['approvals', { approvals: { received: 1, required: 2 } }]
  ];
  for (const [id, override] of cases) {
    const result = assessRelease({ ...release(), highBugs: 1, ...override });
    assert.equal(result.decision, 'blocked', id);
    assert.equal(finding(result, id).status, 'block', id);
    assert.equal(finding(result, 'high').status, 'warn', id);
    assert.deepEqual(result.findings.filter(item => item.status === 'block').map(item => item.id), [id]);
  }
});

test('multiple blockers retain every finding rather than stopping at the first failure', () => {
  const result = assessRelease({
    ...release(), tests: { passed: 0, total: 0 }, criticalBugs: 2,
    ci: 'failed', approvals: { received: 0, required: 2 }, highBugs: 3
  });
  assert.equal(result.decision, 'blocked');
  assert.deepEqual(result.findings.map(item => [item.id, item.status]), [
    ['tests', 'block'], ['critical', 'block'], ['ci', 'block'],
    ['approvals', 'block'], ['high', 'warn']
  ]);
});

test('lowering the test threshold cannot waive other release gates', () => {
  const result = assessRelease({
    ...release(), tests: { passed: 1, total: 100 }, criticalBugs: 1,
    ci: 'pending', approvals: { received: 0, required: 1 }
  }, { minimumPassRate: 0 });
  assert.equal(finding(result, 'tests').status, 'pass');
  assert.equal(result.decision, 'blocked');
  assert.deepEqual(result.findings.filter(item => item.status === 'block').map(item => item.id), ['critical', 'ci', 'approvals']);
});

test('policy thresholds reject nonfinite values and values requiring numeric coercion', () => {
  for (const minimumPassRate of [Infinity, -Infinity, undefined, null, '0.95', true]) {
    assert.throws(() => assessRelease(release(), { minimumPassRate }), /Minimum pass rate/);
  }
});
