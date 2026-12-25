# Screenshots & demo GIFs

Captured from the workflows running locally in n8n (v1.123) against the live SANS ISC feed.

| File | What it shows |
|------|---------------|
| `01-ioc-canvas.jpg` | IOC Enrichment workflow, a successful run (all nodes green) |
| `01-ioc-verdict.jpg` | The Build Verdict node — input ISC data + output verdict (`malicious`, 60) |
| `01-ioc-demo.gif` | A run of the IOC workflow end to end |
| `02-triage-canvas.jpg` | Alert Auto-Triage workflow, full branching layout |
| `02-triage-run.jpg` | A run that routes to **Escalate** (dedup → enrich → score → route) |
| `02-triage-scoring.jpg` | The Severity Score node output — `score: 105, band: high`, with factors |
| `02-triage-demo.gif` | A run of the triage workflow routing a high-severity alert |
