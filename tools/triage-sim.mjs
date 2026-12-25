#!/usr/bin/env node
// Reproduce the Alert Auto-Triage ratio WITHOUT n8n.
// Mirrors the Code-node logic in workflows/02-alert-auto-triage.json exactly,
// runs it over sample-data/batch/ against the live SANS ISC DShield feed.
//
//   node tools/triage-sim.mjs
//
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BATCH = path.join(__dirname, '..', 'sample-data', 'batch');

const HIGH_RISK_MITRE = ['T1059', 'T1486', 'T1003', 'T1490', 'T1047'];
const CROWN_JEWELS = ['DC-01', 'FILESRV-02'];
const PRIV_USERS = ['svc_backup', 'sysadmin', 'administrator', 'root'];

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

function score(alert, ipData) {
  const reports = Number(ipData.count || 0);
  const attacks = Number(ipData.attacks || 0);
  const feeds = ipData.threatfeeds ? Object.keys(ipData.threatfeeds).length : 0;
  let s = 0;
  const factors = [];
  if (reports > 50 || feeds >= 3) { s += 40; factors.push('high IP reputation (+40)'); }
  else if (reports > 0 || attacks > 0 || feeds >= 1) { s += 20; factors.push('some IP reputation (+20)'); }
  const mitre = alert.mitre || [];
  if (mitre.some((m) => HIGH_RISK_MITRE.some((h) => String(m).startsWith(h)))) { s += 30; factors.push('high-risk MITRE (+30)'); }
  if (CROWN_JEWELS.includes(alert.host) || PRIV_USERS.includes(alert.user)) { s += 20; factors.push('crown-jewel/privileged (+20)'); }
  if (String(alert.severity_hint || '').toLowerCase() === 'high') { s += 15; factors.push('severity hint high (+15)'); }
  let band = 'low';
  if (s >= 60) band = 'high';
  else if (s >= 30) band = 'medium';
  return { s, band, feeds, factors };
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
  const { s, band, feeds, factors } = score(alert, ipData);
  const disp = band === 'high' ? 'ESCALATE ' : 'auto-close';
  if (band === 'high') esc++; else close++;
  console.log(`${file}  ${alert.alert_id}  ip=${alert.src_ip} feeds=${feeds}  score=${s} band=${band}  -> ${disp}  [${factors.join(', ')}]`);
}

console.log(`\nResult: escalated=${esc}  auto-closed=${close}  dropped=${drop}  (of ${files.length} fired)`);
