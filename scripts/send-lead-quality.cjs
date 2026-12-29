/**
 * Tell Meta how a lead turned out (2026-12-30).
 *
 *   node scripts/send-lead-quality.cjs --phone 98XXXXXXXX --name "First Last" --stage good --when 2026-12-28
 *   ...add --send to really send. Without it, nothing leaves this computer.
 *   ...add --test TEST12345 to send to Events Manager > Test events only.
 *
 * Stages: good = QualifiedLead (real conversation, real interest)
 *         won  = LeadWon       (paid)
 *
 * Phone and first name are hashed here, exactly as app/api/capi/route.ts does,
 * so Meta can match them to the ad click. Notes about the lead are never sent.
 * Each lead + stage is sent once: the log below remembers it (hash only).
 * Meta refuses events older than 7 days, so send within a week of the call.
 */
const { createHash } = require('crypto');
const fs = require('fs');
const path = require('path');

const PIXEL = '1632776258010871';
const LOG = path.join(__dirname, '..', '..', '..', 'Learn DM', 'Meta Campaign Workflow', 'clients', 'umevio', '_live', 'meta-lead-quality-log.csv');
const EVENTS = { good: 'QualifiedLead', won: 'LeadWon' };

const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > -1 ? process.argv[i + 1] : undefined; };
const has = (k) => process.argv.includes(`--${k}`);
const stop = (m) => { console.error(`STOPPED: ${m}`); process.exit(1); };
const sha = (v) => createHash('sha256').update(v).digest('hex');

const event = EVENTS[arg('stage')];
if (!event) stop('--stage must be good or won');
const ten = (arg('phone') || '').replace(/\D/g, '').slice(-10);
if (!/^[6-9]\d{9}$/.test(ten)) stop('--phone must be a 10-digit Indian mobile');
const first = (arg('name') || '').trim().split(/\s+/)[0].toLowerCase();
if (!first) stop('--name is needed');
const when = arg('when') ? new Date(`${arg('when')}T12:00:00+05:30`) : new Date();
if (Number.isNaN(when.getTime())) stop('--when must look like 2026-12-28');
const age = (Date.now() - when.getTime()) / 86400000;
if (age < 0) when.setTime(Date.now());
if (age < -1) stop('--when is in the future');
if (age >= 7) stop('Meta refuses events older than 7 days');

const ph = sha(`91${ten}`);
const id = `${event}-${ph.slice(0, 24)}`;
if (fs.existsSync(LOG) && fs.readFileSync(LOG, 'utf8').includes(id)) stop('already sent for this lead and stage');

const testCode = has('test') ? arg('test') : undefined;
if (has('test') && !/^TEST\d+$/.test(testCode || '')) stop('--test needs the code from Events Manager, like TEST12345');
const body = {
  data: [{
    event_name: event,
    event_time: Math.floor(when.getTime() / 1000),
    event_id: id,
    action_source: 'system_generated',
    user_data: { ph: [ph], fn: [sha(first)] },
  }],
  ...(testCode ? { test_event_code: testCode } : {}),
};

if (!has('send') && !testCode) {
  console.log('DRY RUN, nothing sent:\n' + JSON.stringify(body, null, 2));
  process.exit(0);
}

const line = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8').split(/\r?\n/).find((l) => l.startsWith('META_CAPI_TOKEN='));
const token = line && line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
if (!token) stop('META_CAPI_TOKEN missing from .env.local');

fetch(`https://graph.facebook.com/v22.0/${PIXEL}/events`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify(body),
}).then(async (res) => {
  const out = await res.json();
  if (!res.ok || out.events_received !== 1) stop(`Meta said: ${JSON.stringify(out.error?.message || out)}`);
  if (!testCode) {
    if (!fs.existsSync(LOG)) fs.writeFileSync(LOG, 'sent_at,event,event_date,event_id\n');
    fs.appendFileSync(LOG, `${new Date().toISOString()},${event},${when.toISOString().slice(0, 10)},${id}\n`);
  }
  console.log(`${testCode ? 'TEST ' : ''}SENT ${event}: Meta received 1 event`);
}).catch((e) => stop(e.message));
