// Run with: node test.js
// The deadline engine lives inside index.html (in <script id="engine">), so the app is one file.
// This loads that exact code, so the tests always check what the page runs.
const assert = require('assert');
const fs = require('fs');
const html = fs.readFileSync(require('path').join(__dirname, 'index.html'), 'utf8');
const engine = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const mod = { exports: {} };
new Function('module', engine)(mod);
const DC = mod.exports;
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };
const day = s => DC.iso(s);

// Working-day counting
t('1 working day after a Friday is Monday', () => {
  assert.strictEqual(day(DC.addWorkingDays(new Date('2026-12-11T10:00'), 1)), '2026-12-14');
});
t('a report made on a Saturday counts from Monday as day 1', () => {
  assert.strictEqual(day(DC.addWorkingDays(new Date('2026-12-12T10:00'), 1)), '2026-12-14');
});
t('10 working days skips weekends and Christmas bank holidays', () => {
  assert.strictEqual(day(DC.addWorkingDays(new Date('2026-12-18T09:00'), 10)), '2027-01-06');
});
t('the August 2026 bank holiday is skipped', () => {
  assert.strictEqual(day(DC.addWorkingDays(new Date('2026-08-28T09:00'), 1)), '2026-09-01');
});
t('Easter 2027 is skipped', () => {
  assert.strictEqual(day(DC.addWorkingDays(new Date('2027-03-25T09:00'), 1)), '2027-03-30');
});
t('deadlines end at 23:59 on the last day', () => {
  const d = DC.addWorkingDays(new Date('2026-12-14T09:00'), 3);
  assert.strictEqual(d.getHours(), 23);
  assert.strictEqual(d.getMinutes(), 59);
});
t('counting across the October clock change stays on the right day', () => {
  assert.strictEqual(day(DC.addWorkingDays(new Date('2026-10-23T23:30'), 1)), '2026-10-26');
});

// Emergency hazards
t('emergency: investigate and make safe both due 24 hours after the report', () => {
  const d = DC.computeDeadlines({ type: 'emergency', reportedAt: '2026-12-14T09:00' }, new Date('2026-12-14T10:00'));
  assert.deepStrictEqual(d.map(x => x.key), ['inv', 'safe']);
  d.forEach(x => assert.strictEqual(x.due.getTime(), new Date('2026-12-15T09:00').getTime()));
  assert.strictEqual(d[0].status, 'soon');
});
t('emergency: summary and preventive-work deadlines follow the investigation', () => {
  const d = DC.computeDeadlines({ type: 'emergency', reportedAt: '2026-12-14T09:00', investigatedAt: '2026-12-14T15:00' }, new Date('2026-12-14T16:00'));
  assert.deepStrictEqual(d.map(x => x.key), ['inv', 'safe', 'sum', 'prev', 'prev12']);
  const by = k => day(d.find(x => x.key === k).due);
  assert.strictEqual(by('sum'), '2026-12-17');
  assert.strictEqual(by('prev'), '2026-12-21');
  assert.strictEqual(by('prev12'), '2027-03-08');
});

// Significant hazards
t('damp: investigation overdue when 10 working days pass', () => {
  const d = DC.computeDeadlines({ type: 'damp', reportedAt: '2026-12-01T09:00' }, new Date('2026-12-20T09:00'));
  assert.strictEqual(d[0].status, 'overdue');
});
t('damp: later steps appear only once the investigation is recorded', () => {
  const base = { type: 'damp', reportedAt: '2026-12-01T09:00' };
  assert.strictEqual(DC.computeDeadlines(base, new Date('2026-12-02')).length, 1);
  const withInv = Object.assign({ investigatedAt: '2026-12-08T12:00' }, base);
  assert.deepStrictEqual(DC.computeDeadlines(withInv, new Date('2026-12-09')).map(x => x.key), ['inv', 'sum', 'safe', 'prev', 'prev12']);
});
t('significant: 12 weeks run from the end of the investigation, not from the summary', () => {
  const d = DC.computeDeadlines({ type: 'significant', hazard: 'cold', reportedAt: '2026-12-01T09:00', investigatedAt: '2026-12-08T12:00', summaryAt: '2026-12-11T12:00' });
  assert.strictEqual(day(d.find(x => x.key === 'prev12').due), '2027-03-02');
});
t('old saved cases with type "damp" still work', () => {
  assert.strictEqual(DC.kind({ type: 'damp' }), 'significant');
  assert.strictEqual(DC.hazardLabel({ type: 'damp' }), 'Damp and mould');
});

