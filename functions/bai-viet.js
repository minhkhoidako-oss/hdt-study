/* Cloudflare Pages Function: SSR Metadata Enhancement for /bai-viet & /bai-viet.html
 * - When ?slug=<slug> matches a real article, injects raw HTML title, description, canonical, OG, Article JSON-LD, and H1
 * - When ?slug=<unknown> is requested, returns real HTTP 404 + noindex,nofollow
 * - When no slug is given, serves bai-viet.html listing cleanly with preview robots headers
 */
import {
  FALLBACK_ARTICLES,
  slugifyVi,
  renderArticleSsrHtml,
  previewRobotsHeaders
} from './_lib/seo-engine.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const rawSlug = (url.searchParams.get('slug') || '').trim();

  const templateRes = await env.ASSETS.fetch(new Request(new URL('/bai-viet.html', request.url)));
  if (!templateRes.ok) {
    return new Response('Template not found', { status: 500 });
  }
  const templateHtml = await templateRes.text();

  if (!rawSlug) {
    return new Response(templateHtml, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=180, s-maxage=600',
        ...previewRobotsHeaders(request.url)
      }
    });
  }

  const slug = slugifyVi(rawSlug);
  const article = FALLBACK_ARTICLES.find(a => a.slug === slug);
  if (!article) {
    let body404 = templateHtml
      .replace(/<title>[\s\S]*?<\/title>/i, () => '<title>Không tìm thấy bài viết | HDT Study</title>')
      .replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, () => '<meta name="robots" content="noindex,nofollow" />')
      .replace(/<link\s+rel="canonical"[^>]*>\s*/i, '')
      .replace(/<main id="articleApp"><\/main>/i, () => '<main id="articleApp"><section class="section"><div class="container"><div class="detail-card"><h1>Không tìm thấy bài viết</h1><p class="detail-desc">Bài viết bạn tìm kiếm không tồn tại hoặc đã được thay đổi đường dẫn.</p><div class="detail-action-row"><a class="btn btn-primary" href="/bai-viet.html">Xem tất cả bài viết →</a><a class="btn btn-secondary" href="/">Về trang chủ</a></div></div></div></section></main>');
    return new Response(body404, {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=120',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  const html = renderArticleSsrHtml(templateHtml, article, request.url);
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=180, s-maxage=600, stale-while-revalidate=3600',
      ...previewRobotsHeaders(request.url)
    }
  });
}
