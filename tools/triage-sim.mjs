#!/usr/bin/env node
// Reproduce the Alert Auto-Triage ratio WITHOUT n8n.
// Uses the shared scorer in scoring.mjs (the same logic the n8n "Severity
// Score" Code node mirrors), run over sample-data/batch/ against the live
// SANS ISC DShield feed.
//
//   node tools/triage-sim.mjs
//
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreAlert } from './scoring.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BATCH = path.join(__dirname, '..', 'sample-data', 'batch');

async function isc(ip) {
  try {
    const r = await fetch(`https://isc.sans.edu/api/ip/${ip}?json`, {
      headers: { 'User-Agent': 'soc-automation-lab' },
      signal: AbortSignal.timeout(15000),
    });
    const j = await r.json();
    return j.ip || {};
  } catch {
    return {};
  }
}

const files = fs.readdirSync(BATCH).filter((x) => x.endsWith('.json')).sort();
const seen = new Set();
let esc = 0, close = 0, drop = 0;

for (const file of files) {
  const alert = JSON.parse(fs.readFileSync(path.join(BATCH, file), 'utf8'));
  if (seen.has(alert.alert_id)) {
    drop++;
    console.log(`${file}  ${alert.alert_id}  DROPPED (duplicate)`);
    continue;
  }
  seen.add(alert.alert_id);
  const ipData = await isc(alert.src_ip);
  const { score, band, decision, feeds, factors } = scoreAlert(alert, ipData);
  const label = decision === 'escalate' ? 'ESCALATE ' : 'auto-close';
  if (decision === 'escalate') esc++; else close++;
  console.log(`${file}  ${alert.alert_id}  ip=${alert.src_ip} feeds=${feeds}  score=${score} band=${band}  -> ${label}  [${factors.join(', ')}]`);
}

console.log(`\nResult: escalated=${esc}  auto-closed=${close}  dropped=${drop}  (of ${files.length} fired)`);
