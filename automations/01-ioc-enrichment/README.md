# Automation 1 — IOC Enrichment & Verdict

**Goal:** an analyst (or another tool) sends an indicator of compromise — an IP, URL, or file hash — and the story returns an enriched verdict in seconds.

```
Webhook  →  Enrich (URLhaus / AbuseIPDB)  →  Decide verdict  →  Format + route
```

Build time: ~1–2 hours. Difficulty: starter.

---

## The flow, action by action

### 1. Webhook — "Receive IOC"
- **Action type:** Webhook
- Gives you a URL you POST to. Expects JSON like:
  ```json
  { "indicator": "45.95.147.23", "type": "ip" }
  ```
- Tines exposes the body as `{{.receive_ioc.body.indicator}}` and `{{.receive_ioc.body.type}}`.

### 2. Trigger — "Route by type" (optional but clean)
Split IP vs URL so each hits the right enrichment API. Use a **Trigger** action per branch:
- IP branch rule: `{{.receive_ioc.body.type}}` **equals** `ip`
- URL branch rule: `{{.receive_ioc.body.type}}` **equals** `url`

### 3a. HTTP Request — "Enrich IP (AbuseIPDB)"
- **Method:** GET
- **URL:** `https://api.abuseipdb.com/api/v2/check`
- **Query / payload:**
  ```
  ipAddress = {{.receive_ioc.body.indicator}}
  maxAgeInDays = 90
  ```
- **Headers:**
  ```
  Key    = {{.CREDENTIAL.abuseipdb}}
  Accept = application/json
  ```
- Returns `abuseConfidenceScore` (0–100), `totalReports`, `countryCode`, etc.

### 3b. HTTP Request — "Enrich URL (URLhaus)" — *no key needed*
- **Method:** POST
- **URL:** `https://urlhaus-api.abuse.ch/v1/url/`
- **Content type:** form / url-encoded
- **Payload:**
  ```
  url = {{.receive_ioc.body.indicator}}
  ```
- Returns `query_status` (`ok` / `no_results`), `threat`, `url_status` (online/offline), `tags`.

> For a bare host/IP against URLhaus instead, POST to `https://urlhaus-api.abuse.ch/v1/host/` with `host = {{...indicator}}`.

### 4. Trigger — "Is it malicious?"
Decide the verdict. Example rules (any one true → malicious):
- `{{.enrich_ip.body.data.abuseConfidenceScore}}` **greater than** `50`
- `{{.enrich_url.body.query_status}}` **equals** `ok`

### 5. Event Transform — "Build verdict"
Shape a clean result object:
```json
{
  "indicator": "{{.receive_ioc.body.indicator}}",
  "type": "{{.receive_ioc.body.type}}",
  "verdict": "malicious",
  "confidence": "{{.enrich_ip.body.data.abuseConfidenceScore}}",
  "sources": ["AbuseIPDB", "URLhaus"],
  "checked_at": "{{DATE(NOW)}}"
}
```
(Add a parallel "clean" branch off the Trigger's *else* path with `"verdict": "clean"`.)

### 6. Output — send it somewhere
Pick one:
- **Send Email** action to your SOC inbox, or
- **HTTP Request** to a Slack incoming webhook, or
- just leave the Event Transform as the final log event (simplest for a demo).

**Slack body example:**
```
*IOC verdict: {{.build_verdict.verdict | upcase}}*
Indicator: `{{.build_verdict.indicator}}` ({{.build_verdict.type}})
Confidence: {{.build_verdict.confidence}}  •  Sources: AbuseIPDB, URLhaus
```

---

## Credentials (do NOT commit these)

In Tines: **Team → Credentials → New credential → Text**, name it `abuseipdb`, paste your free API key. Reference it as `{{.CREDENTIAL.abuseipdb}}`. Get a free key at <https://www.abuseipdb.com/account/api>. URLhaus needs none.

## Test it

```bash
# malicious-ish IP example (synthetic)
curl -X POST "$WEBHOOK_URL" \
  -H "Content-Type: application/json" \
  -d @../../sample-data/ioc-ip.json

# URL example
curl -X POST "$WEBHOOK_URL" \
  -H "Content-Type: application/json" \
  -d @../../sample-data/ioc-url.json
```

## Why this matters
Enrichment + external API calls + conditional verdicts are the bread-and-butter of SOC automation. This is the smallest story that proves you understand the pattern end to end.
