#!/usr/bin/env python3
"""GovData API Quickstart — BODACC Insolvency Radar + SIRENE/RNE Company Enricher.

Chains two live Wave 1 Apify Actors from https://apify.com/govdata-api:
  1. govdata-api/bodacc-fr-insolvency-radar
  2. govdata-api/sirene-fr-company-enricher

Also includes an optional SIRENE discovery mode (--mode discovery).

Requirements:
    pip install apify-client

Usage:
    export APIFY_API_TOKEN="apify_api_..."
    python examples/quickstart_sirene_bodacc.py
    python examples/quickstart_sirene_bodacc.py --departments 75 92 --days-back 7 --max-results 10
    python examples/quickstart_sirene_bodacc.py --mode discovery --naf-code 62.01Z --department 75
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from decimal import Decimal
from pathlib import Path
from typing import Any

from apify_client import ApifyClient

BODACC_ACTOR = "govdata-api/bodacc-fr-insolvency-radar"
SIRENE_ACTOR = "govdata-api/sirene-fr-company-enricher"


def get_client() -> ApifyClient:
    """Initialize ApifyClient from the APIFY_API_TOKEN environment variable."""
    token = os.environ.get("APIFY_API_TOKEN", "").strip()
    if not token:
        print(
            "Error: APIFY_API_TOKEN environment variable is not set.\n"
            "Create a token in Apify Console -> Settings -> API & Integrations, then run:\n"
            '  export APIFY_API_TOKEN="apify_api_..."',
            file=sys.stderr,
        )
        sys.exit(1)
    return ApifyClient(token)


def extract_clean_siren(value: Any) -> str:
    """Return a 9-digit SIREN string or empty string if unavailable."""
    digits = re.sub(r"\D", "", str(value or ""))
    return digits if len(digits) == 9 else ""


def format_directors(directors: Any, limit: int = 3) -> str:
    """Format up to `limit` directors returned by SIRENE/RNE."""
    if not isinstance(directors, list):
        return ""
    formatted: list[str] = []
    for entry in directors[:limit]:
        if not isinstance(entry, dict):
            continue
        name = str(entry.get("name") or "").strip()
        role = str(entry.get("role") or "").strip()
        if name:
            formatted.append(f"{name} ({role})" if role else name)
    return ", ".join(formatted)


def run_bodacc_plus_sirene(
    client: ApifyClient,
    departments: list[str],
    days_back: int,
    max_results: int,
    max_charge_usd: Decimal,
) -> list[dict[str, Any]]:
    """Fetch recent BODACC collective proceedings and batch-enrich SIRENs via SIRENE/RNE."""
    # Schema-verified input fields from bodacc-fr-insolvency-radar/.actor/input_schema.json
    bodacc_input: dict[str, Any] = {
        "family": "collective",
        "keywords": [],
        "departments": departments,
        "daysBack": days_back,
        "excludeClosures": True,
        "maxResults": max_results,
    }

    print(f"[1/2] Calling {BODACC_ACTOR} (departments={departments}, daysBack={days_back}, maxResults={max_results})...")
    bodacc_run = client.actor(BODACC_ACTOR).call(
        run_input=bodacc_input,
        memory_mbytes=256,
        timeout_secs=120,
        max_total_charge_usd=max_charge_usd,
    )
    if not bodacc_run or not bodacc_run.get("defaultDatasetId"):
        raise RuntimeError("BODACC Actor run did not return a defaultDatasetId.")

    notices = list(client.dataset(bodacc_run["defaultDatasetId"]).iterate_items())
    print(f"      Retrieved {len(notices)} BODACC notices.")

    notices_by_siren: dict[str, dict[str, Any]] = {}
    unique_sirens: list[str] = []
    for notice in notices:
        siren = extract_clean_siren(notice.get("siren"))
        if siren and siren not in notices_by_siren:
            notices_by_siren[siren] = notice
            unique_sirens.append(siren)

    if not unique_sirens:
        print("      No valid 9-digit SIRENs found in BODACC results; skipping SIRENE enrichment.")
        return []

    # Schema-verified input fields from sirene-fr-company-enricher/.actor/input_schema.json
    sirene_input: dict[str, Any] = {
        "queries": unique_sirens,
    }

    print(f"[2/2] Enriching {len(unique_sirens)} unique SIRENs via {SIRENE_ACTOR}...")
    sirene_run = client.actor(SIRENE_ACTOR).call(
        run_input=sirene_input,
        memory_mbytes=256,
        timeout_secs=180,
        max_total_charge_usd=max_charge_usd,
    )
    if not sirene_run or not sirene_run.get("defaultDatasetId"):
        raise RuntimeError("SIRENE Actor run did not return a defaultDatasetId.")

    companies = list(client.dataset(sirene_run["defaultDatasetId"]).iterate_items())
    company_by_siren = {
        extract_clean_siren(co.get("siren")): co
        for co in companies
        if extract_clean_siren(co.get("siren"))
    }
    print(f"      Enriched {len(company_by_siren)} companies.")

    merged: list[dict[str, Any]] = []
    for siren, notice in notices_by_siren.items():
        company = company_by_siren.get(siren, {})
        merged.append(
            {
                "siren": siren,
                "companyName": company.get("companyName") or notice.get("companyName") or "",
                "departmentCode": notice.get("departmentCode") or company.get("department") or "",
                "city": company.get("city") or notice.get("city") or "",
                "nafCode": company.get("nafCode") or "",
                "companyCategory": company.get("companyCategory") or "",
                "headcountBand": company.get("headcountBand") or "",
                "latestFinancialYear": company.get("latestFinancialYear") or "",
                "latestRevenueEur": company.get("latestRevenueEur"),
                "latestNetIncomeEur": company.get("latestNetIncomeEur"),
                "diffusionStatus": company.get("diffusionStatus") or "",
                "directors": format_directors(company.get("directors")),
                "publicationDate": notice.get("publicationDate") or "",
                "court": notice.get("court") or "",
                "judgmentNature": notice.get("judgmentNature") or notice.get("noticeType") or "",
                "liquidatorOrAdministrator": notice.get("liquidatorOrAdministrator") or "",
                "creditorClaimDeadline": notice.get("creditorClaimDeadline") or "",
                "officialBodaccUrl": notice.get("officialUrl") or "",
                "annuaireUrl": company.get("annuaireUrl") or "",
            }
        )

    merged.sort(
        key=lambda row: row["latestRevenueEur"] if isinstance(row["latestRevenueEur"], (int, float)) else -1,
        reverse=True,
    )
    return merged


def run_sirene_discovery(
    client: ApifyClient,
    naf_code: str,
    department: str,
    max_results: int,
    max_charge_usd: Decimal,
) -> list[dict[str, Any]]:
    """Discover active French companies by NAF code and department via SIRENE/RNE."""
    # Schema-verified input fields from sirene-fr-company-enricher/.actor/input_schema.json
    sirene_input: dict[str, Any] = {
        "nafCode": naf_code,
        "department": department,
        "onlyActive": True,
        "maxResults": max_results,
    }

    print(f"[1/1] Calling {SIRENE_ACTOR} in discovery mode (nafCode={naf_code}, department={department}, maxResults={max_results})...")
    run = client.actor(SIRENE_ACTOR).call(
        run_input=sirene_input,
        memory_mbytes=256,
        timeout_secs=120,
        max_total_charge_usd=max_charge_usd,
    )
    if not run or not run.get("defaultDatasetId"):
        raise RuntimeError("SIRENE Actor run did not return a defaultDatasetId.")

    return list(client.dataset(run["defaultDatasetId"]).iterate_items())


def print_merged_summary(records: list[dict[str, Any]]) -> None:
    """Print a readable console summary of joined BODACC + SIRENE records."""
    if not records:
        print("\nNo records returned.")
        return

    print(f"\n=== Joined BODACC + SIRENE Results ({len(records)}) ===")
    for idx, row in enumerate(records, start=1):
        rev = (
            f"{row['latestRevenueEur']:,.0f} EUR ({row['latestFinancialYear'] or 'N/A'})"
            if isinstance(row.get("latestRevenueEur"), (int, float))
            else "N/A"
        )
        print(
            f"\n{idx}. {row['companyName']} (SIREN {row['siren']} | Dept {row['departmentCode']} | NAF {row['nafCode'] or 'N/A'})"
        )
        print(f"   Judgment : {row['judgmentNature']} — {row['court']} ({row['publicationDate']})")
        print(f"   Liquidator: {row['liquidatorOrAdministrator'] or 'See official notice'}")
        print(f"   Claim Due : {row['creditorClaimDeadline'] or 'N/A'} (art. L.622-24)")
        print(f"   Revenue  : {rev} | Directors: {row['directors'] or 'N/A'}")
        print(f"   Links    : {row['officialBodaccUrl']} | {row['annuaireUrl']}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="GovData API Python quickstart (BODACC Insolvency Radar + SIRENE/RNE Enricher)."
    )
    parser.add_argument(
        "--mode",
        choices=["insolvency-enrich", "discovery"],
        default="insolvency-enrich",
        help="Workflow mode: chain BODACC -> SIRENE (default) or run SIRENE discovery.",
    )
    parser.add_argument(
        "--departments",
        nargs="+",
        default=["75", "92", "69"],
        help="French department codes for BODACC mode (default: 75 92 69).",
    )
    parser.add_argument(
        "--days-back",
        type=int,
        default=7,
        help="Calendar days back for BODACC mode (default: 7).",
    )
    parser.add_argument(
        "--naf-code",
        default="62.01Z",
        help="Exact French NAF code for SIRENE discovery mode (default: 62.01Z).",
    )
    parser.add_argument(
        "--department",
        default="75",
        help="French department code for SIRENE discovery mode (default: 75).",
    )
    parser.add_argument(
        "--max-results",
        type=int,
        default=10,
        help="Maximum items to extract (default: 10).",
    )
    parser.add_argument(
        "--max-charge-usd",
        type=Decimal,
        default=Decimal("1.00"),
        help="Hard Apify Pay-Per-Event spend cap per Actor call in USD (default: 1.00).",
    )
    parser.add_argument(
        "--json-out",
        type=Path,
        default=None,
        help="Optional output path to save full JSON results.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    client = get_client()

    if args.mode == "insolvency-enrich":
        records = run_bodacc_plus_sirene(
            client=client,
            departments=args.departments,
            days_back=args.days_back,
            max_results=args.max_results,
            max_charge_usd=args.max_charge_usd,
        )
        print_merged_summary(records)
    else:
        records = run_sirene_discovery(
            client=client,
            naf_code=args.naf_code,
            department=args.department,
            max_results=args.max_results,
            max_charge_usd=args.max_charge_usd,
        )
        print(f"\n=== SIRENE Discovery Results ({len(records)}) ===")
        for idx, co in enumerate(records, start=1):
            print(
                f"{idx}. {co.get('companyName', '')} (SIREN {co.get('siren', '')}) — "
                f"NAF {co.get('nafCode', '')} | {co.get('city', '')} | RGPD {co.get('diffusionStatus', '')}"
            )

    if args.json_out:
        args.json_out.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\nSaved {len(records)} records to {args.json_out}")


if __name__ == "__main__":
    main()
