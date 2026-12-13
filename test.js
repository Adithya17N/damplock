// Run with: node test.js
const assert = require('assert');
const DC = require('./deadlines.js');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('1 working day after a Friday is Monday', () => {
  assert.strictEqual(DC.iso(DC.addWorkingDays(new Date('2026-12-11T10:00'), 1)), '2026-12-14');
});

t('10 working days skips weekends and Christmas bank holidays', () => {
  assert.strictEqual(DC.iso(DC.addWorkingDays(new Date('2026-12-18T09:00'), 10)), '2027-01-06');
});

t('emergency hazards are due 24 hours after the report', () => {
  const d = DC.computeDeadlines({ type: 'emergency', reportedAt: '2026-12-14T09:00' }, new Date('2026-12-14T10:00'));
  assert.strictEqual(d.length, 1);
  assert.strictEqual(d[0].due.getTime(), new Date('2026-12-15T09:00').getTime());
  assert.strictEqual(d[0].status, 'soon');
});

t('damp: investigation overdue when 10 working days pass', () => {
  const d = DC.computeDeadlines({ type: 'damp', reportedAt: '2026-12-01T09:00' }, new Date('2026-12-20T09:00'));
  assert.strictEqual(d[0].status, 'overdue');
});

t('damp: later steps appear only once earlier ones are recorded', () => {
  const base = { type: 'damp', reportedAt: '2026-12-01T09:00' };
  assert.strictEqual(DC.computeDeadlines(base, new Date('2026-12-02')).length, 1);
  const withInv = Object.assign({ investigatedAt: '2026-12-08T12:00' }, base);
  assert.strictEqual(DC.computeDeadlines(withInv, new Date('2026-12-09')).length, 3);
});

t('a step completed after its deadline is marked late, before is met', () => {
  const due = new Date('2026-12-10T23:59');
  assert.strictEqual(DC.status(due, new Date('2026-12-09'), new Date()), 'met');
  assert.strictEqual(DC.status(due, new Date('2026-12-11'), new Date()), 'late');
});

console.log(n + ' tests passed');
