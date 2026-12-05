import { assessRelease, parseRelease } from './assessment.js';
import type { ReleaseInput } from './assessment.js';
const form = document.querySelector<HTMLFormElement>('#release-form')!;
const error = document.querySelector<HTMLElement>('#error')!;
const scenarios: Record<string, ReleaseInput> = {
  ready: { name: 'Customer portal 2.4', tests: { passed: 198, total: 200 }, criticalBugs: 0, highBugs: 0, ci: 'passed', approvals: { received: 2, required: 2 } },
  review: { name: 'Billing improvements 1.8', tests: { passed: 96, total: 100 }, criticalBugs: 0, highBugs: 2, ci: 'passed', approvals: { received: 2, required: 2 } },
  blocked: { name: 'Checkout service 3.1', tests: { passed: 178, total: 200 }, criticalBugs: 1, highBugs: 3, ci: 'pending', approvals: { received: 1, required: 2 } }
};
function control(name: string): HTMLInputElement | HTMLSelectElement { return form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement; }
function populate(input: ReleaseInput): void {
  const values = { name: input.name, passed: input.tests.passed, total: input.tests.total, critical: input.criticalBugs, high: input.highBugs, ci: input.ci, received: input.approvals.received, required: input.approvals.required };
  for (const [name, value] of Object.entries(values)) control(name).value = String(value);
}
function collect(): ReleaseInput {
  const data = new FormData(form);
  const number = (name: string): number => { const value = data.get(name); return value === null || String(value).trim() === '' ? NaN : Number(value); };
  return parseRelease({ name: data.get('name'), tests: { passed: number('passed'), total: number('total') }, criticalBugs: number('critical'), highBugs: number('high'), ci: data.get('ci'), approvals: { received: number('received'), required: number('required') } });
}
function render(input: ReleaseInput): void {
  const result = assessRelease(input, { minimumPassRate: Number(control('threshold').value) / 100 });
  const labels = { ready: 'Ready for release', review: 'Risk review needed', blocked: 'Release blocked' };
  const badge = document.querySelector<HTMLElement>('#decision')!;
  badge.textContent = labels[result.decision]; badge.dataset.state = result.decision;
  const verdict = document.querySelector<HTMLElement>('#verdict')!;
  verdict.dataset.state = result.decision;
  document.querySelector('#verdict-label')!.textContent = { ready: 'READY', review: 'RISK REVIEW', blocked: 'BLOCKED' }[result.decision];
  document.querySelector('#decision-detail')!.textContent = { ready: 'All configured checks passed. Confirm the broader release context before deploying.', review: 'No blocking checks. High-priority defects still need a documented risk decision.', blocked: 'Resolve the blocking checks below before proceeding with this release.' }[result.decision];
  const blockingCount = result.findings.filter(f => f.status === 'block').length;
  document.querySelector('#gates-passed')!.textContent = String(result.findings.filter(f => f.status === 'pass').length);
  document.querySelector<HTMLElement>('#signal')!.style.setProperty('--angle', `${blockingCount / 5 * 360}deg`);
  document.querySelector<HTMLElement>('#test-meter')!.style.width = `${(result.passRate ?? 0) * 100}%`;
  document.querySelector('#high-count')!.textContent = String(input.highBugs);
  document.querySelector('#approval-count')!.textContent = `${input.approvals.received}/${input.approvals.required}`;
  verdict.classList.remove('animate-in');
  requestAnimationFrame(() => verdict.classList.add('animate-in'));
  document.querySelector('#empty-state')!.setAttribute('hidden', '');
  document.querySelector('#release-name')!.textContent = input.name;
  document.querySelector('#pass-rate')!.textContent = result.passRate === null ? 'No evidence' : `${(result.passRate * 100).toFixed(1)}%`;
  document.querySelector('#blockers')!.textContent = String(result.findings.filter(f => f.status === 'block').length);
  const list = document.querySelector('#findings')!; list.replaceChildren();
  for (const finding of result.findings) {
    const row = document.createElement('li'); row.className = 'finding';
    const status = document.createElement('span'); status.className = `status ${finding.status}`; status.textContent = { pass: 'Pass', warn: 'Review', block: 'Block' }[finding.status];
    const body = document.createElement('div'); const title = document.createElement('strong'); title.textContent = finding.title;
    const detail = document.createElement('p'); detail.textContent = finding.detail;
    body.append(title, detail); row.append(status, body); list.append(row);
  }
  document.querySelector('#result')!.removeAttribute('hidden'); error.textContent = '';
}
function reportError(e: unknown): void { error.textContent = e instanceof Error ? e.message : 'Unable to evaluate release.'; document.querySelector('#result')!.setAttribute('hidden', ''); document.querySelector('#empty-state')!.removeAttribute('hidden'); }
function evaluate(): void { try { if (!form.reportValidity()) { document.querySelector('#result')!.setAttribute('hidden', ''); return; } render(collect()); } catch (e) { reportError(e); } }
form.addEventListener('submit', event => { event.preventDefault(); evaluate(); });
form.addEventListener('input', () => { document.querySelector('#result')!.setAttribute('hidden', ''); error.textContent = 'Evidence changed. Select Evaluate release to update the decision.'; document.querySelector('#empty-state')!.removeAttribute('hidden'); document.querySelectorAll('[data-scenario]').forEach(b => b.setAttribute('aria-pressed', 'false')); });
document.querySelectorAll<HTMLButtonElement>('[data-scenario]').forEach(button => button.addEventListener('click', () => { populate(scenarios[button.dataset.scenario!]); document.querySelectorAll('[data-scenario]').forEach(b => b.setAttribute('aria-pressed', String(b === button))); evaluate(); }));
document.querySelector<HTMLInputElement>('#import')!.addEventListener('change', async event => {
  const element = event.target as HTMLInputElement; const file = element.files?.[0]; if (!file) return;
  try { if (file.size > 100_000) throw new Error('Use a JSON file smaller than 100 KB.'); const input = parseRelease(JSON.parse(await file.text())); populate(input); document.querySelectorAll('[data-scenario]').forEach(b => b.setAttribute('aria-pressed', 'false')); evaluate(); }
  catch (e) { reportError(e); } finally { element.value = ''; }
});
document.querySelector('#export')!.addEventListener('click', () => {
  try { const input = collect(); const blob = new Blob([JSON.stringify(input, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'release-evidence.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); error.textContent = ''; } catch (e) { reportError(e); }
});
populate(scenarios.blocked); evaluate();
