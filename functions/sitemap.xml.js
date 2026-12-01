/* Cloudflare Pages Function: Dynamic Automatic Sitemap (/sitemap.xml)
 * - Auto-syncs every valid document from live Google Sheets CSV + qualifying programmatic landings + articles
 * - Edge-cached (s-maxage=600, stale-while-revalidate=3600) to protect Cloudflare Free Tier quota
 * - Resilience: keeps last valid XML snapshot or static fallback if upstream temporarily fails (NEVER serves empty sitemap!)
 */
import {
  loadCatalog,
  buildSitemapXml,
  FALLBACK_ARTICLES,
  previewRobotsHeaders
} from './_lib/seo-engine.js';

const LAST_GOOD_MAX_MS = 24 * 60 * 60 * 1000;
let lastGoodXml = '';
let lastGoodXmlTs = 0;
let lastGoodDocCount = 0;

export async function onRequestGet(context) {
  const { request } = context;

  // 1. Check Cloudflare Edge Cache first (when available on Cloudflare runtime)
  const edgeCache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
  const cacheKey = new Request(new URL('/sitemap.xml', request.url).toString(), { method: 'GET' });
  if (edgeCache) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) return cached;
  }

  // 2. Load catalog with built-in SWR & timeout protection
  const catalog = await loadCatalog();
  let xml = '';
  let source = catalog.source;
  let docCount = catalog.docs.length || 0;

  if (catalog.ok && catalog.docs.length) {
    const built = buildSitemapXml(catalog.docs, FALLBACK_ARTICLES);
    xml = built.xml;
    lastGoodXml = xml;
    lastGoodXmlTs = Date.now();
    lastGoodDocCount = catalog.docs.length;
  } else if (lastGoodXml && (Date.now() - lastGoodXmlTs) < LAST_GOOD_MAX_MS) {
    xml = lastGoodXml;
    docCount = lastGoodDocCount;
    source = 'last-good-xml';
  }

  if (!xml) {
    // Never return a truncated 9-URL static sitemap or empty 200 XML on cold outage;
    // return real HTTP 503 + Retry-After so crawlers retry without de-indexing!
    return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<!-- Temporary upstream error -->\n', {
      status: 503,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Retry-After': '300',
        'Cache-Control': 'no-store',
        ...previewRobotsHeaders(request.url)
      }
    });
  }

  const headers = {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': catalog.stale || source !== 'live'
      ? 'public, max-age=60, s-maxage=120'
      : 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600',
    'X-HDT-Sitemap-Source': source,
    'X-HDT-Doc-Count': String(docCount),
    ...previewRobotsHeaders(request.url)
  };

  const response = new Response(xml, { status: 200, headers });
  if (edgeCache && source === 'live') {
    context.waitUntil(edgeCache.put(cacheKey, response.clone()));
  }
  return response;
}
