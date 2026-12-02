#!/usr/bin/env bash
# GovData API — Synchronous cURL Quickstart (10/10 LIVE Apify Actors — $2-$5 / 1k PPE)
#
# All requests run at 256 MB RAM, zero proxies, with a hard `maxTotalChargeUsd`
# spend cap enforced by Apify Pay-Per-Event billing.
#
# Usage:
#   export APIFY_API_TOKEN="apify_api_..."
#   ./examples/quickstart_curl.sh bodacc
#   ./examples/quickstart_curl.sh boamp
#   ./examples/quickstart_curl.sh sirene
#   ./examples/quickstart_curl.sh decp
#   ./examples/quickstart_curl.sh ademe
#   ./examples/quickstart_curl.sh rge
#   ./examples/quickstart_curl.sh euted
#   ./examples/quickstart_curl.sh ma
#   ./examples/quickstart_curl.sh dvf
#   ./examples/quickstart_curl.sh qualiopi

set -euo pipefail

TARGET="${1:-help}"

if [[ "${TARGET}" == "help" || "${TARGET}" == "-h" || "${TARGET}" == "--help" ]]; then
  cat <<'EOF'
GovData API — cURL Quickstart (https://govdata-api.com | https://apify.com/govdata-api)

Usage:
  export APIFY_API_TOKEN="apify_api_..."
  ./examples/quickstart_curl.sh <actor>

Available live actors (10/10 — all return JSON arrays synchronously, capped via maxTotalChargeUsd):
  bodacc    BODACC Insolvency & Legal Events Radar (5 Paris/IDF liquidations, cap $0.25)
  boamp     BOAMP Open Public Tenders (5 open IT/software RFPs, cap $0.25)
  sirene    SIRENE & RNE Company Enricher (bulk enrich 3 SIRENs/names, cap $0.25)
  decp      DECP Awarded Public Contracts & Renewals (5 IT contracts expiring <= 12m, cap $0.25)
  ademe     ADEME DPE Energy Leads F/G (5 recent F/G houses >= 90m2, cap $0.25)
  rge       ADEME RGE Contractors & Direct Emails (5 Paris RGE contractors, cap $0.25)
  euted     EU TED Public Tenders v3 (5 open FRA/DEU/BEL IT tenders, cap $0.25)
  ma        France M&A & SME Financials Screener (5 profitable SMEs, cap $0.25)
  dvf       France DVF Real Estate Sales & BDNB Intel (5 Paris 75011 sales, cap $0.25)
  qualiopi  France Qualiopi Training Centers (5 Paris Qualiopi orgs, cap $0.25)
EOF
  exit 0
fi

if [[ -z "${APIFY_API_TOKEN:-}" ]]; then
  echo "Error: APIFY_API_TOKEN is not set." >&2
  echo 'Run: export APIFY_API_TOKEN="apify_api_..."' >&2
  exit 1
fi

run_actor() {
  local actor_slug="$1"
  local max_charge_usd="$2"
  local payload="$3"

  curl -sS --fail-with-body -X POST \
    "https://api.apify.com/v2/acts/govdata-api~${actor_slug}/run-sync-get-dataset-items?memory=256&timeout=120&maxTotalChargeUsd=${max_charge_usd}" \
    -H "Authorization: Bearer ${APIFY_API_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "${payload}"
  echo
}

case "${TARGET}" in
  bodacc)
    run_actor "bodacc-fr-insolvency-radar" "0.25" '{
      "family": "collective",
      "departments": ["75", "92", "93", "94"],
      "daysBack": 14,
      "excludeClosures": true,
      "maxResults": 5
    }'
    ;;

  boamp)
    run_actor "boamp-fr-public-tenders" "0.25" '{
      "keywords": ["informatique", "logiciel", "cloud", "cybersécurité"],
      "marketTypes": ["SERVICES"],
      "noticeType": "APPEL_OFFRE",
      "onlyOpenTenders": true,
      "daysBack": 14,
      "maxResults": 5
    }'
    ;;

  sirene)
    run_actor "sirene-fr-company-enricher" "0.25" '{
      "queries": ["794598813", "Mistral AI", "552081317"]
    }'
    ;;

  decp)
    run_actor "decp-fr-awarded-contracts" "0.25" '{
      "cpvPrefix": "72",
      "minAmountEur": 50000,
      "minNotificationYear": 2022,
      "onlyExpiringWithinMonths": 12,
      "maxResults": 5
    }'
    ;;

  ademe)
    run_actor "ademe-fr-dpe-energy-leads" "0.25" '{
      "dpeGrades": ["F", "G"],
      "departments": ["75", "92"],
      "buildingType": "maison",
      "minSurfaceSqm": 90,
      "maxResults": 5
    }'
    ;;

  rge)
    run_actor "ademe-fr-rge-contractors" "0.25" '{
      "departments": ["75"],
      "onlyWithEmail": true,
      "deduplicateBySiret": true,
      "maxItems": 5
    }'
    ;;

  euted)
    run_actor "eu-ted-public-tenders" "0.25" '{
      "countries": ["FRA", "DEU", "BEL"],
      "cpvPrefixes": ["72", "48"],
      "publishedSinceDays": 14,
      "onlyOpenDeadlines": true,
      "maxItems": 5
    }'
    ;;

  ma)
    run_actor "fr-ma-transmission-financials" "0.25" '{
      "minRevenueEur": 1000000,
      "maxRevenueEur": 50000000,
      "minNetIncomeEur": 50000,
      "minFounderAge": 58,
      "departments": ["75", "92", "69"],
      "maxItems": 5
    }'
    ;;

  dvf)
    run_actor "fr-dvf-bdnb-property-intel" "0.25" '{
      "mode": "dvf",
      "postalCodes": ["75011"],
      "maxItems": 5
    }'
    ;;

  qualiopi)
    run_actor "fr-qualiopi-training-leads" "0.25" '{
      "departments": ["75"],
      "onlyQualiopiCertified": true,
      "maxItems": 5
    }'
    ;;

  *)
    echo "Unknown actor '${TARGET}'. Run '$0 --help' for supported targets." >&2
    exit 1
    ;;
esac
