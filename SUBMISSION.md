# n8n Template-Library submissions

Prep notes for submitting both workflows to [creators.n8n.io](https://creators.n8n.io/).
Submit the JSON from [`workflows/`](workflows/) as-is.

## Import / safety check (both workflows)

- ✅ Import cleanly into a fresh n8n (verified on n8n 1.123).
- ✅ **No hardcoded secrets and no embedded credentials** — the only external call is to the free, keyless [SANS ISC DShield](https://isc.sans.edu/api/) API, so each template runs on import with zero setup.
- ✅ No top-level workflow `id` (n8n assigns a fresh one), `active: false`, `pinData` empty.
- ℹ️ Each workflow has a **Webhook** node with a fixed `path` (`ioc-enrichment` / `alert-triage`). After import, open the Webhook node to see the generated test/production URL — nothing instance-specific is baked in.
- ℹ️ Optional upgrades (AbuseIPDB, ticketing, Slack) are documented as *additions*; they require the user's own credential and are **not** part of the submitted JSON.

---

## Template 1 — `workflows/01-ioc-enrichment.json`

**Title:** IOC enrichment & verdict — look up an IP against threat intel (no API key)

**Description:**
Give this workflow an indicator (IP, URL, or hash) over a webhook and it returns an enriched threat verdict in seconds — no account or API key required.

- **Problem it solves:** analysts waste time manually pasting indicators into threat-intel sites. This turns that lookup into an API other tools can call.
- **How it works:** a **Webhook** receives `{ "indicator": "1.2.3.4", "type": "ip" }` → an **HTTP Request** queries the keyless **SANS ISC DShield** feed → a **Code** node scores confidence from report count, attack count, and threat-feed membership, and returns `{ verdict: malicious | suspicious | clean, confidence, signals, sources }`.
- **Required setup:** none — it works on import for IP indicators.
- **Optional setup:** add an AbuseIPDB HTTP node (free key) for richer IP reputation, a URLhaus node for URLs/hashes, or a Slack/email node to notify instead of returning JSON.

**Suggested categories:** Security / SecOps, IT Ops
**Suggested tags:** `security`, `soc`, `threat-intelligence`, `ioc`, `enrichment`, `webhook`, `dshield`

---

## Template 2 — `workflows/02-alert-auto-triage.json`

**Title:** Auto-triage security alerts — dedupe, enrich, score & route (SOAR)

**Description:**
A Tier-1 alert-triage pipeline: send it a Sigma/EDR-style alert and it decides whether a human should look, so your queue only surfaces what matters.

- **Problem it solves:** SOC alert fatigue. Most alerts are noise or duplicates; analysts burn out triaging them by hand.
- **How it works:** a **Webhook** receives an alert → a **Code** node deduplicates on `alert_id` (workflow static data) → an **HTTP Request** enriches the source IP via keyless **SANS ISC DShield** → a **Code** node computes a rule-based severity score from MITRE technique, asset criticality (crown-jewel hosts / privileged users), IP reputation, and the source severity hint → an **IF** node routes `medium`/`high` to **Escalate** (ticket + notify) and `low` to **Auto-close**. Every decision carries a `factors` array explaining the score.
- **Required setup:** none — runs on import.
- **Optional setup:** replace the Escalate node with your Jira/ServiceNow/Slack HTTP call; add AbuseIPDB for deeper IP reputation; tune the weights/MITRE list in the scoring Code node.
- **Credibility:** the scoring logic is evaluated against 115 human-labelled incidents in the source repo (93% accuracy, 100% precision, 92% recall).

**Suggested categories:** Security / SecOps
**Suggested tags:** `security`, `soc`, `soar`, `alert-triage`, `mitre-attack`, `severity-scoring`, `webhook`, `deduplication`

---

*Note for the n8n review team: both templates use a real, free, keyless data source and solve a concrete SecOps workflow end to end (not a stub). Companion guides, sample payloads, and the evaluation live at the source repo.*
