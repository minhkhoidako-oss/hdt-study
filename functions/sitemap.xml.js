/* Cloudflare Pages Function: Dynamic Automatic Sitemap (/sitemap.xml)
 * - Auto-syncs every valid document from live Google Sheets CSV + qualifying programmatic landings + articles
 * - Supports both GET and HEAD consistently (exact same XML Content-Type & headers)
 * - Fast Edge caching (s-maxage=3600, stale-while-revalidate=86400) + 24h Edge stale backup to avoid 5s cold fetches
 * - 5-tier resilience: Edge fresh -> Live CSV -> In-memory 24h -> Edge 24h backup -> Full static sitemap.xml snapshot
 */
import {
  SITE_ORIGIN,
  loadCatalog,
  buildSitemapXml,
  FALLBACK_ARTICLES,
  previewRobotsHeaders
} from './_lib/seo-engine.js';

const CACHE_KEY_VERSION = 'v3-clean-paths';
const LAST_GOOD_MAX_MS = 24 * 60 * 60 * 1000;
let lastGoodXml = '';
let lastGoodXmlTs = 0;
let lastGoodDocCount = 0;

function isCurrentOriginSitemap(xmlText) {
  return Boolean(
    xmlText &&
    xmlText.includes('<urlset') &&
    xmlText.includes('</urlset>') &&
    xmlText.includes(`<loc>${SITE_ORIGIN}/</loc>`)
  );
}

export async function onRequestHead(context) {
  const res = await onRequestGet(context);
  return new Response(null, { status: res.status, headers: res.headers });
}

export async function onRequestGet(context) {
  const { request, env } = context;

  // 1. Check Cloudflare Edge Cache first (origin-isolated + versioned so old-domain cache never leaks!)
  const edgeCache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
  const freshUrl = new URL(`/sitemap.xml?__hdt_c=${CACHE_KEY_VERSION}`, request.url).toString();
  const staleUrl = new URL(`/sitemap.xml?__hdt_stale=${CACHE_KEY_VERSION}`, request.url).toString();
  const cacheKey = new Request(freshUrl, { method: 'GET' });
  const staleCacheKey = new Request(staleUrl, { method: 'GET' });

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
  } else if (isCurrentOriginSitemap(lastGoodXml) && (Date.now() - lastGoodXmlTs) < LAST_GOOD_MAX_MS) {
    xml = lastGoodXml;
    docCount = lastGoodDocCount;
    source = 'last-good-xml';
  } else if (edgeCache) {
    // 3. Recover last known good full XML from 24h Cloudflare Edge backup across cold isolates
    try {
      const edgeStale = await edgeCache.match(staleCacheKey);
      if (edgeStale && edgeStale.ok) {
        const staleXml = await edgeStale.text();
        if (isCurrentOriginSitemap(staleXml)) {
          xml = staleXml;
          docCount = Number(edgeStale.headers.get('X-HDT-Doc-Count') || 0);
          source = 'edge-stale-backup';
        }
      }
    } catch {}
  }

  // 4. Last-resort fallback: bundled static sitemap.xml snapshot (verified current Production origin!)
  if (!xml && env && env.ASSETS) {
    try {
      const staticRes = await env.ASSETS.fetch(new Request(new URL('/sitemap.xml', request.url)));
      if (staticRes.ok) {
        const staticXml = await staticRes.text();
        if (isCurrentOriginSitemap(staticXml)) {
          xml = staticXml;
          source = 'static-snapshot';
        }
      }
    } catch {}
  }

  if (!xml) {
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

  const isFresh = !catalog.stale && (source === 'live' || source === 'memory-cache');
  const headers = {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': isFresh
      ? 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
      : 'public, max-age=120, s-maxage=300',
    'X-HDT-Sitemap-Source': source,
    'X-HDT-Doc-Count': String(docCount),
    ...previewRobotsHeaders(request.url)
  };

  const response = new Response(xml, { status: 200, headers });
  if (edgeCache && isFresh) {
    context.waitUntil(edgeCache.put(cacheKey, response.clone()));
    const backupRes = new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
        'X-HDT-Doc-Count': String(docCount),
        ...previewRobotsHeaders(request.url)
      }
    });
    context.waitUntil(edgeCache.put(staleCacheKey, backupRes));
  }
  return response;
}
