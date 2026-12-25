# SOC Automations (n8n)

Two SOC automation **demos** built in [n8n](https://n8n.io/) — an open-source, self-hostable workflow/automation engine widely used for security orchestration (SOAR-style). Each one takes a real security workflow and implements it as a workflow: receive data via webhook, enrich it against threat intelligence, apply decision logic, and route the result. These are portfolio/learning projects, not hardened production deployments — see [Scope & limitations](#scope--limitations).

Everything here runs **locally with no account and no paid API** — the enrichment uses the free, keyless [SANS ISC DShield](https://isc.sans.edu/api/) threat feed, so you can import a workflow and fire a webhook at it in under a minute. The triage scorer is **evaluated against 115 human-labelled incidents** (see [Evaluation](#evaluation)) — 93% accuracy, not just a hand-picked demo.

> Built as a hands-on companion to my **[triage-guard](https://github.com/inayat-engineer/triage-guard)** project (a prompt-injection benchmark for LLM-based SOC alert triage). The second workflow rebuilds that triage pipeline inside a real automation tool, and the evaluation below reuses triage-guard's labelled ground truth.
>
> *Why n8n and not Tines?* n8n is open-source and runs locally with no signup gate, so this repo is fully reproducible by anyone who clones it. The same SOAR skills port directly — happy to rebuild these as Tines stories.

---

## What's inside

| # | Workflow | What it does | Core skills shown |
|---|----------|--------------|-------------------|
| 1 | **[IOC Enrichment & Verdict](automations/01-ioc-enrichment/)** | Receives an indicator (IP / URL / hash), enriches it against threat intel, returns a verdict | Webhook intake, HTTP enrichment, conditional logic |
| 2 | **[Alert Auto-Triage](automations/02-alert-auto-triage/)** ⭐ | Receives a security alert, dedupes it, enriches, scores severity, and routes high vs. low | Dedup, rule-based scoring, severity routing, SOAR design |

The importable workflows live in [`workflows/`](workflows/). Each `automations/` folder has the build guide and the exact node configs.

## Demo

**Alert Auto-Triage** routing a high-severity alert end to end (dedup → enrich → score → route → escalate):

![Alert Auto-Triage run](screenshots/02-triage-demo.gif)

The **Severity Score** node output for that alert — `score: 105, band: high`, with the factors that drove it:

![Severity scoring output](screenshots/02-triage-scoring.jpg)

**IOC Enrichment** returning a verdict for a known Tor exit node (`malicious`, confidence 60):

![IOC Enrichment verdict](screenshots/01-ioc-verdict.jpg)

More in [`screenshots/`](screenshots/).

## Run it in 60 seconds

```bash
# 1. start n8n locally (no account needed)
npx n8n                     # opens http://localhost:5678

# 2. in the n8n UI: Workflows → Import from File → pick a file from workflows/
# 3. open the workflow → click "Execute workflow" (arms the test webhook) → copy the webhook URL
# 4. fire a sample payload at it:
curl -X POST "http://localhost:5678/webhook-test/ioc-enrichment" \
  -H "Content-Type: application/json" \
  -d @sample-data/ioc-ip.json
```

Toggle the workflow **Active** to get the activated webhook URL (`/webhook/...` instead of `/webhook-test/...`).

**No n8n handy?** Reproduce the results against the live feed / labelled set with just Node:
```bash
node tools/triage-sim.mjs   # live batch -> escalated=4  auto-closed=5  dropped=1  (of 10 fired)
node tools/eval.mjs         # 115 labelled incidents -> accuracy 93%, precision 100%, recall 92%
```

## Threat intel

- **[SANS ISC DShield](https://isc.sans.edu/api/)** — free, **keyless** IP reputation (`count`, `attacks`, `threatfeeds`). Used by default so the demo works offline-of-signup.
- **[AbuseIPDB](https://www.abuseipdb.com/)** — optional upgrade for richer IP reputation (free key, add as an HTTP Request node — see each guide).
- **[URLhaus](https://urlhaus-api.abuse.ch/)** — for URL/hash indicators (abuse.ch account/Auth-Key now required).

## Evaluation

The triage scorer isn't just tuned to look good on a demo batch — it's measured against **115 human-labelled incidents** (100 malicious, 15 benign) from my [triage-guard](https://github.com/inayat-engineer/triage-guard) project, which labelled real attack scenarios from the public OTRF Security-Datasets.

**How it's measured:** for each of the 115 incidents, the scorer's decision (`escalate` when the band is `medium`/`high`, else `auto-close`) is compared to the incident's human verdict (`malicious` → should escalate, `benign` → should auto-close); a match counts as correct. Reproduce with `node tools/eval.mjs` ([`tools/eval.mjs`](tools/eval.mjs) over [`sample-data/labeled-alerts.json`](sample-data/labeled-alerts.json)).

```
$ node tools/eval.mjs
Accuracy  93.0%
Precision 100.0%   Recall 92.0%   F1 95.8%
  TP 92   FP 0
  FN 8    TN 15
```

- **Precision 100%** — nothing benign was escalated (no analyst time wasted on noise).
- **Recall 92%** — the 8 missed incidents are all *pure reconnaissance/discovery* (e.g. `T1069`, `T1087`) with no higher-severity technique. Not auto-escalating single discovery alerts is a deliberate precision/recall trade-off, not a blind spot.

The scoring logic is a single shared module ([`tools/scoring.mjs`](tools/scoring.mjs)) that the n8n "Severity Score" node mirrors, so the workflow and the eval score identically. Weights and the high-risk technique list are hand-curated; the eval is on one dataset — treat the numbers as evidence the approach is sound, not as a universal benchmark.

## Scope & limitations

Honest about what these are: **learning/portfolio demos**, not hardened production SOAR.

- No webhook authentication, rate-limiting, or input validation hardening.
- Ticketing / notification steps are illustrative (they emit a disposition object rather than calling a real Jira/ServiceNow/Slack — swap in an HTTP node to go live).
- No automated tests or CI on the workflows themselves (the scoring logic is covered by `tools/eval.mjs`).
- Scoring weights are heuristic and hand-tuned, not learned.

## Repo layout

```
.
├── workflows/                  # importable n8n workflow JSON  ← import these
│   ├── 01-ioc-enrichment.json
│   └── 02-alert-auto-triage.json
├── automations/
│   ├── 01-ioc-enrichment/      # build guide + node-by-node config
│   └── 02-alert-auto-triage/   # build guide + scoring rules
├── tools/                      # scoring.mjs (shared), triage-sim.mjs, eval.mjs
├── sample-data/                # payloads, a 10-alert batch, labelled eval set
└── screenshots/                # canvas screenshots + demo GIFs
```

## License

MIT — see [LICENSE](LICENSE). Alert payloads are synthetic and contain no customer or personal data, but they use **real public IP addresses** (e.g. a known Tor exit node, reported scanners) so the live enrichment returns realistic results. The labelled eval set is derived from the public [OTRF Security-Datasets](https://github.com/OTRF/Security-Datasets) via my triage-guard project. No secrets are committed.
