# Build & publish checklist

The repo scaffolding, guides, and sample data are done. These steps need **you** (Tines login / recording / posting) — the guides make each one fast.

## 1. Build in Tines Community Edition
- [ ] Sign up at <https://www.tines.com/pricing> (Community — free, no card).
- [ ] Build **Automation 1 (IOC Enrichment)** following `automations/01-ioc-enrichment/README.md` (~1–2h).
- [ ] Build **Automation 2 (Alert Auto-Triage)** following `automations/02-alert-auto-triage/README.md` (~half day).
- [ ] Add an `abuseipdb` text credential (free key); URLhaus needs none.

## 2. Test with the sample data
- [ ] Copy each story's webhook URL into `$WEBHOOK_URL` and run the `curl` commands in the guides.
- [ ] Fire the `sample-data/batch/` set at the triage story; note the escalate / auto-close / dedup counts.

## 3. Export + capture
- [ ] Export each story (**⋯ → Export**) into `stories/`.
- [ ] Screenshot both canvases into `screenshots/`.
- [ ] Record a 30–60s GIF of each story running (a run with the webhook event flowing through).

## 4. Publish
- [ ] Push the repo to GitHub (ask Claude — can do this via `gh`).
- [ ] Post on LinkedIn with the GitHub link + a demo GIF (draft ready — ask Claude).

> Tip: the best LinkedIn line is the triage ratio from step 2 — real numbers from your own run.