// Status
t('a step completed after its deadline is marked late, before is met', () => {
  const due = new Date('2026-12-10T23:59');
  assert.strictEqual(DC.status(due, new Date('2026-12-09'), new Date()), 'met');
  assert.strictEqual(DC.status(due, new Date('2026-12-11'), new Date()), 'late');
});
t('a blank or invalid date is treated as not done', () => {
  const d = DC.computeDeadlines({ type: 'damp', reportedAt: '2026-12-01T09:00', investigatedAt: 'not a date' }, new Date('2026-12-02'));
  assert.strictEqual(d.length, 1);
  assert.deepStrictEqual(DC.computeDeadlines({ type: 'damp', reportedAt: '' }), []);
});

// Which phase of the law applies
t('damp reported before 27 Oct 2025 is not covered', () => {
  assert.strictEqual(DC.coverage({ type: 'damp', reportedAt: '2025-10-20T09:00' }).covered, false);
  assert.strictEqual(DC.coverage({ type: 'damp', reportedAt: '2025-10-27T09:00' }).covered, true);
});
t('phase 2 hazards are only covered from 30 Nov 2026', () => {
  assert.strictEqual(DC.coverage({ type: 'significant', hazard: 'cold', reportedAt: '2026-11-29T09:00' }).covered, false);
  assert.strictEqual(DC.coverage({ type: 'significant', hazard: 'cold', reportedAt: '2026-11-30T09:00' }).covered, true);
  assert.strictEqual(DC.coverage({ type: 'emergency', reportedAt: '2026-11-29T09:00' }).covered, true);
});

console.log(n + ' tests passed');

// // Run with: node test.js
// const assert = require('assert');
// const DC = require('./deadlines.js');
// let n = 0;
// const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

// t('1 working day after a Friday is Monday', () => {
//   assert.strictEqual(DC.iso(DC.addWorkingDays(new Date('2026-12-11T10:00'), 1)), '2026-12-14');
// });

// t('10 working days skips weekends and Christmas bank holidays', () => {
//   assert.strictEqual(DC.iso(DC.addWorkingDays(new Date('2026-12-18T09:00'), 10)), '2027-01-06');
// });

// t('emergency hazards are due 24 hours after the report', () => {
//   const d = DC.computeDeadlines({ type: 'emergency', reportedAt: '2026-12-14T09:00' }, new Date('2026-12-14T10:00'));
//   assert.strictEqual(d.length, 1);
//   assert.strictEqual(d[0].due.getTime(), new Date('2026-12-15T09:00').getTime());
//   assert.strictEqual(d[0].status, 'soon');
// });

// t('damp: investigation overdue when 10 working days pass', () => {
//   const d = DC.computeDeadlines({ type: 'damp', reportedAt: '2026-12-01T09:00' }, new Date('2026-12-20T09:00'));
//   assert.strictEqual(d[0].status, 'overdue');
// });

// t('damp: later steps appear only once earlier ones are recorded', () => {
//   const base = { type: 'damp', reportedAt: '2026-12-01T09:00' };
//   assert.strictEqual(DC.computeDeadlines(base, new Date('2026-12-02')).length, 1);
//   const withInv = Object.assign({ investigatedAt: '2026-12-08T12:00' }, base);
//   assert.strictEqual(DC.computeDeadlines(withInv, new Date('2026-12-09')).length, 3);
// });

// t('a step completed after its deadline is marked late, before is met', () => {
//   const due = new Date('2026-12-10T23:59');
//   assert.strictEqual(DC.status(due, new Date('2026-12-09'), new Date()), 'met');
//   assert.strictEqual(DC.status(due, new Date('2026-12-11'), new Date()), 'late');
// });

// console.log(n + ' tests passed');
