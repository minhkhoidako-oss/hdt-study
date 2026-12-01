/* Cloudflare Pages Function: Backward-Compatible Redirect for /tai-lieu & /tai-lieu.html
 * - /tai-lieu?slug=<slug> (with or without UTM params) -> 301 Permanent Redirect to /tai-lieu/<slug>
 * - Zero redirect loops; strips tracking query parameters cleanly
 * - /tai-lieu (without slug) -> renders tai-lieu.html with noindex,follow so Google does not index empty shell
 */
import {
  slugifyVi,
  previewRobotsHeaders
} from './_lib/seo-engine.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const rawSlug = (url.searchParams.get('slug') || '').trim();

  if (rawSlug) {
    const cleanSlug = slugifyVi(rawSlug);
    if (cleanSlug) {
      const targetPath = `/tai-lieu/${encodeURIComponent(cleanSlug)}`;
      return new Response(null, {
        status: 301,
        headers: {
          'Location': targetPath,
          'Cache-Control': 'public, max-age=3600, s-maxage=86400',
          ...previewRobotsHeaders(request.url)
        }
      });
    }
  }

  // No slug provided: return shell with noindex,follow (never index empty detail template)
  const assetRes = await env.ASSETS.fetch(new Request(new URL('/tai-lieu.html', request.url)));
  let html = await assetRes.text();
  html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, '<meta name="robots" content="noindex,follow" />');
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=120',
      'X-Robots-Tag': 'noindex, follow'
    }
  });
}
