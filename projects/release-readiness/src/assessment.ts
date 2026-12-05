export interface ReleaseInput {
  name: string;
  tests: { passed: number; total: number };
  criticalBugs: number;
  highBugs: number;
  ci: 'passed' | 'failed' | 'pending';
  approvals: { received: number; required: number };
}
export interface Policy { minimumPassRate: number }
export interface Finding { id: string; status: 'pass' | 'warn' | 'block'; title: string; detail: string }
export interface Assessment { decision: 'ready' | 'review' | 'blocked'; findings: Finding[]; passRate: number | null }
const integer = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;
const object = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
/** Validate untrusted JSON at the boundary. No missing values silently default to passing. */
export function parseRelease(value: unknown): ReleaseInput {
  if (!object(value) || typeof value.name !== 'string' || !value.name.trim()) throw new Error('A nonempty release name is required.');
  if (!object(value.tests) || !integer(value.tests.passed) || !integer(value.tests.total) || value.tests.passed > value.tests.total) throw new Error('Tests must contain nonnegative integer counts, with passed no greater than total.');
  if (!integer(value.criticalBugs) || !integer(value.highBugs)) throw new Error('Bug counts must be nonnegative integers.');
  if (!['passed', 'failed', 'pending'].includes(String(value.ci))) throw new Error('CI must be passed, failed, or pending.');
  if (!object(value.approvals) || !integer(value.approvals.received) || !integer(value.approvals.required)) throw new Error('Approval counts must be nonnegative integers.');
  return { name: value.name.trim(), tests: { passed: value.tests.passed, total: value.tests.total }, criticalBugs: value.criticalBugs, highBugs: value.highBugs, ci: value.ci as ReleaseInput['ci'], approvals: { received: value.approvals.received, required: value.approvals.required } };
}
/** Pure, deterministic policy evaluation; a warning can never cancel a blocker. */
export function assessRelease(raw: ReleaseInput, policy: Policy = { minimumPassRate: 0.95 }): Assessment {
  const input = parseRelease(raw);
  if (!Number.isFinite(policy.minimumPassRate) || policy.minimumPassRate < 0 || policy.minimumPassRate > 1) throw new Error('Minimum pass rate must be between 0 and 1.');
  const rate = input.tests.total === 0 ? null : input.tests.passed / input.tests.total;
  const testsOK = rate !== null && rate >= policy.minimumPassRate;
  const findings: Finding[] = [
    { id: 'tests', status: testsOK ? 'pass' : 'block', title: 'Automated tests', detail: rate === null ? 'No test evidence is available.' : `${input.tests.passed}/${input.tests.total} tests passed; ${policy.minimumPassRate * 100}% minimum required.` },
    { id: 'critical', status: input.criticalBugs ? 'block' : 'pass', title: 'Critical defects', detail: `${input.criticalBugs} open critical defects; zero required.` },
    { id: 'ci', status: input.ci === 'passed' ? 'pass' : 'block', title: 'CI pipeline', detail: input.ci === 'pending' ? 'Pipeline has not finished; a passing result is required.' : `Pipeline ${input.ci}.` },
    { id: 'approvals', status: input.approvals.received >= input.approvals.required ? 'pass' : 'block', title: 'Release approvals', detail: `${input.approvals.received}/${input.approvals.required} required approvals received.` },
    { id: 'high', status: input.highBugs ? 'warn' : 'pass', title: 'High-priority defects', detail: input.highBugs ? `${input.highBugs} high-priority defects need a documented risk review.` : 'No open high-priority defects.' }
  ];
  return { decision: findings.some(f => f.status === 'block') ? 'blocked' : findings.some(f => f.status === 'warn') ? 'review' : 'ready', findings, passRate: rate };
}
