# Build & publish checklist

Repo scaffolding, importable workflows, guides, and sample data are done. Remaining
steps are quick once n8n is running locally.

## 1. Run n8n + import
- [ ] `npx n8n` (or `n8n start`) → open <http://localhost:5678>.
- [ ] Workflows → **Import from File** → `workflows/01-ioc-enrichment.json`.
- [ ] Repeat for `workflows/02-alert-auto-triage.json`.

## 2. Test with the sample data
- [ ] Open a workflow → **Execute workflow** (arms the test webhook) → curl a sample payload (see each guide).
- [ ] Toggle **Active** and fire the `sample-data/batch/` set at the triage workflow; note escalate / auto-close / dedup counts.

## 3. Capture
- [ ] Screenshot both canvases into `screenshots/`.
- [ ] Record a 30–60s GIF of each workflow running (an execution lighting up the nodes).
- [ ] (Re-)export each workflow if you changed it: **⋯ → Download**, overwrite the file in `workflows/`.

## 4. Publish
- [ ] Push updates to GitHub (ask Claude — via `gh`).
- [ ] Post on LinkedIn with the GitHub link + a demo GIF (draft ready — ask Claude).

> Tip: the strongest LinkedIn line is the triage ratio from step 2 — real numbers from your own run.
