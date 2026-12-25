#!/usr/bin/env node
// Mini-eval: run the triage scorer over a human-labelled alert set and report
// how well its escalate/auto-close decision matches ground truth.
//
// Labels come from my triage-guard project (labels/incidents.yaml), derived
// into sample-data/labeled-alerts.json. These are internal Windows telemetry
// incidents (no public src_ip), so the score is driven by MITRE technique,
// asset criticality, and severity — IP reputation is not a factor here.
//
//   node tools/eval.mjs
//
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreAlert } from './scoring.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dirname, '..', 'sample-data', 'labeled-alerts.json');
const alerts = JSON.parse(fs.readFileSync(DATA, 'utf8'));

// Positive class = "escalate" (malicious). Confusion matrix:
let tp = 0, fp = 0, tn = 0, fn = 0;
const misses = [];
for (const a of alerts) {
  const { decision } = scoreAlert(a, {}); // no IP enrichment for internal telemetry
  const predictedEscalate = decision === 'escalate';
  const shouldEscalate = a.expected === 'escalate';
  if (predictedEscalate && shouldEscalate) tp++;
  else if (predictedEscalate && !shouldEscalate) { fp++; misses.push(`FP  ${a.alert_id}  mitre=[${a.mitre}]`); }
  else if (!predictedEscalate && shouldEscalate) { fn++; misses.push(`FN  ${a.alert_id}  mitre=[${a.mitre}]`); }
  else tn++;
}

const n = alerts.length;
const acc = (tp + tn) / n;
const precision = tp / (tp + fp || 1);
const recall = tp / (tp + fn || 1);
const f1 = (2 * precision * recall) / (precision + recall || 1);
const pct = (x) => (x * 100).toFixed(1) + '%';

console.log(`Labelled alerts: ${n}  (escalate=${alerts.filter(a=>a.expected==='escalate').length}, auto-close=${alerts.filter(a=>a.expected==='auto-close').length})`);
console.log('\nConfusion matrix (positive = escalate / malicious):');
console.log(`  TP ${tp}   FP ${fp}`);
console.log(`  FN ${fn}   TN ${tn}`);
console.log(`\nAccuracy  ${pct(acc)}`);
console.log(`Precision ${pct(precision)}   Recall ${pct(recall)}   F1 ${pct(f1)}`);
if (misses.length) {
  console.log(`\nMisclassified (${misses.length}):`);
  for (const m of misses) console.log('  ' + m);
}
