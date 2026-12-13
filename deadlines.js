// /*! DampClock deadline engine. MIT. Works in browser (window.DC) and Node (require). */
// (function (root) {
//   'use strict';

//   // England and Wales bank holidays, from GOV.UK. Extend this list as new years are published.
//   var BANK_HOLIDAYS = [
//     '2025-12-25', '2025-12-26',
//     '2026-01-01', '2026-04-03', '2026-04-06', '2026-05-04', '2026-05-25',
//     '2026-08-31', '2026-12-25', '2026-12-28',
//     '2027-01-01', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31',
//     '2027-08-30', '2027-12-27', '2027-12-28',
//     '2028-01-03', '2028-04-14', '2028-04-17', '2028-05-01', '2028-05-29',
//     '2028-08-28', '2028-12-25', '2028-12-26'
//   ];
//   var LAST_KNOWN_HOLIDAY_YEAR = 2028;

//   // The legal timescales live here so they are easy to audit and update.
//   // Source: GOV.UK "Awaab's Law Phase 2: guidance for social landlords" (in force 30 Nov 2026)
//   // and "Awaab's Law: guidance for tenants in social housing". VERIFY before relying on them.
//   //  - Emergency: investigate AND make safe within 24 hours of the landlord becoming aware.
//   //  - Significant: investigate within 10 working days (day 1 = the day after the landlord becomes aware).
//   //  - Both: written summary within 3 working days of the investigation concluding.
//   //  - Significant: relevant safety work within 5 working days of the investigation concluding.
//   //  - Both: begin (or take steps to begin) supplementary preventative work within 5 working days
//   //    of the investigation concluding, and in any case physically begin it within 12 weeks.
//   //    The guidance does not say outright what the 12 weeks run from; we count from the end of the
//   //    investigation, which is the reading the guidance suggests.
//   var RULES = {
//     emergency: { investigateHours: 24, makeSafeHours: 24 },
//     significant: { investigateWD: 10, makeSafeWD: 5 },
//     both: { summaryWD: 3, preventStepsWD: 5, preventStartWeeks: 12 }
//   };

//   // When each part of the law started to apply (local midnight).
//   var PHASES = { phase1: '2025-10-27', phase2: '2026-11-30' };

//   // Significant hazards in scope. Damp and mould since phase 1; the rest since phase 2.
//   var HAZARDS = {
//     damp: { label: 'Damp and mould', phase: 'phase1' },
//     cold: { label: 'Excess cold', phase: 'phase2' },
//     heat: { label: 'Excess heat', phase: 'phase2' },
//     falls: { label: 'Falls, including on stairs', phase: 'phase2' },
//     structural: { label: 'Structural collapse or falling parts', phase: 'phase2' },
//     fire: { label: 'Fire or explosion risk', phase: 'phase2' },
//     electrical: { label: 'Electrical hazard', phase: 'phase2' },
//     hygiene: { label: 'Hygiene: pests, refuse, sanitation or food safety', phase: 'phase2' }
//   };

//   function pad(n) { return String(n).padStart(2, '0'); }
//   function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
//   function localInput(d) { return iso(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
//   function parse(s) { if (!s) return null; var d = new Date(s); return isNaN(d) ? null : d; }
//   function isWorkingDay(d) {
//     var g = d.getDay();
//     return g !== 0 && g !== 6 && BANK_HOLIDAYS.indexOf(iso(d)) === -1;
//   }

//   // Day 1 is the next working day after `date`. Returns the end (23:59) of the nth working day.
//   function addWorkingDays(date, n) {
//     var d = new Date(date), c = 0;
//     d.setHours(12, 0, 0, 0); // midday avoids clock-change edge cases while stepping days
//     while (c


// /*! DampClock deadline engine. MIT. Works in browser (window.DC) and Node (require). */
// (function (root) {
//   'use strict';

//   // England bank holidays. Extend this list as new years are published.
//   var BANK_HOLIDAYS = [
//     '2026-12-25', '2026-12-28',
//     '2027-01-01', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31',
//     '2027-08-30', '2027-12-27', '2027-12-28'
//   ];

//   // The legal timescales live here so they are easy to audit and update.
//   // Source: GOV.UK "Awaab's Law: guidance for social landlords". VERIFY before relying on them.
//   var RULES = {
//     emergency: { makeSafeHours: 24 },
//     damp: { investigateWD: 10, summaryWD: 3, makeSafeWD: 5, longerRepairWeeks: 12 }
//   };

//   function pad(n) { return String(n).padStart(2, '0'); }
//   function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
//   function localInput(d) { return iso(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
//   function isWorkingDay(d) {
//     var g = d.getDay();
//     return g !== 0 && g !== 6 && BANK_HOLIDAYS.indexOf(iso(d)) === -1;
//   }

//   // Counts n working days after `date`; returns the end of that day (23:59).
//   function addWorkingDays(date, n) {
//     var d = new Date(date), c = 0;
//     while (c < n) { d.setDate(d.getDate() + 1); if (isWorkingDay(d)) c++; }
//     d.setHours(23, 59, 0, 0);
//     return d;
//   }

//   function status(due, doneAt, now) {
//     if (doneAt) return doneAt <= due ? 'met' : 'late';
//     if (now > due) return 'overdue';
//     return (due - now) < 2 * 864e5 ? 'soon' : 'open';
//   }

//   // c: {type:'emergency'|'damp', reportedAt, investigatedAt, summaryAt, madeSafeAt} (date strings)
//   function computeDeadlines(c, now) {
//     now = now || new Date();
//     var out = [], rep = c.reportedAt ? new Date(c.reportedAt) : null;
//     if (!rep || isNaN(rep)) return out;
//     var inv = c.investigatedAt ? new Date(c.investigatedAt) : null;
//     var sum = c.summaryAt ? new Date(c.summaryAt) : null;
//     var safe = c.madeSafeAt ? new Date(c.madeSafeAt) : null;
//     function add(key, label, due, done) {
//       out.push({ key: key, label: label, due: due, done: done, status: status(due, done, now) });
//     }
//     if (c.type === 'emergency') {
//       add('safe', 'Investigate and make safe', new Date(rep.getTime() + RULES.emergency.makeSafeHours * 36e5), safe);
//       return out;
//     }
//     var r = RULES.damp;
//     add('inv', 'Investigate the hazard', addWorkingDays(rep, r.investigateWD), inv);
//     if (inv) {
//       add('sum', 'Written summary of findings', addWorkingDays(inv, r.summaryWD), sum);
//       add('safe', 'Make safe (if a significant hazard is found)', addWorkingDays(inv, r.makeSafeWD), safe);
//     }
//     if (sum) {
//       var d = new Date(sum); d.setDate(d.getDate() + r.longerRepairWeeks * 7); d.setHours(23, 59, 0, 0);
//       add('rep', 'Start any longer-term repairs', d, c.repairsStartedAt ? new Date(c.repairsStartedAt) : null);
//     }
//     return out;
//   }

//   var api = { RULES: RULES, BANK_HOLIDAYS: BANK_HOLIDAYS, addWorkingDays: addWorkingDays,
//               computeDeadlines: computeDeadlines, status: status, localInput: localInput, iso: iso };
//   if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DC = api;
// })(typeof window !== 'undefined' ? window : this);
// 
