# Sample data

All synthetic. No real indicators, users, or customer data.

- `ioc-ip.json`, `ioc-url.json`, `ioc-hash.json` — single IOCs for **Automation 1**.
- `alert-high.json`, `alert-low.json` — single alerts for **Automation 2**.
- `batch/` — 10 alerts to fire at the triage story to demo the escalate-vs-auto-close
  ratio. `a10.json` is a deliberate duplicate of `a04.json` to exercise **dedup**.

Expected result on the batch (with the scoring rules in Automation 2): ~3 escalate,
~6 auto-close, 1 dropped as duplicate.
