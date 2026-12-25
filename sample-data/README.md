# Sample data

Synthetic alert/IOC payloads. No customer or personal data — but they use **real
public IP addresses** (e.g. `185.220.101.4`, a known Tor exit; reported scanners)
so the live SANS ISC enrichment returns realistic results.

- `ioc-ip.json`, `ioc-url.json`, `ioc-hash.json` — single IOCs for **Workflow 1**.
- `alert-high.json`, `alert-low.json` — single alerts for **Workflow 2**.
- `batch/` — 10 alerts to fire at the triage workflow. `a10.json` is a deliberate
  duplicate of `a04.json` to exercise **dedup**.
- `labeled-alerts.json` — **115 human-labelled incidents** (100 malicious, 15 benign)
  used by `tools/eval.mjs`. Derived from my
  [triage-guard](https://github.com/inayat-engineer/triage-guard) ground truth
  (`labels/incidents.yaml`), itself based on the public
  [OTRF Security-Datasets](https://github.com/OTRF/Security-Datasets). Fields kept:
  `host`, `mitre`, `severity_hint`, and the `expected` disposition.

Live batch result (`node tools/triage-sim.mjs`): **4 escalated, 5 auto-closed, 1
dropped** as duplicate. Live IP reputation shifts over time, so exact scores may vary.
