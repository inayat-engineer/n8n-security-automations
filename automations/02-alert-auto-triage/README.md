# Automation 2 — Alert Auto-Triage ⭐

**The flagship.** This rebuilds my [triage-guard](https://github.com/inayat-engineer) alert-triage concept inside a real SOAR tool. A raw security alert (Sigma / EDR style) comes in → it gets deduped, enriched, scored, and routed: high severity opens a ticket + notifies; low severity is logged and closed.

```
Webhook → Dedup check → Enrich (IP + user) → Severity score → Trigger (high/low) → Route
```

Build time: ~half a day. Difficulty: flagship.

---

## Input: the alert

The webhook accepts a Sigma/EDR-style alert. Sample (`sample-data/alert-high.json`):
```json
{
  "alert_id": "EDR-2026-10231",
  "rule": "Suspicious PowerShell EncodedCommand",
  "severity_hint": "medium",
  "src_ip": "45.95.147.23",
  "user": "jdoe",
  "host": "WKS-204",
  "mitre": ["T1059.001"],
  "raw": "powershell.exe -enc SQBFAFgA...",
  "observed_at": "2026-12-25T09:14:00Z"
}
```

## The flow, action by action

### 1. Webhook — "Receive alert"
Exposes the alert at `{{.receive_alert.body.*}}`.

### 2. Dedup — "Already seen?"
Tines has built-in event dedup. Two clean options:
- On the webhook action, set **Deduplication** on `{{.receive_alert.body.alert_id}}` so identical alert IDs don't re-fire, **or**
- Use a **Trigger + Store** pattern: keep a list of recent `alert_id`s in a Tines **Global Resource**, and drop the event if the ID is already present.

Document whichever you pick — "dedupe duplicate alerts" is the narrative point.

### 3. HTTP Request — "Enrich source IP"
Same as Automation 1's IP enrichment (AbuseIPDB / URLhaus) against `{{.receive_alert.body.src_ip}}`. Pull back `abuseConfidenceScore`.

### 4. (Optional) Event Transform — "Enrich user/asset"
Look up the user or host against an internal list (a Tines Global Resource acting as a mini-CMDB): is `WKS-204` a crown-jewel server? Is `jdoe` a privileged account? Bump the score if so.

### 5. Event Transform — "Severity score"
Compute a numeric score from rules, then map to a band. Logic:

| Signal | Points |
|--------|--------|
| `abuseConfidenceScore` > 75 | +40 |
| `abuseConfidenceScore` 25–75 | +20 |
| MITRE technique in high-risk list (e.g. T1059, T1486, T1003) | +30 |
| Privileged user or crown-jewel host | +20 |
| `severity_hint` == "high" | +15 |

Build it as a formula field:
```
{{ IF(.enrich_ip.body.data.abuseConfidenceScore > 75, 40,
     IF(.enrich_ip.body.data.abuseConfidenceScore > 25, 20, 0))
   + IF(INCLUDES(.receive_alert.body.mitre, "T1059.001"), 30, 0)
   + IF(.receive_alert.body.severity_hint == "high", 15, 0) }}
```
Then band it:
- `score >= 60` → **high**
- `30–59` → **medium**
- `< 30` → **low**

> Optional AI touch: add an **AI / LLM action** that writes a one-line analyst summary of the alert. Good talking point, totally optional.

### 6. Trigger — "Route by band"
- **High** branch: `{{.score.band}}` equals `high`
- **Low/med** branch: else

### 7a. Route HIGH — ticket + notify
- **HTTP Request** to create a ticket (Jira/ServiceNow/GitHub Issue — or a mock endpoint for the demo), and
- **Send Email** / Slack webhook to alert the on-call.

### 7b. Route LOW — log + close
- **Event Transform** that records `{ "alert_id": ..., "disposition": "auto-closed", "score": ... }` — the "noise suppression" win.

---

## The payoff metric
The story's whole point: **auto-close the low-severity noise, escalate only what scores high.** In the README/LinkedIn post, quantify it with the sample set — e.g. "of 10 sample alerts, 7 auto-closed, 3 escalated → 70% analyst-time saved on triage."

## Credentials
Same `abuseipdb` text credential as Automation 1. Any ticketing API key goes in its own Tines credential, referenced as `{{.CREDENTIAL.<name>}}` — never hard-coded.

## Test it
```bash
curl -X POST "$WEBHOOK_URL" -H "Content-Type: application/json" -d @../../sample-data/alert-high.json
curl -X POST "$WEBHOOK_URL" -H "Content-Type: application/json" -d @../../sample-data/alert-low.json
# fire the whole batch to show the triage ratio:
for f in ../../sample-data/batch/*.json; do
  curl -s -X POST "$WEBHOOK_URL" -H "Content-Type: application/json" -d @"$f"; echo;
done
```

## Why this matters
This is a real SOAR pattern — dedup + enrich + score + route is exactly what a Tier-1 triage queue does. Rebuilding my triage-guard pipeline in Tines shows I can move a concept from research into an operational tool.
