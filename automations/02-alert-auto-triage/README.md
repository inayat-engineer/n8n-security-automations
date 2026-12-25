# Workflow 2 — Alert Auto-Triage ⭐

**The flagship.** This rebuilds my [triage-guard](https://github.com/inayat-engineer/triage-guard) alert-triage concept inside a real automation tool. A raw security alert (Sigma / EDR style) comes in → it gets deduped, enriched, scored, and routed: high severity is escalated (ticket + notify); everything else is auto-closed.

```
Webhook → Dedup → [dup?] → Enrich (ISC) → Severity score → [band?] → Escalate | Auto-close
```

![Alert Auto-Triage canvas](../../screenshots/02-triage-canvas.jpg)

Import file: [`../../workflows/02-alert-auto-triage.json`](../../workflows/02-alert-auto-triage.json).

---

## Input: the alert
```json
{
  "alert_id": "EDR-2026-10231",
  "rule": "Suspicious PowerShell EncodedCommand",
  "severity_hint": "medium",
  "src_ip": "45.95.147.23",
  "user": "jdoe",
  "host": "WKS-204",
  "mitre": ["T1059.001"],
  "observed_at": "2026-12-25T09:14:00Z"
}
```

## The nodes

### 1. Webhook — "Receive Alert" (POST `alert-triage`).

### 2. Code — "Dedup Check"
Uses n8n **workflow static data** (`$getWorkflowStaticData('global')`) to remember `alert_id`s across runs and flag repeats (`_duplicate`). This is the "merge duplicate alerts" step — fire the same alert twice and the second is dropped.

### 3. IF — "Duplicate?"
`{{ $json._duplicate }}` is true → **Drop (duplicate)**; false → continue to enrichment.

### 4. HTTP Request — "Enrich Source IP"
SANS ISC DShield on `{{ $json.alert.src_ip }}` (keyless, *Never Error* on). Same as Workflow 1; add AbuseIPDB for more depth.

### 5. Code — "Severity Score"
Rule-based score (the core of the triage logic):

| Signal | Points |
|--------|--------|
| High IP reputation (reports > 50 or on ≥ 3 threat feeds) | +40 |
| Some IP signal (reported, attacked, or on ≥ 1 feed) | +20 |
| High-risk MITRE technique (execution, cred access, defense evasion, lateral movement, persistence, exploitation, impact — curated list in [`tools/scoring.mjs`](../../tools/scoring.mjs)) | +30 |
| Crown-jewel host (`DC-01`, `FILESRV-02`, or any domain controller) or privileged user (`svc_backup`, `sysadmin`, …) | +20 |
| Source `severity_hint` == high | +15 |

Banding: `score ≥ 60 → high`, `30–59 → medium`, `< 30 → low`; `low → auto-close`, otherwise `escalate`. The node returns a `factors` array explaining the score (great for the analyst note). Pure *discovery* techniques (e.g. `T1069`, `T1087`) are intentionally **not** in the high-risk list — see [Evaluation](../../README.md#evaluation) for the trade-off that choice makes.

> **AI upgrade (optional):** drop in an AI node after scoring to write a one-line natural-language summary of the alert. Good talking point; not required.

### 6. IF — "Route by Band"
`{{ $json.band }}` is **not** `low` (i.e. `medium` or `high`) → **Escalate (ticket + notify)**; `low` → **Auto-close (log)**. Each terminal node emits a disposition object. (Escalating `medium` too is the whole point of a three-band score — routing only `high` would auto-close most true positives.)

---

## The payoff

**Validated, not illustrative.** The scorer is measured against **115 human-labelled incidents** from [triage-guard](https://github.com/inayat-engineer/triage-guard): **93% accuracy, 100% precision, 92% recall** (`node tools/eval.mjs`). The 8 misses are all pure-discovery alerts — a deliberate trade-off. Full write-up in the repo's [Evaluation](../../README.md#evaluation) section.

**Live demo batch.** Fire the `sample-data/batch/` set (10 alerts, one a deliberate duplicate) against the live SANS ISC feed:

```
a01  EDR-2026-11001  45.95.147.23   feeds=2  score=70  high    -> ESCALATE   [IP rep, MITRE T1059, crown-jewel]
a02  EDR-2026-11002  185.220.101.4  feeds=5  score=105 high    -> ESCALATE   [IP rep, MITRE T1003, crown-jewel, sev-high]
a03  EDR-2026-11003  91.219.236.18  feeds=0  score=65  high    -> ESCALATE   [MITRE T1486, crown-jewel, sev-high]
a06  EDR-2026-11006  10.4.11.20     feeds=0  score=50  medium  -> ESCALATE   [MITRE T1053 scheduled task, privileged user]
a04,a05,a07,a08,a09  (internal IPs / low-risk)              low     -> auto-close
a10  EDR-2026-11004  (duplicate of a04)                             -> DROPPED

Result: escalated=4  auto-closed=5  dropped=1  (of 10 fired)
```

**Half the queue auto-closed with zero analyst time, and 1 duplicate suppressed** — so 6 of 10 needed no manual triage. Reproduce it yourself without n8n: `node tools/triage-sim.mjs` (same shared scorer, live feed). Live IP-reputation shifts over time, so your exact scores may vary.

## Credentials
No key needed for the ISC demo. Any AbuseIPDB / ticketing key goes in an n8n **credential** or env var, referenced from the node — never hard-coded, never committed.

## Test it
```bash
# single alerts
curl -X POST "http://localhost:5678/webhook-test/alert-triage" -H "Content-Type: application/json" -d @../../sample-data/alert-high.json
curl -X POST "http://localhost:5678/webhook-test/alert-triage" -H "Content-Type: application/json" -d @../../sample-data/alert-low.json

# the whole batch (activate the workflow first so the /webhook/ URL stays live):
for f in ../../sample-data/batch/*.json; do
  curl -s -X POST "http://localhost:5678/webhook/alert-triage" -H "Content-Type: application/json" -d @"$f"; echo;
done
```

## Why this matters
Dedup + enrich + score + route is exactly what a Tier-1 triage queue does. Rebuilding my triage-guard pipeline in n8n shows I can move a research concept into an operational, reproducible tool.
