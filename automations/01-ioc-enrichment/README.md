# Workflow 1 — IOC Enrichment & Verdict

**Goal:** an analyst (or another tool) sends an indicator of compromise — an IP, URL, or file hash — and the workflow returns an enriched verdict in seconds.

```
Webhook  →  Enrich (SANS ISC DShield)  →  Build verdict
```

![IOC Enrichment canvas](../../screenshots/01-ioc-canvas.jpg)

Import file: [`../../workflows/01-ioc-enrichment.json`](../../workflows/01-ioc-enrichment.json). Build time if recreating by hand: ~30–60 min.

---

## The nodes

### 1. Webhook — "Receive IOC"
- **Method:** POST, **Path:** `ioc-enrichment`, **Respond:** *When last node finishes*.
- Expects JSON like `{ "indicator": "45.95.147.23", "type": "ip" }`.
- Incoming data is available as `{{ $json.body.indicator }}` and `{{ $json.body.type }}`.

### 2. HTTP Request — "Enrich (SANS ISC DShield)"
- **Method:** GET
- **URL:** `=https://isc.sans.edu/api/ip/{{ $json.body.indicator }}?json`
- **Options → Response → Never Error:** on (so a miss doesn't fail the run).
- Keyless. Returns `ip.count` (reports), `ip.attacks`, `ip.threatfeeds`, `ip.asname`, `ip.ascountry`.

### 3. Code — "Build Verdict"
Turns the raw feed into a clean verdict object (real output for a known Tor exit):
```json
{
  "indicator": "185.220.101.4",
  "type": "ip",
  "verdict": "malicious",
  "confidence": 60,
  "signals": { "reports": 0, "attacks": 0, "threat_feeds": ["blocklistde21", "ciarmy", "shodan", "..."], "as": "...", "country": "..." },
  "sources": ["SANS ISC DShield"],
  "checked_at": "2026-12-25T09:14:00Z"
}
```
Scoring: `reports` adds up to +50, `attacks` up to +30; being on **≥ 3** threat feeds adds +60, **≥ 1** adds +40 (confidence caps at 100). `confidence ≥ 60 → malicious`, `≥ 20 → suspicious`, else `clean`. Non-IP types return `unknown` (ISC is IP-only). ISC often returns `count`/`attacks` as `null`, so threat-feed membership is the main signal — which is why it's weighted.

---

## Going live / upgrades

**AbuseIPDB (richer IP reputation).** Add an HTTP Request node:
- **URL:** `https://api.abuseipdb.com/api/v2/check`, **Query:** `ipAddress={{ $json.body.indicator }}`, `maxAgeInDays=90`
- **Header:** `Key` = your AbuseIPDB key (store it as an n8n **credential** or env var — never hard-code).
- Free key: <https://www.abuseipdb.com/account/api>.

**URL / hash indicators.** Add a URLhaus node (`POST https://urlhaus-api.abuse.ch/v1/url/`, body `url=...`). abuse.ch now requires a free account Auth-Key header.

**Output.** Append a Slack / email / "Respond to Webhook" node after *Build Verdict* to notify instead of just returning JSON.

## Test it
```bash
# arm the test webhook (click "Execute workflow" in n8n first), then:
curl -X POST "http://localhost:5678/webhook-test/ioc-enrichment" \
  -H "Content-Type: application/json" -d @../../sample-data/ioc-ip.json
```

## Why this matters
Enrichment + external API calls + conditional verdicts are the bread-and-butter of SOC automation. This is the smallest workflow that proves the pattern end to end.
