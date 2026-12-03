# GovData API — Standalone MCP Server & Developer Starter Kit (`govdata-api-starter`)

[![Official Catalog](https://img.shields.io/badge/Catalog-govdata--api.com-2563eb)](https://govdata-api.com)
[![Apify Store](https://img.shields.io/badge/Apify%20Store-10%2F10%20LIVE-00b894)](https://apify.com/govdata-api)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-com.govdata--api%2Fopen--data-7c3aed)](https://registry.modelcontextprotocol.io/v0.1/servers?search=com.govdata-api)
[![GovData API MCP connector](https://glama.ai/mcp/connectors/com.govdata-api/open-data/badges/score.svg)](https://glama.ai/mcp/connectors/com.govdata-api/open-data)
[![Serverdex MCP](https://img.shields.io/badge/Serverdex-MCP%20Server-0ea5e9)](https://serverdex.io/server/com-govdata-api-open-data)
[![mcptry](https://img.shields.io/badge/mcptry-Live%20Remote%20MCP-10b981)](https://mcptry.com/servers/com.govdata-api/open-data)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748b)](./LICENSE)

Standalone **Model Context Protocol (MCP) Server** (`mcp-server/index.js` + `Dockerfile`), **n8n workflow blueprints**, **Python (`apify-client`)**, and **cURL** templates for **[GovData API](https://govdata-api.com)** — **10 live (`HTTP 200`)** lightweight (`256 MB` RAM), zero-proxy, Pay-Per-Event Apify Actors (`$2–$5 / 1,000` records) wrapping official French and European government Open Data APIs.

- **Official Catalog & Docs:** https://govdata-api.com
- **Hosted Remote MCP Endpoint (Streamable HTTP, `v1.1.0`):** `https://govdata-api.com/mcp` (zero-key live preview on 5 registries + full batch runs across all 10 Actors with `Authorization: Bearer YOUR_APIFY_TOKEN`)
- **Official MCP Registry:** `com.govdata-api/open-data` ([Registry JSON](https://registry.modelcontextprotocol.io/v0.1/servers?search=com.govdata-api) · [Glama Remote Connector](https://glama.ai/mcp/connectors/com.govdata-api/open-data))
- **Apify Store Profile (`10/10` Live):** https://apify.com/govdata-api
- **Support & Custom Integrations:** [support@govdata-api.com](mailto:support@govdata-api.com)

---

## Quick Run — Standalone Local / Docker MCP Server (`v1.1.0`, 11 Tools)

This repository includes a self-contained Node.js stdio MCP server (`mcp-server/index.js`) with a root `Dockerfile` and `glama.json`. It exposes **11 typed MCP tools** (`list_govdata_actors` + 10 Open Data tools) and supports **two modes**:
- **Zero-key preview mode** (no `APIFY_TOKEN` required): instant catalog discovery + live public Open Data previews (up to 5 results) on SIRENE, BODACC, BOAMP, ADEME RGE, and Qualiopi.
- **Full Apify batch mode** (set `APIFY_TOKEN`): executes all 10 live Pay-Per-Event Apify Actors (dual INPI+SIRENE joins, DVF/BDNB, EU TED v3, DECP renewals, ADEME DPE F/G, parsed liquidators & deadlines, up to 5,000 records/run with `maxTotalChargeUsd` spend caps).

```bash
# Run locally via Node.js 20+
npm install
APIFY_TOKEN="apify_api_..." node mcp-server/index.js

# Or run via Docker
docker build -t govdata-api-mcp .
docker run -i --rm -e APIFY_TOKEN="apify_api_..." govdata-api-mcp
```

---

## Why Use GovData API Instead of Fragile Scrapers?

- **Zero proxies, zero headless Chrome, zero CAPTCHA**: direct queries against authoritative French & EU Open Data APIs.
- **Pre-parsed B2B intelligence**: unwraps nested stringified JSON (BODACC `jugement` & `listepersonnes`), extracts court-appointed liquidators, computes the statutory +2-month creditor claim deadline (`art. L.622-24`), computes DECP contract `estimatedEndDate` + `daysUntilExpiration`, cross-matches 6.8M INPI BCE financials with director ages (`58+` succession signal), replaces broken `api.cquest.org/dvf` with DGFiP Tabular + CSTB BDNB, and handles upstream rate limits automatically.
- **Transparent Pay-Per-Event billing (`$2.001–$5.002 / 1k`) with hard spend caps**: no mandatory monthly subscription; every REST, Python, and n8n call supports `maxTotalChargeUsd`.
- **Works everywhere**: native Apify MCP Server (Claude Desktop, Cursor, Windsurf, Antigravity), synchronous REST API (`run-sync-get-dataset-items`), n8n, Make.com, and Python/JS SDKs.

---

## All 10 Live Actors (`10/10` Live — `HTTP 200`) & Public Task Examples

| # | Actor (Apify Store) | Live Public Task Example | Official Government Source | Pay-Per-Event Pricing |
|---|---|---|---|---|
| 1 | **[BODACC Insolvency & Legal Events Radar](https://apify.com/govdata-api/bodacc-fr-insolvency-radar)** (`govdata-api/bodacc-fr-insolvency-radar`) | [Paris & IDF Liquidations](https://apify.com/govdata-api/bodacc-fr-insolvency-radar/examples/fr-bodacc-paris-idf-liquidations) | DILA / BODACC (51M+ filings) | `$0.001` start + `$0.003`/item (`$3.001 / 1k`) |
| 2 | **[BOAMP Open Public Tenders](https://apify.com/govdata-api/boamp-fr-public-tenders)** (`govdata-api/boamp-fr-public-tenders`) | [IT & Software Open Tenders](https://apify.com/govdata-api/boamp-fr-public-tenders/examples/fr-boamp-it-software-tenders) | DILA / BOAMP (1.7M+ notices) | `$0.001` start + `$0.003`/item (`$3.001 / 1k`) |
| 3 | **[SIRENE & RNE Company Enricher](https://apify.com/govdata-api/sirene-fr-company-enricher)** (`govdata-api/sirene-fr-company-enricher`) | [Paris Tech Companies](https://apify.com/govdata-api/sirene-fr-company-enricher/examples/fr-sirene-paris-tech-companies) | DINUM / INSEE SIRENE + INPI RNE | `$0.001` start + `$0.002`/item (`$2.001 / 1k`) |
| 4 | **[DECP Awarded Public Contracts & Renewals](https://apify.com/govdata-api/decp-fr-awarded-contracts)** (`govdata-api/decp-fr-awarded-contracts`) | [IT Contract Renewals](https://apify.com/govdata-api/decp-fr-awarded-contracts/examples/fr-decp-it-contract-renewals) | Ministry of Economy (DECP 2022+) | `$0.001` start + `$0.004`/item (`$4.001 / 1k`) |
| 5 | **[ADEME DPE Energy Audit Leads (F/G)](https://apify.com/govdata-api/ademe-fr-dpe-energy-leads)** (`govdata-api/ademe-fr-dpe-energy-leads`) | [Paris F/G Thermal Sieves](https://apify.com/govdata-api/ademe-fr-dpe-energy-leads/examples/fr-ademe-dpe-fg-paris-leads) | ADEME (`dpe03existant`) | `$0.001` start + `$0.003`/item (`$3.001 / 1k`) |
| 6 | **[ADEME RGE Contractors & Direct Emails](https://apify.com/govdata-api/ademe-fr-rge-contractors)** (`govdata-api/ademe-fr-rge-contractors`) | [RGE Installers Direct Emails](https://apify.com/govdata-api/ademe-fr-rge-contractors/examples/fr-ademe-rge-solar-heatpump-emails) | ADEME RGE (`liste-des-entreprises-rge-2`) | `$0.001` start + `$0.003`/item (`$3.001 / 1k`) |
| 7 | **[EU TED Public Tenders & European RFPs](https://apify.com/govdata-api/eu-ted-public-tenders)** (`govdata-api/eu-ted-public-tenders`) | [EU Open IT & Cloud Tenders](https://apify.com/govdata-api/eu-ted-public-tenders/examples/eu-ted-open-it-cloud-tenders) | Publications Office of the EU (TED Search API v3) | `$0.001` start + `$0.0025`/item (`$2.501 / 1k`) |
| 8 | **[France M&A & SME Financials Screener](https://apify.com/govdata-api/fr-ma-transmission-financials)** (`govdata-api/fr-ma-transmission-financials`) | [Profitable SMEs Founders 58+](https://apify.com/govdata-api/fr-ma-transmission-financials/examples/fr-ma-profitable-smes-founders-58-plus) | INPI BCE (6.81M filings) + SIRENE/RNE | `$0.002` start + `$0.005`/item (`$5.002 / 1k`) |
| 9 | **[France DVF Sales & BDNB Building API](https://apify.com/govdata-api/fr-dvf-bdnb-property-intel)** (`govdata-api/fr-dvf-bdnb-property-intel`) | [Paris DVF Sales (`cquest` alt.)](https://apify.com/govdata-api/fr-dvf-bdnb-property-intel/examples/fr-dvf-paris-property-sales-api) | DGFiP DVF Tabular + CSTB BDNB (~32M buildings) | `$0.001` start + `$0.003`/item (`$3.001 / 1k`) |
| 10 | **[France Qualiopi Training Centers & Leads](https://apify.com/govdata-api/fr-qualiopi-training-leads)** (`govdata-api/fr-qualiopi-training-leads`) | [Paris & Lyon Qualiopi Centers](https://apify.com/govdata-api/fr-qualiopi-training-leads/examples/fr-qualiopi-paris-training-centers) | Ministry of Labor DGEFP (`liste-publique-des-of-v2`) | `$0.001` start + `$0.003`/item (`$3.001 / 1k`) |

---

## Repository Structure

```text
govdata-api-starter/
├── mcp-server/
│   └── index.js                                                  # Standalone Node.js MCP Server (11 typed tools, @modelcontextprotocol/sdk)
├── Dockerfile                                                    # Reproducible Node 22 Alpine container for stdio MCP execution
├── glama.json                                                    # Glama MCP server manifest & maintainer verification
├── server.json                                                   # Official MCP Registry manifest (schema 2025-12-11, icons + remote URL)
├── package.json                                                  # Node.js package manifest (@modelcontextprotocol/sdk + zod)
├── package-lock.json                                             # Locked production dependency tree
├── requirements.txt                                              # Python quickstart dependency (apify-client)
├── README.md
├── LICENSE
├── examples/
│   ├── mcp-claude-cursor.json                                    # Alternative hosted Apify MCP stdio bridge config
│   ├── quickstart_sirene_bodacc.py                               # Python apify-client chain: BODACC -> SIRENE/RNE enrichment
│   ├── quickstart_curl.sh                                        # Schema-verified cURL commands for all 10 live Actors
│   └── sample-outputs/                                           # Real zero-key live JSON preview outputs (SIRENE, BODACC, BOAMP, ADEME RGE, Qualiopi)
└── n8n-workflows/
    ├── n8n-blueprint-01-bodacc-sirene-insolvency-radar.json      # BODACC + SIRENE -> Slack / Email digest
    ├── n8n-blueprint-02-decp-public-contract-renewals.json       # DECP 6–12m renewals + SIRENE -> Google Sheets / Notion
    └── n8n-blueprint-03-ademe-dpe-fg-renovation-leads.json       # ADEME DPE F/G (Oil/Gas >= 90m²) -> Airtable / CRM webhook
```

---

## 1. Claude Desktop, Cursor & Windsurf (MCP Setup in 30 Seconds)

### Option A — Standalone Local / Docker MCP Server (Included in `mcp-server/index.js`)

Works out-of-the-box in **zero-key preview mode** (no token required for `list_govdata_actors`, `sirene_search_companies`, `bodacc_search_insolvencies`, `boamp_search_tenders`, `ademe_search_rge_contractors`, and `qualiopi_search_training_centers`), and unlocks full batch enrichment & dual joins across all **11 tools** (`decp_search_contracts`, `ademe_search_dpe_leads`, `eu_ted_search_tenders`, `inpi_ma_screen_smes`, `dvf_bdnb_property_sales`) when `APIFY_TOKEN` is set:

```json
{
  "mcpServers": {
    "govdata-api": {
      "command": "node",
      "args": [
        "/absolute/path/to/govdata-api-starter/mcp-server/index.js"
      ],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

Or via the included `Dockerfile`:

```json
{
  "mcpServers": {
    "govdata-api": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "-e",
        "APIFY_TOKEN",
        "govdata-api-mcp"
      ],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

### Option B — Hosted Remote MCP (`https://govdata-api.com/mcp`, Streamable HTTP, No Local Runtime)

Registered in the Official MCP Registry (`com.govdata-api/open-data`) and indexed on [Glama Remote Connectors](https://glama.ai/mcp/connectors/com.govdata-api/open-data). Supports zero-key live previews (omit `headers`) or full Apify batch mode across all 10 Actors with `Authorization: Bearer YOUR_APIFY_API_TOKEN`:

```json
{
  "mcpServers": {
    "govdata-api": {
      "url": "https://govdata-api.com/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

### Option C — Hosted Apify MCP Server (Direct Actor Endpoint)

```json
{
  "mcpServers": {
    "govdata-api-apify": {
      "url": "https://mcp.apify.com/?actors=govdata-api/bodacc-fr-insolvency-radar,govdata-api/boamp-fr-public-tenders,govdata-api/sirene-fr-company-enricher,govdata-api/decp-fr-awarded-contracts,govdata-api/ademe-fr-dpe-energy-leads,govdata-api/ademe-fr-rge-contractors,govdata-api/eu-ted-public-tenders,govdata-api/fr-ma-transmission-financials,govdata-api/fr-dvf-bdnb-property-intel,govdata-api/fr-qualiopi-training-leads",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

### Where to paste the config

| Client | Config file path |
|---|---|
| **Claude Desktop (macOS)** | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| **Claude Desktop (Windows)** | `%APPDATA%\Claude\claude_desktop_config.json` |
| **Cursor** | `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global) |
| **Windsurf** | `~/.codeium/windsurf/mcp_config.json` |
| **Antigravity** | `~/.gemini/antigravity/mcp_config.json` |

### Example MCP Prompts

- **Distressed M&A & Creditor Recovery (`BODACC` -> `SIRENE`)**:
  > *"Find the 20 most recent French collective insolvency proceedings (`family: "collective"`, `excludeClosures: true`, `daysBack: 7`) in departments `75`, `92`, and `69`. Enrich their SIRENs via SIRENE/RNE and return a table sorted by `latestRevenueEur` with liquidator, `creditorClaimDeadline`, directors, and official BODACC URL."*
- **Pre-RFP IT Contract Renewals (`DECP` -> `SIRENE`)**:
  > *"Query DECP awarded IT contracts (`cpvPrefix: "72"`, `minAmountEur: 100000`, `onlyExpiringWithinMonths: 12`, `maxResults: 30`), keep contracts expiring in 180–372 days, enrich each `winnerSiren1` via SIRENE/RNE, and flag contracts with `bidsReceived` <= 2."*
- **Pan-European Open RFPs (`EU TED v3`)**:
  > *"Find open EU TED software/cloud tenders (`countries: ["FRA", "DEU", "BEL"]`, `cpvPrefixes: ["72", "48"]`, `onlyOpenDeadlines: true`, `publishedSinceDays: 7`, `maxItems: 25`)."*
- **Off-Market SME Succession Screening (`INPI BCE` + `SIRENE/RNE`)**:
  > *"Find profitable French SMEs in departments `75`, `92`, `69` (`minRevenueEur: 1000000`, `minNetIncomeEur: 50000`, `minFounderAge: 58`, `maxItems: 25`)."*

---

## 2. n8n Workflow Blueprints (3 Audited JSON Templates)

All three JSON files in [`n8n-workflows/`](./n8n-workflows/) are ready to import directly via **n8n -> Workflow -> Import from File** and include built-in `memory=256`, `timeout`, and `maxTotalChargeUsd` spend caps:

| Blueprint | Schedule | Actors Used | Destination |
|---|---|---|---|
| [`n8n-blueprint-01-bodacc-sirene-insolvency-radar.json`](./n8n-workflows/n8n-blueprint-01-bodacc-sirene-insolvency-radar.json) | Weekdays 08:00 `Europe/Paris` | `bodacc-fr-insolvency-radar` + `sirene-fr-company-enricher` | Slack channel digest & optional SMTP email |
| [`n8n-blueprint-02-decp-public-contract-renewals.json`](./n8n-workflows/n8n-blueprint-02-decp-public-contract-renewals.json) | Mondays 08:30 `Europe/Paris` | `decp-fr-awarded-contracts` + `sirene-fr-company-enricher` | Google Sheets upsert (`contractId`) & optional Notion DB |
| [`n8n-blueprint-03-ademe-dpe-fg-renovation-leads.json`](./n8n-workflows/n8n-blueprint-03-ademe-dpe-fg-renovation-leads.json) | Daily 07:30 `Europe/Paris` | `ademe-fr-dpe-energy-leads` | Airtable upsert (`dpeNumber`) & optional HOT-lead CRM webhook |

### n8n Quick Setup (n8n Cloud & Self-Hosted compatible)

1. Download or clone this repository and import any `.json` file from `n8n-workflows/` in n8n.
2. Create one native **Header Auth** credential in n8n (`Name: Authorization`, `Value: Bearer apify_api_...`) and attach it to the Apify HTTP Request nodes (plus your Slack / Google Sheets / Airtable credentials for your chosen blueprint — zero `$env` variables required).
3. Review the yellow overview sticky note (`How it works`, `Setup steps`, `Customization`) and per-stage section sticky notes inside each workflow to customize `departments`, `keywords`, `cpvPrefix`, or `maxTotalChargeUsd`.

---

## 3. Python Quickstart (`apify-client`)

Install the official client and run [`examples/quickstart_sirene_bodacc.py`](./examples/quickstart_sirene_bodacc.py):

```bash
pip install apify-client
export APIFY_API_TOKEN="apify_api_..."
python examples/quickstart_sirene_bodacc.py --departments 75 92 69 --days-back 7 --max-results 10
```

Minimal inline snippet (using schema-verified input fields and hard `Decimal` spend caps):

```python
import os
from decimal import Decimal
from apify_client import ApifyClient

client = ApifyClient(os.environ["APIFY_API_TOKEN"])

# 1. Fetch recent BODACC collective proceedings (excluding already-closed liquidations)
bodacc_run = client.actor("govdata-api/bodacc-fr-insolvency-radar").call(
    run_input={
        "family": "collective",
        "departments": ["75", "92"],
        "daysBack": 7,
        "excludeClosures": True,
        "maxResults": 10,
    },
    memory_mbytes=256,
    timeout_secs=120,
    max_total_charge_usd=Decimal("0.50"),
)
notices = list(client.dataset(bodacc_run["defaultDatasetId"]).iterate_items())

# 2. Batch-enrich unique 9-digit SIRENs via SIRENE & RNE
sirens = list({n["siren"] for n in notices if n.get("siren") and len(n["siren"]) == 9})
if sirens:
    sirene_run = client.actor("govdata-api/sirene-fr-company-enricher").call(
        run_input={"queries": sirens},
        memory_mbytes=256,
        timeout_secs=180,
        max_total_charge_usd=Decimal("0.50"),
    )
    companies = list(client.dataset(sirene_run["defaultDatasetId"]).iterate_items())
    print(f"Enriched {len(companies)} companies from {len(notices)} BODACC notices.")
```

---

## 4. cURL Quickstart (Synchronous REST API)

Run [`examples/quickstart_curl.sh`](./examples/quickstart_curl.sh) for any of the **10 live Actors** (`bodacc`, `boamp`, `sirene`, `decp`, `ademe`, `rge`, `euted`, `ma`, `dvf`, `qualiopi`):

```bash
export APIFY_API_TOKEN="apify_api_..."
chmod +x examples/quickstart_curl.sh
./examples/quickstart_curl.sh decp
```

Direct copy-paste cURL example (DECP IT contracts expiring within 12 months, capped at `$0.25` USD):

```bash
curl -sS --fail-with-body -X POST \
  "https://api.apify.com/v2/acts/govdata-api~decp-fr-awarded-contracts/run-sync-get-dataset-items?memory=256&timeout=120&maxTotalChargeUsd=0.25" \
  -H "Authorization: Bearer ${APIFY_API_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "cpvPrefix": "72",
    "minAmountEur": 50000,
    "minNotificationYear": 2022,
    "onlyExpiringWithinMonths": 12,
    "maxResults": 5
  }'
```

---

## Verified Input Schema Quick Reference (All 10 Live Actors)

Every parameter name below matches each Actor's `.actor/input_schema.json`:

| Actor | Verified Input Properties |
|---|---|
| `govdata-api/bodacc-fr-insolvency-radar` | `family` (`"collective" \| "creation" \| "vente" \| "modification" \| "radiation" \| "all"`), `keywords` (`string[]`), `departments` (`string[]`), `daysBack` (`1–365`), `excludeClosures` (`boolean`), `maxResults` (`1–5000`) |
| `govdata-api/boamp-fr-public-tenders` | `keywords` (`string[]`), `departments` (`string[]`), `marketTypes` (`["SERVICES" \| "FOURNITURES" \| "TRAVAUX"]`), `onlyOpenTenders` (`boolean`), `noticeType` (`"APPEL_OFFRE" \| "ATTRIBUTION" \| "ALL"`), `daysBack` (`1–365`), `maxResults` (`1–5000`) |
| `govdata-api/sirene-fr-company-enricher` | `queries` (`string[]` bulk mode), `searchQuery` (`string`), `nafCode` (`string`), `department` (`string`), `onlyActive` (`boolean`), `onlySoleProprietors` (`boolean`), `onlyRge` (`boolean`), `onlyQualiopi` (`boolean`), `maxResults` (`1–2000`) |
| `govdata-api/decp-fr-awarded-contracts` | `keywords` (`string[]`), `cpvPrefix` (`string`), `departments` (`string[]`), `minAmountEur` (`integer`), `minNotificationYear` (`2018–2030`), `onlyExpiringWithinMonths` (`0–48`), `maxResults` (`1–5000`) |
| `govdata-api/ademe-fr-dpe-energy-leads` | `dpeGrades` (`string[]`, default `["F", "G"]`), `departments` (`string[]`), `postalCodes` (`string[]`), `buildingType` (`"all" \| "maison" \| "appartement" \| "immeuble"`), `heatingFuel` (`string`), `minSurfaceSqm` (`integer`), `maxResults` (`1–5000`) |
| `govdata-api/ademe-fr-rge-contractors` | `departments` (`string[]`), `domains` (`string[]`), `onlyWithEmail` (`boolean`), `onlyWithPhone` (`boolean`), `onlyActiveValid` (`boolean`), `deduplicateBySiret` (`boolean`), `maxItems` (`1–5000`) |
| `govdata-api/eu-ted-public-tenders` | `countries` (`string[]` ISO3 e.g. `["FRA","DEU","BEL"]`), `keywords` (`string[]`), `cpvPrefixes` (`string[]`), `publishedSinceDays` (`1–365`), `onlyOpenDeadlines` (`boolean`), `maxItems` (`1–2000`) |
| `govdata-api/fr-ma-transmission-financials` | `minRevenueEur` (`integer`), `maxRevenueEur` (`integer`), `minNetIncomeEur` (`integer`), `minFounderAge` (`0–99`), `departments` (`string[]`), `nafPrefixes` (`string[]`), `includeLargeEnterprises` (`boolean`), `maxItems` (`1–500`) |
| `govdata-api/fr-dvf-bdnb-property-intel` | `mode` (`"dvf" \| "bdnb" \| "both"`), `departmentCode` (`string`), `postalCodes` (`string[]`), `propertyTypes` (`string[]`), `minPriceEur` (`integer`), `maxPriceEur` (`integer`), `minSurfaceM2` (`integer`), `maxItems` (`1–3000`) |
| `govdata-api/fr-qualiopi-training-leads` | `onlyQualiopiCertified` (`boolean`), `certificationTypes` (`string[]` e.g. `["AF","BC","VAE","APP"]`), `departments` (`string[]`), `keywords` (`string[]`), `minTrainees` (`integer`), `maxItems` (`1–5000`) |

---

## Legal Disclaimer, Open Data Reuse & Licensing

### Independent Publisher Notice

**GovData API** (`https://govdata-api.com` / `https://apify.com/govdata-api`) is an **independent software and API wrapper service** published by **Samuel Godran EI** (SIREN `105299440`, France). It is **not affiliated with, endorsed by, sponsored by, or officially connected to** any French ministry, administrative authority (DILA, INSEE, INPI, DINUM, ADEME, DGFiP, CSTB, DGEFP), or European Union institution.

### Upstream Open Data Reuse Licenses

All underlying public records are queried live from official public Open Data APIs under their respective statutory reuse licenses:

- **French Public Open Data APIs** (BODACC, BOAMP, SIRENE/RNE, DECP 2022+, ADEME DPE & RGE, DGFiP DVF, CSTB BDNB, DGEFP Qualiopi): reused under **[Licence Ouverte / Open Licence 2.0 (Etalab)](https://www.etalab.gouv.fr/licence-ouverte-open-licence/)**.
- **European Union Procurement Data (EU TED v3)**: reused under **[European Commission Decision 2011/833/EU](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32011D0833)** (Publications Office of the European Union).

Users are solely responsible for complying with **GDPR** and applicable local regulations when storing or processing retrieved records (including honoring INSEE RGPD diffusion flags such as `diffusionStatus` and `commercialOptOut` returned by `sirene-fr-company-enricher`).

### Starter Kit License

All starter scripts, MCP configuration templates, and n8n workflow blueprints in this repository are released under the **MIT License** — see [`LICENSE`](./LICENSE).

---

## Support

- **Catalog & Actor Documentation:** https://govdata-api.com
- **Apify Store:** https://apify.com/govdata-api
- **Email:** [support@govdata-api.com](mailto:support@govdata-api.com)
