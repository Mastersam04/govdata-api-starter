#!/usr/bin/env node
/**
 * GovData API — Standalone Model Context Protocol (MCP) Server (stdio)
 *
 * Exposes 11 structured MCP tools covering 10 live official France & European Union
 * Government Open Data APIs:
 *   - Full batch & enriched execution via Apify Pay-Per-Event Actors when APIFY_TOKEN is set
 *   - Zero-key live Open Data preview mode (up to 5 items) on direct public endpoints when APIFY_TOKEN is omitted
 *
 * Independent publisher (Samuel Godran EI, SIREN 105299440, France) — not affiliated with any government agency.
 * Catalog: https://govdata-api.com | Apify Store: https://apify.com/govdata-api
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const USER_AGENT = 'govdata-api-mcp-server/1.1.0 (+https://govdata-api.com)';
const TOOL_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

const CATALOG = [
  {
    tool: 'sirene_search_companies',
    actor: 'govdata-api/sirene-fr-company-enricher',
    source: 'DINUM / INSEE SIRENE & INPI RNE',
    pricingPer1kUsd: 2.001,
    previewWithoutToken: true,
    storeUrl: 'https://apify.com/govdata-api/sirene-fr-company-enricher',
  },
  {
    tool: 'bodacc_search_insolvencies',
    actor: 'govdata-api/bodacc-fr-insolvency-radar',
    source: 'DILA / BODACC (51M+ legal filings)',
    pricingPer1kUsd: 3.001,
    previewWithoutToken: true,
    storeUrl: 'https://apify.com/govdata-api/bodacc-fr-insolvency-radar',
  },
  {
    tool: 'boamp_search_tenders',
    actor: 'govdata-api/boamp-fr-public-tenders',
    source: 'DILA / BOAMP (1.7M+ public tenders)',
    pricingPer1kUsd: 3.001,
    previewWithoutToken: true,
    storeUrl: 'https://apify.com/govdata-api/boamp-fr-public-tenders',
  },
  {
    tool: 'decp_search_contracts',
    actor: 'govdata-api/decp-fr-awarded-contracts',
    source: 'French Ministry of Economy DECP 2022+ (decp-2022-marches-valides)',
    pricingPer1kUsd: 4.001,
    previewWithoutToken: false,
    storeUrl: 'https://apify.com/govdata-api/decp-fr-awarded-contracts',
  },
  {
    tool: 'ademe_search_dpe_leads',
    actor: 'govdata-api/ademe-fr-dpe-energy-leads',
    source: 'ADEME DPE (dpe03existant)',
    pricingPer1kUsd: 3.001,
    previewWithoutToken: false,
    storeUrl: 'https://apify.com/govdata-api/ademe-fr-dpe-energy-leads',
  },
  {
    tool: 'ademe_search_rge_contractors',
    actor: 'govdata-api/ademe-fr-rge-contractors',
    source: 'ADEME RGE (156k+ certified energy contractors)',
    pricingPer1kUsd: 3.001,
    previewWithoutToken: true,
    storeUrl: 'https://apify.com/govdata-api/ademe-fr-rge-contractors',
  },
  {
    tool: 'eu_ted_search_tenders',
    actor: 'govdata-api/eu-ted-public-tenders',
    source: 'Publications Office of the EU (TED Search API v3)',
    pricingPer1kUsd: 2.501,
    previewWithoutToken: false,
    storeUrl: 'https://apify.com/govdata-api/eu-ted-public-tenders',
  },
  {
    tool: 'inpi_ma_screen_smes',
    actor: 'govdata-api/fr-ma-transmission-financials',
    source: 'INPI BCE (6.81M financials) + SIRENE/RNE director ages',
    pricingPer1kUsd: 5.002,
    previewWithoutToken: false,
    storeUrl: 'https://apify.com/govdata-api/fr-ma-transmission-financials',
  },
  {
    tool: 'dvf_bdnb_property_sales',
    actor: 'govdata-api/fr-dvf-bdnb-property-intel',
    source: 'DGFiP DVF Tabular + CSTB BDNB (~32M buildings)',
    pricingPer1kUsd: 3.001,
    previewWithoutToken: false,
    storeUrl: 'https://apify.com/govdata-api/fr-dvf-bdnb-property-intel',
  },
  {
    tool: 'qualiopi_search_training_centers',
    actor: 'govdata-api/fr-qualiopi-training-leads',
    source: 'Ministry of Labor DGEFP (156,996 training orgs)',
    pricingPer1kUsd: 3.001,
    previewWithoutToken: true,
    storeUrl: 'https://apify.com/govdata-api/fr-qualiopi-training-leads',
  },
];

function getApifyToken() {
  return (process.env.APIFY_TOKEN || process.env.APIFY_API_TOKEN || '').trim();
}

function jsonResponse(payload, isError = false) {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    ...(isError ? { isError: true } : {}),
  };
}

async function runApifyActor(actorSlug, input, maxChargeUsd = 1.0) {
  const token = getApifyToken();
  if (!token) {
    throw new Error('APIFY_TOKEN is not configured.');
  }
  const url = `https://api.apify.com/v2/acts/govdata-api~${actorSlug}/run-sync-get-dataset-items?memory=256&timeout=120&maxTotalChargeUsd=${encodeURIComponent(String(maxChargeUsd))}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': USER_AGENT,
    },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(125000),
  });
  if (!resp.ok) {
    const errBody = await resp.text().catch(() => '');
    throw new Error(`Apify Actor ${actorSlug} failed with HTTP ${resp.status}: ${errBody.slice(0, 300)}`);
  }
  const items = await resp.json();
  return {
    mode: 'apify_live',
    actor: `govdata-api/${actorSlug}`,
    count: Array.isArray(items) ? items.length : 0,
    items,
  };
}

function tokenRequiredResponse(actorSlug, summary) {
  return jsonResponse({
    mode: 'token_required',
    actor: `govdata-api/${actorSlug}`,
    message: `Set the APIFY_TOKEN environment variable (from https://console.apify.com -> Settings -> API & Integrations) to run ${actorSlug}. ${summary}`,
    storeUrl: `https://apify.com/govdata-api/${actorSlug}`,
    catalogUrl: 'https://govdata-api.com',
  });
}

async function fetchJson(url) {
  const resp = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(20000),
  });
  if (!resp.ok) {
    const snippet = await resp.text().catch(() => '');
    const err = new Error(`Upstream Open Data API HTTP ${resp.status}${snippet ? `: ${snippet.slice(0, 200)}` : ''}`);
    err.status = resp.status;
    throw err;
  }
  return resp.json();
}

function sanitizeOds(val) {
  return String(val ?? '').replace(/["\\]/g, '').trim();
}

function normalizeText(val) {
  return String(val ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function escapeLucenePhrase(val) {
  return String(val ?? '').replace(/([\\"])/g, '\\$1');
}

const ADEME_RGE_DOMAIN_AGG = 'https://data.ademe.fr/data-fair/api/v1/datasets/liste-des-entreprises-rge-2/values_agg?field=domaine&agg_size=100';
let cachedRgeDomains = null;
let cachedRgeDomainsAt = 0;

async function resolveRgeDomains(rawDomains) {
  if (!rawDomains.length) return { exactDomains: [], fallbackQueries: [] };
  const normalizedReqs = rawDomains.map(normalizeText).filter(Boolean);
  if (!normalizedReqs.length) return { exactDomains: [], fallbackQueries: [] };
  try {
    const now = Date.now();
    if (!cachedRgeDomains || now - cachedRgeDomainsAt > 3600000) {
      const agg = await fetchJson(ADEME_RGE_DOMAIN_AGG);
      cachedRgeDomains = (agg.aggs || []).map((a) => String(a.value || '').trim()).filter(Boolean);
      cachedRgeDomainsAt = now;
    }
    const exactSet = new Set();
    const fallbackQueries = [];
    for (const reqNorm of normalizedReqs) {
      const expandedTerms = [reqNorm];
      if (reqNorm === 'pac') expandedTerms.push('pompe a chaleur');
      if (reqNorm === 'pv' || reqNorm === 'solaire') expandedTerms.push('photovoltaique', 'solaire');
      if (reqNorm === 'ite' || reqNorm === 'iti') expandedTerms.push('isolation');
      let matched = false;
      for (const official of cachedRgeDomains) {
        const offNorm = normalizeText(official);
        if (expandedTerms.some((term) => offNorm.includes(term))) {
          exactSet.add(official);
          matched = true;
        }
      }
      if (!matched) fallbackQueries.push(reqNorm);
    }
    return { exactDomains: [...exactSet], fallbackQueries };
  } catch {
    return { exactDomains: [], fallbackQueries: normalizedReqs };
  }
}

async function searchSireneViaOpendatasoftFallback({ q, naf, dept, onlyActive, limit }) {
  const clauses = ['etablissementsiege="oui"'];
  if (onlyActive) clauses.push('etatadministratifunitelegale="Active"');
  if (naf) clauses.push(`activiteprincipaleunitelegale="${sanitizeOds(naf)}"`);
  if (dept) clauses.push(`startswith(codecommuneetablissement,"${sanitizeOds(dept)}")`);
  if (q) {
    const digits = q.replace(/\s+/g, '');
    if (/^\d{9}$/.test(digits)) {
      clauses.push(`siren="${digits}"`);
    } else if (/^\d{14}$/.test(digits)) {
      clauses.push(`siret="${digits}"`);
    } else {
      clauses.push(`search(denominationunitelegale,"${sanitizeOds(q)}")`);
    }
  }
  const u = `https://public.opendatasoft.com/api/explore/v2.1/catalog/datasets/economicref-france-sirene-v3/records?limit=${limit}&where=${encodeURIComponent(clauses.join(' AND '))}`;
  const d = await fetchJson(u);
  return (d.results || []).map((r) => {
    const personName = [r.prenom1unitelegale, r.nomunitelegale].filter(Boolean).join(' ').trim();
    const companyName = String(r.denominationunitelegale || r.denominationusuelle1unitelegale || personName || `SIREN ${r.siren || ''}`).trim();
    const comm = String(r.codecommuneetablissement || '');
    const depDerived = comm.startsWith('97') || comm.startsWith('98') ? comm.slice(0, 3) : comm.slice(0, 2);
    return {
      siren: r.siren || null,
      companyName,
      legalForm: r.categoriejuridiqueunitelegale || null,
      nafCode: r.activiteprincipaleunitelegale || null,
      category: r.categorieentreprise || null,
      diffusionStatus: r.statutdiffusionunitelegale || null,
      city: r.libellecommuneetablissement || null,
      postalCode: r.codepostaletablissement || null,
      department: depDerived || null,
      directorsCount: 0,
    };
  });
}

function normalizeDeptPadded(raw) {
  const cleaned = sanitizeOds(raw).replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  if (!cleaned) return '';
  if (cleaned === '02A') return '2A';
  if (cleaned === '02B') return '2B';
  if (/^[1-9]$/.test(cleaned)) return `0${cleaned}`;
  return cleaned;
}

function normalizeDeptBoamp(raw) {
  const padded = normalizeDeptPadded(raw);
  if (!padded) return '';
  if (/^0[1-9]$/.test(padded)) return padded.slice(1);
  return padded;
}

function normalizeNaf(raw) {
  const cleaned = String(raw ?? '').replace(/[^0-9A-Za-z.]/g, '').toUpperCase().trim();
  if (!cleaned) return '';
  if (/^\d{4}[A-Z]$/.test(cleaned)) return `${cleaned.slice(0, 2)}.${cleaned.slice(2)}`;
  return cleaned;
}

function isoDateDaysAgo(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

const server = new McpServer({
  name: 'govdata-api-mcp-server',
  version: '1.1.0',
});

// 0. Catalog discovery tool (zero token required)
server.tool(
  'list_govdata_actors',
  'List all 10 live France & EU Government Open Data tools, upstream public sources, Pay-Per-Event pricing, and whether zero-key preview mode is supported.',
  {},
  TOOL_ANNOTATIONS,
  async () => {
    return jsonResponse({
      publisher: 'govdata-api (Independent publisher — not affiliated with any government agency)',
      catalogUrl: 'https://govdata-api.com',
      mcpEndpoint: 'https://govdata-api.com/mcp',
      apifyProfileUrl: 'https://apify.com/govdata-api',
      apifyTokenConfigured: Boolean(getApifyToken()),
      actors: CATALOG,
    });
  },
);

// 1. SIRENE & RNE
server.tool(
  'sirene_search_companies',
  'Search or enrich French companies via official DINUM/INSEE SIRENE & INPI RNE (directors, NAF, headcount, latest financials, RGPD diffusion status). Runs full batch enrichment with APIFY_TOKEN, or live preview (max 5) without a token.',
  {
    queries: z.array(z.string()).optional().describe('Bulk list of SIRENs, SIRETs, or company names to enrich (full mode with APIFY_TOKEN).'),
    searchQuery: z.string().optional().describe('Free-text search query (company name, SIREN, or keyword).'),
    nafCode: z.string().optional().describe('French NAF/APE activity code (e.g. "62.01Z").'),
    department: z.string().optional().describe('2- or 3-digit French department code (e.g. "75", "69").'),
    onlyActive: z.boolean().default(true).describe('Return only active companies (etat_administratif = A).'),
    maxResults: z.number().int().min(1).max(2000).default(10).describe('Maximum results to return (capped at 5 in no-token preview mode).'),
    maxTotalChargeUsd: z.number().min(0.05).max(25).default(0.5).describe('Hard USD spend cap when calling Apify Actor.'),
  },
  TOOL_ANNOTATIONS,
  async (args) => {
    try {
      if (getApifyToken()) {
        const { maxTotalChargeUsd, ...actorInput } = args;
        return jsonResponse(await runApifyActor('sirene-fr-company-enricher', actorInput, maxTotalChargeUsd));
      }
      const maxPreview = Math.min(args.maxResults, 5);
      const naf = args.nafCode ? normalizeNaf(args.nafCode) : '';
      const dept = args.department ? normalizeDeptPadded(args.department) : '';
      const mapItem = (c) => ({
        siren: c.siren,
        companyName: c.nom_complet,
        legalForm: c.nature_juridique,
        nafCode: c.activite_principale,
        category: c.categorie_entreprise,
        diffusionStatus: c.statut_diffusion,
        city: c.siege?.libelle_commune || null,
        postalCode: c.siege?.code_postal || null,
        department: c.siege?.departement || null,
        directorsCount: Array.isArray(c.dirigeants) ? c.dirigeants.length : 0,
      });

      const bulkQueries = (args.queries || []).map((x) => x.trim()).filter(Boolean).slice(0, maxPreview);
      if (bulkQueries.length > 0 && !args.searchQuery) {
        const items = [];
        const seen = new Set();
        for (const qItem of bulkQueries) {
          const digitsOnly = qItem.replace(/\s+/g, '');
          const expectedSiren = /^\d{9}$/.test(digitsOnly)
            ? digitsOnly
            : /^\d{14}$/.test(digitsOnly)
              ? digitsOnly.slice(0, 9)
              : null;
          const params = new URLSearchParams({ q: qItem, per_page: '1' });
          if (naf) params.set('activite_principale', naf);
          if (dept) params.set('departement', dept);
          if (args.onlyActive) params.set('etat_administratif', 'A');
          try {
            const data = await fetchJson(`https://recherche-entreprises.api.gouv.fr/search?${params.toString()}`);
            const first = (data.results || [])[0];
            if (first && (!expectedSiren || String(first.siren ?? '').trim() === expectedSiren) && !seen.has(first.siren)) {
              seen.add(first.siren);
              items.push(mapItem(first));
            }
          } catch (err) {
            if (err && (err.status === 429 || err.status >= 500)) {
              const fb = await searchSireneViaOpendatasoftFallback({ q: qItem, naf, dept, onlyActive: args.onlyActive, limit: 1 });
              const first = fb[0];
              if (first && (!expectedSiren || String(first.siren ?? '').trim() === expectedSiren) && !seen.has(first.siren)) {
                seen.add(first.siren);
                items.push(first);
              }
            } else {
              throw err;
            }
          }
        }
        return jsonResponse({
          mode: 'free_preview',
          note: 'Set APIFY_TOKEN for bulk SIREN enrichment, full RNE director parsing, financial ratios, and up to 2,000 results ($2.001/1k).',
          count: items.length,
          items,
        });
      }

      const q = (args.searchQuery || '').trim();
      const effectiveQ = (!q && !naf && !dept) ? 'Mistral AI' : q;
      const params = new URLSearchParams();
      if (effectiveQ) params.set('q', effectiveQ);
      if (naf) params.set('activite_principale', naf);
      if (dept) params.set('departement', dept);
      if (args.onlyActive) params.set('etat_administratif', 'A');
      params.set('per_page', String(maxPreview));
      let items;
      try {
        const data = await fetchJson(`https://recherche-entreprises.api.gouv.fr/search?${params.toString()}`);
        items = (data.results || []).map(mapItem);
      } catch (err) {
        if (err && (err.status === 429 || err.status >= 500)) {
          items = await searchSireneViaOpendatasoftFallback({ q: effectiveQ, naf, dept, onlyActive: args.onlyActive, limit: maxPreview });
        } else {
          throw err;
        }
      }
      return jsonResponse({
        mode: 'free_preview',
        note: 'Set APIFY_TOKEN for bulk SIREN enrichment, full RNE director parsing, financial ratios, and up to 2,000 results ($2.001/1k).',
        count: items.length,
        items,
      });
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, true);
    }
  },
);

// 2. BODACC
server.tool(
  'bodacc_search_insolvencies',
  'Fetch French BODACC commercial court filings (insolvencies, liquidations, receiverships, sales, creations) with parsed liquidators and +2-month creditor claim deadlines (art. L.622-24). Supports live preview (max 5) without APIFY_TOKEN.',
  {
    family: z.enum(['collective', 'creation', 'vente', 'modification', 'radiation', 'all']).default('collective').describe('BODACC announcement family.'),
    departments: z.array(z.string()).optional().describe('French department codes (e.g. ["75", "92", "69"]).'),
    keywords: z.array(z.string()).optional().describe('Keywords to match in company name or notice text.'),
    daysBack: z.number().int().min(1).max(365).default(14).describe('Lookback window in days.'),
    excludeClosures: z.boolean().default(true).describe('Exclude already-closed liquidations (clôture).'),
    maxResults: z.number().int().min(1).max(5000).default(10).describe('Maximum filings to return (capped at 5 in no-token preview mode).'),
    maxTotalChargeUsd: z.number().min(0.05).max(25).default(0.5).describe('Hard USD spend cap when calling Apify Actor.'),
  },
  TOOL_ANNOTATIONS,
  async (args) => {
    try {
      if (getApifyToken()) {
        const { maxTotalChargeUsd, ...actorInput } = args;
        return jsonResponse(await runApifyActor('bodacc-fr-insolvency-radar', actorInput, maxTotalChargeUsd));
      }
      const limit = Math.min(args.maxResults, 5);
      const clauses = [`dateparution>="${isoDateDaysAgo(args.daysBack ?? 14)}"`];
      if (args.family && args.family !== 'all') {
        clauses.push(`familleavis="${sanitizeOds(args.family)}"`);
      }
      if (args.family === 'collective' && args.excludeClosures !== false) {
        clauses.push(`NOT search(jugement,"clôture")`);
      }
      const depts = (args.departments || []).map(normalizeDeptPadded).filter(Boolean);
      if (depts.length) {
        clauses.push(`numerodepartement IN (${depts.map((d) => `"${d}"`).join(',')})`);
      }
      const kws = (args.keywords || []).map(sanitizeOds).filter(Boolean);
      if (kws.length) {
        clauses.push(`(${kws.map((k) => `(search(commercant,"${k}") OR search(listepersonnes,"${k}") OR search(jugement,"${k}"))`).join(' OR ')})`);
      }
      const where = clauses.length ? `&where=${encodeURIComponent(clauses.join(' AND '))}` : '';
      const data = await fetchJson(`https://bodacc-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/annonces-commerciales/records?limit=${limit}&order_by=${encodeURIComponent('dateparution DESC, id ASC')}${where}`);
      const items = (data.results || []).map((r) => ({
        id: r.id,
        publicationDate: r.dateparution,
        family: r.familleavis_lib,
        companyName: r.commercant,
        department: r.numerodepartement,
        city: r.ville,
        court: r.tribunal,
        officialUrl: r.url_complete,
      }));
      return jsonResponse({
        mode: 'free_preview',
        note: 'Set APIFY_TOKEN for unwrapped JSON jugement/listepersonnes, parsed liquidators, statutory +2-month creditorClaimDeadline, and up to 5,000 results ($3.001/1k).',
        count: items.length,
        items,
      });
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, true);
    }
  },
);

// 3. BOAMP
server.tool(
  'boamp_search_tenders',
  'Search open French public procurement tenders (BOAMP) filtered by keywords, departments, and market types with daysRemaining countdown. Supports live preview (max 5) without APIFY_TOKEN.',
  {
    keywords: z.array(z.string()).optional().describe('Keywords to match in tender title/object (e.g. ["informatique", "cloud"]).'),
    departments: z.array(z.string()).optional().describe('French department codes.'),
    marketTypes: z.array(z.enum(['SERVICES', 'FOURNITURES', 'TRAVAUX'])).optional().describe('Public market types.'),
    onlyOpenTenders: z.boolean().default(true).describe('Keep only tenders whose submission deadline is in the future.'),
    noticeType: z.enum(['APPEL_OFFRE', 'ATTRIBUTION', 'ALL']).default('APPEL_OFFRE').describe('Notice type.'),
    daysBack: z.number().int().min(1).max(365).default(14).describe('Lookback window in days.'),
    maxResults: z.number().int().min(1).max(5000).default(10).describe('Maximum notices to return (capped at 5 in no-token preview mode).'),
    maxTotalChargeUsd: z.number().min(0.05).max(25).default(0.5).describe('Hard USD spend cap when calling Apify Actor.'),
  },
  TOOL_ANNOTATIONS,
  async (args) => {
    try {
      if (getApifyToken()) {
        const { maxTotalChargeUsd, ...actorInput } = args;
        return jsonResponse(await runApifyActor('boamp-fr-public-tenders', actorInput, maxTotalChargeUsd));
      }
      const limit = Math.min(args.maxResults, 5);
      const clauses = [`dateparution>="${isoDateDaysAgo(args.daysBack ?? 14)}"`];
      if (args.noticeType && args.noticeType !== 'ALL') {
        clauses.push(`nature="${sanitizeOds(args.noticeType)}"`);
      }
      if (args.onlyOpenTenders !== false && args.noticeType !== 'ATTRIBUTION') {
        clauses.push(`datelimitereponse>="${new Date().toISOString().slice(0, 10)}"`);
      }
      const depts = (args.departments || []).map(normalizeDeptBoamp).filter(Boolean);
      if (depts.length) {
        clauses.push(`(${depts.map((d) => `code_departement="${d}"`).join(' OR ')})`);
      }
      const mTypes = (args.marketTypes || []).map((m) => sanitizeOds(m).toUpperCase()).filter(Boolean);
      if (mTypes.length) {
        clauses.push(`(${mTypes.map((m) => `type_marche="${m}"`).join(' OR ')})`);
      }
      const kws = (args.keywords || []).map(sanitizeOds).filter(Boolean);
      if (kws.length) {
        clauses.push(`(${kws.map((k) => `(search(objet,"${k}") OR search(nomacheteur,"${k}") OR search(descripteur_libelle,"${k}"))`).join(' OR ')})`);
      }
      const where = clauses.length ? `&where=${encodeURIComponent(clauses.join(' AND '))}` : '';
      const data = await fetchJson(`https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records?limit=${limit}&order_by=${encodeURIComponent('dateparution DESC, idweb ASC')}${where}`);
      const items = (data.results || []).map((r) => ({
        idweb: r.idweb,
        title: r.objet,
        buyer: r.nomacheteur,
        publicationDate: r.dateparution,
        deadline: r.datelimitereponse,
        department: r.code_departement,
        url: r.url_avis,
      }));
      return jsonResponse({
        mode: 'free_preview',
        note: 'Set APIFY_TOKEN for full open-deadline filtering, computed daysRemaining, CPV parsing, and up to 5,000 results ($3.001/1k).',
        count: items.length,
        items,
      });
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, true);
    }
  },
);

// 4. DECP
server.tool(
  'decp_search_contracts',
  'Track awarded French public contracts (Ministry of Economy DECP 2022+ / decp-2022-marches-valides) with computed estimatedEndDate and daysUntilExpiration for 6-12 month pre-RFP renewal pipelines.',
  {
    cpvPrefix: z.string().optional().describe('CPV code prefix (e.g. "72" for IT services, "45" for construction).'),
    keywords: z.array(z.string()).optional().describe('Keywords in contract subject.'),
    departments: z.array(z.string()).optional().describe('French department codes.'),
    minAmountEur: z.number().int().min(0).default(50000).describe('Minimum contract value in EUR.'),
    minNotificationYear: z.number().int().min(2018).max(2030).default(2022).describe('Earliest notification year.'),
    onlyExpiringWithinMonths: z.number().int().min(0).max(48).default(12).describe('Filter contracts expiring within N months (0 disables).'),
    maxResults: z.number().int().min(1).max(5000).default(25).describe('Maximum contracts to return.'),
    maxTotalChargeUsd: z.number().min(0.05).max(25).default(1.0).describe('Hard USD spend cap when calling Apify Actor.'),
  },
  TOOL_ANNOTATIONS,
  async (args) => {
    try {
      if (!getApifyToken()) {
        return tokenRequiredResponse('decp-fr-awarded-contracts', 'Computes estimatedEndDate, daysUntilExpiration, and extracts incumbent winnerSiren1 ($4.001/1k).');
      }
      const { maxTotalChargeUsd, ...actorInput } = args;
      return jsonResponse(await runApifyActor('decp-fr-awarded-contracts', actorInput, maxTotalChargeUsd));
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, true);
    }
  },
);

// 5. ADEME DPE
server.tool(
  'ademe_search_dpe_leads',
  'Extract geocoded French ADEME DPE energy-audit records (F/G thermal sieves) filtered by department, postal code, building type, heating fuel, and floor area.',
  {
    dpeGrades: z.array(z.string()).default(['F', 'G']).describe('DPE energy labels to include.'),
    departments: z.array(z.string()).optional().describe('French department codes (e.g. ["75", "69"]).'),
    postalCodes: z.array(z.string()).optional().describe('Specific 5-digit French postal codes.'),
    buildingType: z.enum(['all', 'maison', 'appartement', 'immeuble']).default('all').describe('Building type filter.'),
    heatingFuel: z.string().optional().describe('Main heating fuel filter (e.g. "Fioul", "Gaz").'),
    minSurfaceSqm: z.number().int().min(0).default(0).describe('Minimum floor area in square meters.'),
    maxResults: z.number().int().min(1).max(5000).default(25).describe('Maximum DPE records to return.'),
    maxTotalChargeUsd: z.number().min(0.05).max(25).default(1.0).describe('Hard USD spend cap when calling Apify Actor.'),
  },
  TOOL_ANNOTATIONS,
  async (args) => {
    try {
      if (!getApifyToken()) {
        return tokenRequiredResponse('ademe-fr-dpe-energy-leads', 'Returns geocoded F/G thermal sieve records from ADEME dpe03existant ($3.001/1k).');
      }
      const { maxTotalChargeUsd, ...actorInput } = args;
      return jsonResponse(await runApifyActor('ademe-fr-dpe-energy-leads', actorInput, maxTotalChargeUsd));
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, true);
    }
  },
);

// 6. ADEME RGE
server.tool(
  'ademe_search_rge_contractors',
  'Find active ADEME RGE-certified French energy-renovation contractors (solar, heat pumps, insulation) with SIRET deduplication and 98.8% direct email/phone coverage. Supports live preview (max 5) without APIFY_TOKEN.',
  {
    departments: z.array(z.string()).optional().describe('French department codes (e.g. ["75", "69"]).'),
    domains: z.array(z.string()).optional().describe('RGE qualification domains.'),
    onlyWithEmail: z.boolean().default(true).describe('Keep only contractors with a direct email.'),
    onlyWithPhone: z.boolean().default(false).describe('Keep only contractors with a phone number.'),
    onlyActiveValid: z.boolean().default(true).describe('Keep only currently valid RGE certifications.'),
    deduplicateBySiret: z.boolean().default(true).describe('Merge multiple certifications per SIRET into one clean record.'),
    maxItems: z.number().int().min(1).max(5000).default(10).describe('Maximum contractors to return (capped at 5 in no-token preview mode).'),
    maxTotalChargeUsd: z.number().min(0.05).max(25).default(0.5).describe('Hard USD spend cap when calling Apify Actor.'),
  },
  TOOL_ANNOTATIONS,
  async (args) => {
    try {
      if (getApifyToken()) {
        const { maxTotalChargeUsd, ...actorInput } = args;
        return jsonResponse(await runApifyActor('ademe-fr-rge-contractors', actorInput, maxTotalChargeUsd));
      }
      const size = Math.min(args.maxItems, 5);
      const qsParts = [];
      const depts = (args.departments || []).map(normalizeDeptPadded).filter(Boolean);
      if (depts.length) {
        const prefixes = [...new Set(depts.map((d) => (d === '2A' || d === '2B' ? '20*' : `${d}*`)))];
        qsParts.push(prefixes.length === 1 ? `code_postal:${prefixes[0]}` : `code_postal:(${prefixes.join(' OR ')})`);
      }
      if (args.onlyWithEmail !== false) qsParts.push('email:*@*');
      if (args.onlyWithPhone) qsParts.push('_exists_:telephone');
      if (args.onlyActiveValid !== false) {
        qsParts.push(`lien_date_fin:[${new Date().toISOString().slice(0, 10)} TO *]`);
      }
      const rawDomains = (args.domains || []).map((d) => String(d || '').trim()).filter(Boolean);
      let qParam = '';
      if (rawDomains.length) {
        const { exactDomains, fallbackQueries } = await resolveRgeDomains(rawDomains);
        if (exactDomains.length) {
          qsParts.push(`(${exactDomains.map((dom) => `domaine:"${escapeLucenePhrase(dom)}"`).join(' OR ')})`);
        }
        if (fallbackQueries.length && !exactDomains.length) {
          qParam = `&q=${encodeURIComponent(fallbackQueries.join(' '))}`;
        }
      }
      const qsParam = qsParts.length ? `&qs=${encodeURIComponent(qsParts.join(' AND '))}` : '';
      const data = await fetchJson(`https://data.ademe.fr/data-fair/api/v1/datasets/liste-des-entreprises-rge-2/lines?size=${size}${qsParam}${qParam}`);
      const items = (data.results || []).map((r) => ({
        siret: r.siret,
        companyName: r.nom_entreprise,
        domain: r.domaine,
        city: r.commune,
        postalCode: r.code_postal,
        hasDirectEmail: Boolean(r.email),
        hasDirectPhone: Boolean(r.telephone),
        validUntil: r.lien_date_fin,
      }));
      return jsonResponse({
        mode: 'free_preview',
        note: 'Set APIFY_TOKEN for full direct emails/phones, SIRET deduplication, multi-department filtering, and up to 5,000 records ($3.001/1k).',
        count: items.length,
        items,
      });
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, true);
    }
  },
);

// 7. EU TED v3
server.tool(
  'eu_ted_search_tenders',
  'Search pan-European Union public procurement tenders across 27+ EU/EEA countries via official EU TED Search API v3 filtered by ISO3 countries, CPV prefixes, keywords, and open deadlines.',
  {
    countries: z.array(z.string()).default(['FRA', 'DEU', 'BEL']).describe('ISO3 country codes (e.g. ["FRA", "DEU", "ESP", "ITA"]).'),
    keywords: z.array(z.string()).optional().describe('Keywords to match in notice title or description.'),
    cpvPrefixes: z.array(z.string()).optional().describe('CPV prefixes (e.g. ["72", "48"] for IT & software).'),
    publishedSinceDays: z.number().int().min(1).max(365).default(14).describe('Lookback window in days.'),
    onlyOpenDeadlines: z.boolean().default(true).describe('Return only notices with open submission deadlines.'),
    maxItems: z.number().int().min(1).max(2000).default(25).describe('Maximum notices to return.'),
    maxTotalChargeUsd: z.number().min(0.05).max(25).default(1.0).describe('Hard USD spend cap when calling Apify Actor.'),
  },
  TOOL_ANNOTATIONS,
  async (args) => {
    try {
      if (!getApifyToken()) {
        return tokenRequiredResponse('eu-ted-public-tenders', 'Queries official EU TED Search API v3 across 27+ EU/EEA countries ($2.501/1k).');
      }
      const { maxTotalChargeUsd, ...actorInput } = args;
      return jsonResponse(await runApifyActor('eu-ted-public-tenders', actorInput, maxTotalChargeUsd));
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, true);
    }
  },
);

// 8. INPI M&A Financials + Founder Age
server.tool(
  'inpi_ma_screen_smes',
  'Screen off-market profitable French SMEs by joining 6.81M official INPI BCE financial filings (revenue, EBITDA, net income) with SIRENE/RNE director ages (e.g. 58+ succession radar).',
  {
    minRevenueEur: z.number().int().min(0).default(1000000).describe('Minimum annual revenue in EUR.'),
    maxRevenueEur: z.number().int().min(0).optional().describe('Maximum annual revenue in EUR.'),
    minNetIncomeEur: z.number().int().optional().describe('Minimum net income in EUR.'),
    minFounderAge: z.number().int().min(0).max(99).default(58).describe('Minimum principal director age.'),
    departments: z.array(z.string()).optional().describe('French department codes (e.g. ["75", "92", "69"]).'),
    nafPrefixes: z.array(z.string()).optional().describe('NAF code prefixes (e.g. ["62", "43"]).'),
    includeLargeEnterprises: z.boolean().default(false).describe('Include Large Enterprises (GE) in addition to PME/ETI.'),
    maxItems: z.number().int().min(1).max(500).default(25).describe('Maximum SMEs to return.'),
    maxTotalChargeUsd: z.number().min(0.05).max(25).default(1.5).describe('Hard USD spend cap when calling Apify Actor.'),
  },
  TOOL_ANNOTATIONS,
  async (args) => {
    try {
      if (!getApifyToken()) {
        return tokenRequiredResponse('fr-ma-transmission-financials', 'Dual-enriches 6.81M INPI BCE financial statements with SIRENE/RNE director ages ($5.002/1k).');
      }
      const { maxTotalChargeUsd, ...actorInput } = args;
      return jsonResponse(await runApifyActor('fr-ma-transmission-financials', actorInput, maxTotalChargeUsd));
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, true);
    }
  },
);

// 9. DVF & BDNB Property Intel
server.tool(
  'dvf_bdnb_property_sales',
  'Query official French DGFiP DVF notary real estate sales (EUR/m2, surface, rooms, full address) and CSTB BDNB building DPE/owner intelligence — reliable replacement for api.cquest.org/dvf.',
  {
    mode: z.enum(['dvf', 'bdnb', 'both']).default('dvf').describe('Data mode: dvf sales, bdnb buildings, or both.'),
    departmentCode: z.string().default('75').describe('French department code (e.g. "75", "69", "13").'),
    postalCodes: z.array(z.string()).optional().describe('5-digit postal codes (e.g. ["75011", "75015"]).'),
    propertyTypes: z.array(z.string()).optional().describe('Property types (e.g. ["Appartement", "Maison"]).'),
    minPriceEur: z.number().int().min(0).default(0).describe('Minimum sale price in EUR.'),
    maxPriceEur: z.number().int().min(0).default(0).describe('Maximum sale price in EUR (0 = no cap).'),
    minSurfaceM2: z.number().int().min(0).default(0).describe('Minimum built surface in m2.'),
    maxItems: z.number().int().min(1).max(3000).default(25).describe('Maximum records to return.'),
    maxTotalChargeUsd: z.number().min(0.05).max(25).default(1.0).describe('Hard USD spend cap when calling Apify Actor.'),
  },
  TOOL_ANNOTATIONS,
  async (args) => {
    try {
      if (!getApifyToken()) {
        return tokenRequiredResponse('fr-dvf-bdnb-property-intel', 'Queries DGFiP DVF Tabular notary sales (with pricePerSqmEur) & CSTB BDNB building intelligence ($3.001/1k).');
      }
      const { maxTotalChargeUsd, ...actorInput } = args;
      return jsonResponse(await runApifyActor('fr-dvf-bdnb-property-intel', actorInput, maxTotalChargeUsd));
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, true);
    }
  },
);

// 10. Qualiopi Training Centers
server.tool(
  'qualiopi_search_training_centers',
  'Search official French DGEFP Qualiopi-certified training centers (NDA, SIREN, Actions de Formation AF/BC/VAE/APP, trainee counts). Supports live preview (max 5) without APIFY_TOKEN.',
  {
    onlyQualiopiCertified: z.boolean().default(true).describe('Keep only Qualiopi-certified organizations.'),
    certificationTypes: z.array(z.enum(['AF', 'BC', 'VAE', 'APP'])).optional().describe('Qualiopi certification categories.'),
    departments: z.array(z.string()).optional().describe('French department codes (e.g. ["75", "92"]).'),
    keywords: z.array(z.string()).optional().describe('Keywords in organization name or specialties.'),
    minTrainees: z.number().int().min(0).default(0).describe('Minimum annual trainee count.'),
    maxItems: z.number().int().min(1).max(5000).default(10).describe('Maximum organizations to return (capped at 5 in no-token preview mode).'),
    maxTotalChargeUsd: z.number().min(0.05).max(25).default(0.5).describe('Hard USD spend cap when calling Apify Actor.'),
  },
  TOOL_ANNOTATIONS,
  async (args) => {
    try {
      if (getApifyToken()) {
        const { maxTotalChargeUsd, ...actorInput } = args;
        return jsonResponse(await runApifyActor('fr-qualiopi-training-leads', actorInput, maxTotalChargeUsd));
      }
      const limit = Math.min(args.maxItems, 5);
      const certMap = {
        AF: 'certifications_actionsdeformation',
        BC: 'certifications_bilansdecompetences',
        VAE: 'certifications_vae',
        APP: 'certifications_actionsdeformationparapprentissage',
      };
      const clauses = [];
      if (args.certificationTypes?.length) {
        clauses.push(`(${args.certificationTypes.map((c) => `${certMap[c]}="true"`).join(' OR ')})`);
      } else if (args.onlyQualiopiCertified) {
        clauses.push('certifications is not null');
      }
      const depts = (args.departments || []).map(normalizeDeptPadded).filter(Boolean);
      if (depts.length) {
        clauses.push(`(${depts.map((d) => `dep_code="${d}"`).join(' OR ')})`);
      }
      const kws = (args.keywords || []).map(sanitizeOds).filter(Boolean);
      if (kws.length) {
        clauses.push(`(${kws.map((k) => `(search(denomination,"${k}") OR search(toutes_specialites,"${k}"))`).join(' OR ')})`);
      }
      if (args.minTrainees > 0) {
        clauses.push(`informationsdeclarees_nbstagiaires>=${args.minTrainees}`);
      }
      const where = clauses.length ? `&where=${encodeURIComponent(clauses.join(' AND '))}` : '';
      const data = await fetchJson(`https://dgefp.opendatasoft.com/api/explore/v2.1/catalog/datasets/liste-publique-des-of-v2/records?limit=${limit}&order_by=${encodeURIComponent('informationsdeclarees_nbstagiaires DESC, numerodeclarationactivite ASC')}${where}`);
      const items = (data.results || []).map((r) => ({
        nda: r.numerodeclarationactivite,
        siren: r.siren,
        name: r.denomination,
        city: r.adressephysiqueorganismeformation_ville,
        postalCode: r.adressephysiqueorganismeformation_codepostal,
        department: r.dep_code,
        qualiopiAF: r.certifications_actionsdeformation,
        certifications: Array.isArray(r.certifications) ? r.certifications : [],
        traineesCount: r.informationsdeclarees_nbstagiaires,
      }));
      return jsonResponse({
        mode: 'free_preview',
        note: 'Set APIFY_TOKEN for full AF/BC/VAE/APP filtering, specialties, trainee filtering, and up to 5,000 results ($3.001/1k).',
        count: items.length,
        items,
      });
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, true);
    }
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('govdata-api-mcp-server running on stdio (11 tools registered)');
}

main().catch((err) => {
  console.error('Fatal MCP server error:', err);
  process.exit(1);
});
