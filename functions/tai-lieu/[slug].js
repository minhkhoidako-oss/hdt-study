/* Cloudflare Pages Function: Canonical SSR Document Page (/tai-lieu/<slug>)
 * - Returns raw SEO-ready HTML (title, description, single canonical, OG 1200x630, JSON-LD, real H1 & links)
 * - Real HTTP 404 + noindex,nofollow for nonexistent slugs (zero soft 404)
 * - Real HTTP 503 + Retry-After when upstream fails with no valid cache (protects Google index)
 * - Automatic X-Robots-Tag: noindex, nofollow on Preview / Staging / localhost hosts
 */
import {
  loadCatalog,
  getRelatedDocs,
  slugifyVi,
  renderDocumentSsrHtml,
  renderDocumentErrorHtml,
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
  const normalizedSlug = slugifyVi(rawParam);

  // Load base tai-lieu.html template from static ASSETS
  const templateRes = await env.ASSETS.fetch(new Request(new URL('/tai-lieu.html', request.url)));
  if (!templateRes.ok) {
    return new Response('Template not found', { status: 500 });
  }
  const templateHtml = await templateRes.text();

  // If slug has uppercase/trailing slash/unnormalized form, 301 to normalized canonical slug
  if (!normalizedSlug) {
    const html404 = renderDocumentErrorHtml(
      templateHtml,
      404,
      'Không tìm thấy tài liệu',
      'Đường dẫn tài liệu không hợp lệ hoặc đã thay đổi. Hãy tìm trực tiếp trong kho tài liệu HDT Study.'
    );
    return new Response(html404, {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  if (rawParam !== normalizedSlug) {
    return new Response(null, {
      status: 301,
      headers: {
        'Location': `/tai-lieu/${encodeURIComponent(normalizedSlug)}`,
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
        ...previewRobotsHeaders(request.url)
      }
    });
  }

  const catalog = await loadCatalog();
  if (!catalog.ok) {
    // Upstream failure with zero cached data -> real HTTP 503 (never soft 404, never noindex on Production!)
    const html503 = renderDocumentErrorHtml(
      templateHtml,
      503,
      'Hệ thống đang tạm đồng bộ dữ liệu',
      'Nguồn dữ liệu tài liệu tạm thời gián đoạn. Vui lòng thử tải lại trang sau ít phút.',
      request.url
    );
    return new Response(html503, {
      status: 503,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Retry-After': '300',
        'Cache-Control': 'no-store',
        ...previewRobotsHeaders(request.url)
      }
    });
  }

  const doc = catalog.docs.find(d => d.slug === normalizedSlug);
  if (!doc) {
    const html404 = renderDocumentErrorHtml(
      templateHtml,
      404,
      'Không tìm thấy tài liệu',
      'Tài liệu bạn đang tìm không tồn tại hoặc đã được cập nhật đường dẫn. Hãy tìm kiếm trong kho tài liệu HDT Study.'
    );
    return new Response(html404, {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=120',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  const related = getRelatedDocs(catalog.docs, doc, 6);
  const ssrHtml = renderDocumentSsrHtml(templateHtml, doc, related, request.url);

  return new Response(ssrHtml, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': catalog.stale
        ? 'public, max-age=60, s-maxage=120'
        : 'public, max-age=120, s-maxage=600, stale-while-revalidate=3600',
      'X-HDT-Catalog-Source': catalog.source,
      ...previewRobotsHeaders(request.url)
    }
  });
}
