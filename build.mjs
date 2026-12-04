// Builds the site into _site/: copies the page and events.json, and generates events.ics.
// Run locally with: node build.mjs   (no dependencies needed)
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';

const data = JSON.parse(readFileSync('events.json', 'utf8'));
// everyDays is optional: leave it out for a one-off event.
// scheduleUnknown: true = guide card only (no start/minutes, not in the schedule or the feed).
const required = ['name', 'start', 'minutes', 'cadence'];
const requiredUnscheduled = ['name', 'cadence'];
const scheduled = e => e.scheduleUnknown !== true;
const utc = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
// Optional "category" groups events on the page. Add new values here and handle them in index.html.
const categories = ['outpost'];

const errors = [];
data.events.forEach((e, i) => {
  if (e.scheduleUnknown !== undefined && typeof e.scheduleUnknown !== 'boolean') errors.push(`${e.name}: scheduleUnknown must be true or false`);
  if (!scheduled(e) && (e.start ?? e.everyDays ?? e.minutes) !== undefined) errors.push(`${e.name}: has scheduleUnknown but also start/everyDays/minutes; remove scheduleUnknown once the schedule is known`);
  for (const k of scheduled(e) ? required : requiredUnscheduled) if (e[k] === undefined) errors.push(`Event ${i + 1} (${e.name ?? '?'}) is missing "${k}"`);
  if (e.seen !== undefined && !(Array.isArray(e.seen) && e.seen.every(s => utc.test(s)))) errors.push(`${e.name}: seen must be a list of times like "2026-12-04T00:00:00Z"`);
  if (e.start && !utc.test(e.start)) errors.push(`${e.name}: start must look like 2026-12-04T00:00:00Z`);
  if (e.everyDays !== undefined && !(Number.isInteger(e.everyDays) && e.everyDays > 0)) errors.push(`${e.name}: everyDays must be a whole number above 0`);
  if (e.minutes !== undefined && !(Number.isInteger(e.minutes) && e.minutes > 0)) errors.push(`${e.name}: minutes must be a whole number above 0`);
  if (e.guideGroup !== undefined && !(typeof e.guideGroup === 'string' && e.guideGroup.trim())) errors.push(`${e.name}: guideGroup must be a name like "Bear Trap"`);
  if (e.category !== undefined && !categories.includes(e.category)) errors.push(`${e.name}: category must be one of: ${categories.join(', ')} (or left out)`);
});
if (errors.length) { console.error('events.json has problems:\n- ' + errors.join('\n- ')); process.exit(1); }

const stamp = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const text = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
// RFC 5545: lines longer than 75 octets are folded with CRLF + space
const fold = line => {
  const out = []; let cur = '';
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch) > (out.length ? 74 : 75)) { out.push(cur); cur = ''; }
    cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
};
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const now = stamp(new Date());
const lines = [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//JNF//Lordrush Events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
  `X-WR-CALNAME:${text(data.alliance + ' Lordrush Events')}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H'
];
for (const e of data.events.filter(scheduled)) {
  const start = new Date(e.start);
  const end = new Date(start.getTime() + e.minutes * 60000);
  const repeats = e.everyDays !== undefined; // no everyDays = one-off
  // Events in a guideGroup share one set of tips, so each calendar entry gets the whole group's guide.
  const guide = e.guideGroup ? data.events.filter(x => x.guideGroup === e.guideGroup).flatMap(x => x.guide ?? []) : (e.guide ?? []);
  const desc = e.cadence + (repeats && !e.confirmed ? ' (best guess - check in game)' : '') +
    (guide.length ? '\n\n' + guide.map(g => '- ' + g).join('\n') : '') + (e.source ? '\n\nGuide: ' + e.source : '');
  lines.push('BEGIN:VEVENT', `UID:${slug(e.name)}-s${data.server}@jnf-lordrush`, `DTSTAMP:${now}`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`);
  if (repeats) lines.push(`RRULE:FREQ=DAILY;INTERVAL=${e.everyDays}`);
  lines.push(`SUMMARY:${text(e.name + (e.window ? ' window' : ''))}`, `DESCRIPTION:${text(desc)}`);
  if (e.reminderMinutes) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(`${e.name} in ${e.reminderMinutes} min`)}`, `TRIGGER:-PT${e.reminderMinutes}M`, 'END:VALARM');
  lines.push('END:VEVENT');
}
lines.push('END:VCALENDAR');

mkdirSync('_site', { recursive: true });
writeFileSync('_site/events.ics', lines.map(fold).join('\r\n') + '\r\n');
copyFileSync('index.html', '_site/index.html');
copyFileSync('events.json', '_site/events.json');
const nSched = data.events.filter(scheduled).length, nGuide = data.events.length - nSched;
console.log(`Built _site/ with ${nSched} events${nGuide ? ` (+${nGuide} guide-only)` : ""}.`);
