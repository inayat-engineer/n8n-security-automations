# Status & next steps

## Done
- [x] Both workflows built in n8n, importable JSON in [`workflows/`](workflows/).
- [x] Keyless live enrichment (SANS ISC DShield) — runs with no API key.
- [x] Scoring logic evaluated against 115 labelled incidents (93% / 100% / 92%) — `node tools/eval.mjs`.
- [x] Canvas screenshots + run GIFs in [`screenshots/`](screenshots/), embedded in the READMEs.
- [x] Template-library submission notes in [`SUBMISSION.md`](SUBMISSION.md).

## Genuinely pending (hardening — see also [Scope & limitations](README.md#scope--limitations))

These are the real gaps between a demo and something you'd run in production:

- [ ] **Webhook authentication** — the webhooks are open. Add header-auth (n8n credential) or an HMAC-signature check, and validate/shape the incoming payload before processing.
- [ ] **Real ticket / notify integration** — the Escalate node emits a disposition object. Wire it to an actual Jira / ServiceNow / Slack / PagerDuty node (behind a credential) and the Auto-close node to your SIEM/case system.
- [ ] **Error handling** — add an error-trigger workflow (or per-node *Continue on Fail* + a dead-letter path) so an enrichment timeout or malformed alert is logged and retried, not silently dropped. The HTTP nodes already set *Never Error* so a lookup miss doesn't kill the run; everything else is best-effort.
- [ ] **Rate limiting / abuse protection** on the public webhook.
- [ ] **Persistent dedup** — dedup uses workflow static data (fine for a run window); a production build should back it with a real store (Redis/DB) with TTL.
- [ ] **Richer enrichment** — add AbuseIPDB (free key) and URLhaus (abuse.ch Auth-Key) for IP/URL/hash coverage beyond ISC's IP-only feed.
- [ ] **Tests/CI** — the scoring logic is covered by `tools/eval.mjs`; add a CI job that runs it on each push.

## Optional / portfolio
- [ ] Post on LinkedIn (draft prepared separately) with a demo GIF + the GitHub link.
- [ ] Port the two workflows to Tines once Community access is sorted.
