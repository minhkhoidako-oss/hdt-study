/* Cloudflare Pages Function: Quality-First Programmatic SEO Landing Pages (/hoc-lieu/<slug>)
 * - Serves curated category landing pages (Grade, Subject, Exam, Subject+Grade, Type)
 * - Real HTTP 404 for unknown slugs or 0-document categories (zero thin/doorway pages)
 * - Automatic noindex,follow if category has < MIN_LANDING_DOCS (3) docs; index,follow on prod when >= 3
 * - Real HTTP 503 + Retry-After when upstream fails with no valid cache
 */
import {
  loadCatalog,
  buildProgrammaticLandings,
  renderLandingHtml,
  slugifyVi,
  previewRobotsHeaders
} from '../_lib/seo-engine.js';

export async function onRequestGet(context) {
  const { request, env, params } = context;
  let rawParam = '';
  try {
    rawParam = decodeURIComponent(String(params.slug || '')).trim();
  } catch {
    rawParam = '';
  }
  const slug = slugifyVi(rawParam);

  if (!slug) {
    return notFoundResponse(env, request);
  }
  if (rawParam !== slug) {
    return new Response(null, {
      status: 301,
      headers: {
        'Location': `/hoc-lieu/${encodeURIComponent(slug)}`,
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
        ...previewRobotsHeaders(request.url)
      }
    });
  }

  const catalog = await loadCatalog();
  if (!catalog.ok) {
    return new Response('Hệ thống đang tạm đồng bộ dữ liệu. Vui lòng thử lại sau.', {
      status: 503,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Retry-After': '300',
        'Cache-Control': 'no-store',
        ...previewRobotsHeaders(request.url)
      }
    });
  }

  const allLandings = buildProgrammaticLandings(catalog.docs);
  const landing = allLandings.find(l => l.slug === slug);

  // Never serve 0-document doorway pages!
  if (!landing || landing.count === 0) {
    return notFoundResponse(env, request);
  }

  const html = renderLandingHtml(landing, allLandings, request.url);
  const forceNoIndex = !landing.indexable;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': catalog.stale
        ? 'public, max-age=60, s-maxage=120'
        : 'public, max-age=180, s-maxage=600, stale-while-revalidate=3600',
      'X-HDT-Landing-Count': String(landing.count),
      ...previewRobotsHeaders(request.url, forceNoIndex)
    }
  });
}

async function notFoundResponse(env, request) {
  let body = '<h1>404 — Không tìm thấy danh mục học liệu</h1><p><a href="/danh-muc.html">Mở kho tài liệu HDT Study</a></p>';
  try {
    const res404 = await env.ASSETS.fetch(new Request(new URL('/404.html', request.url)));
    if (res404.ok) body = await res404.text();
  } catch {}
  return new Response(body, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=120',
      'X-Robots-Tag': 'noindex, nofollow'
    }
  });
}
