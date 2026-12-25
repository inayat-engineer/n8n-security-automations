# SOC Automations (n8n)

Two production-style SOC automations built in [n8n](https://n8n.io/) — an open-source, self-hostable workflow/automation engine widely used for security orchestration (SOAR-style). Each one takes a real security workflow and implements it as a workflow: receive data via webhook, enrich it against threat intelligence, apply decision logic, and route the result.

Everything here runs **locally with no account and no paid API** — the enrichment uses the free, keyless [SANS ISC DShield](https://isc.sans.edu/api/) threat feed, so you can import a workflow and fire a webhook at it in under a minute.

> Built as a hands-on companion to my **[triage-guard](https://github.com/inayat-engineer)** project (a prompt-injection benchmark for LLM-based SOC alert triage). The second workflow here rebuilds that triage pipeline inside a real automation tool.

---

## What's inside

| # | Workflow | What it does | Core skills shown |
|---|----------|--------------|-------------------|
| 1 | **[IOC Enrichment & Verdict](automations/01-ioc-enrichment/)** | Receives an indicator (IP / URL / hash), enriches it against threat intel, returns a verdict | Webhook intake, HTTP enrichment, conditional logic |
| 2 | **[Alert Auto-Triage](automations/02-alert-auto-triage/)** ⭐ | Receives a security alert, dedupes it, enriches, scores severity, and routes high vs. low | Dedup, rule-based scoring, severity routing, SOAR design |

The importable workflows live in [`workflows/`](workflows/). Each `automations/` folder has the build guide and the exact node configs.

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

Toggle the workflow **Active** to get the production webhook URL (`/webhook/...` instead of `/webhook-test/...`).

**No n8n handy?** Reproduce the triage result against the live feed with just Node:
```bash
node tools/triage-sim.mjs   # -> escalated=3  auto-closed=6  dropped=1  (of 10 fired)
```

## Threat intel

- **[SANS ISC DShield](https://isc.sans.edu/api/)** — free, **keyless** IP reputation (`count`, `attacks`, `threatfeeds`). Used by default so the demo works offline-of-signup.
- **[AbuseIPDB](https://www.abuseipdb.com/)** — optional upgrade for richer IP reputation (free key, add as an HTTP Request node — see each guide).
- **[URLhaus](https://urlhaus-api.abuse.ch/)** — for URL/hash indicators (abuse.ch account/Auth-Key now required).

## Repo layout

```
.
├── workflows/                  # importable n8n workflow JSON  ← import these
│   ├── 01-ioc-enrichment.json
│   └── 02-alert-auto-triage.json
├── automations/
│   ├── 01-ioc-enrichment/      # build guide + node-by-node config
│   └── 02-alert-auto-triage/   # build guide + scoring rules
├── sample-data/                # ready-to-send JSON payloads (+ a 10-alert batch)
└── screenshots/                # canvas screenshots + demo GIFs
```

## License

MIT — see [LICENSE](LICENSE). Sample data is synthetic; no real indicators or customer data. No secrets are committed.
