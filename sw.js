/* ==========================================================================
   HDT Study V2.0 — SEO-Safe Versioned Service Worker
   - Precaches ONLY explicit static app shell + offline fallback.
   - STRICTLY bypasses POST/non-GET, cross-origin (Google Docs/Drive/Apps Script),
     /api/*, /sitemap.xml, /robots.txt, internal /_* paths, and PDFs.
   - Dynamic SSR routes (/tai-lieu*, /hoc-lieu*, /bai-viet*) are STRICTLY
     network-only when online (preserving 301/404/503/canonical/headers 100%)
     and fall back to /offline.html ONLY on genuine network failure.
   - Never caches non-200 error responses.
   ========================================================================== */

const CACHE_VERSION = 'hdt-study-shell-v13';
const CACHE_PREFIX = 'hdt-study-';
const OFFLINE_URL = '/offline.html';

const PRECACHE_HTML = [
  '/',
  '/index.html',
  '/tai-lieu-cua-toi.html',
  '/offline.html'
];

const PRECACHE_ASSETS = [
  '/styles.css',
  '/hdt-theme.js',
  '/hdt-core.js',
  '/hdt-library.js',
  '/hdt-smart.js',
  '/hdt-workspace.js',
  '/hdt-workspace.css',
  '/hdt-focus.js',
  '/hdt-focus.css',
  '/hdt-countdown.js',
  '/hdt-countdown.css',
  '/hdt-ecosystem.js',
  '/hdt-ecosystem.css',
  '/hdt-pwa.js',
  '/hdt-analytics.js',
  '/hdt-study-lockup-light.webp',
  '/hdt-study-lockup-dark.webp',
  '/hdt-exam-lockup-light.webp',
  '/hdt-exam-lockup-dark.webp',
  '/hdt-uni-lockup-light.png',
  '/hdt-uni-lockup-dark.png',
  '/hdt-logo-sm.png',
  '/hdt-icon-192.png',
  '/favicon.ico',
  '/favicon-16x16.png',
  '/favicon-32x32.png',
  '/apple-touch-icon.png',
  '/site.webmanifest'
];

const PRECACHE_URLS = PRECACHE_HTML.concat(PRECACHE_ASSETS);
const PRECACHE_HTML_SET = new Set(PRECACHE_HTML);
const PRECACHE_ASSET_SET = new Set(PRECACHE_ASSETS);

function isBypassPath(pathname) {
  const p = String(pathname || '');
  if (
    p === '/api' || p.startsWith('/api/') ||
    p.startsWith('/_') ||
    p === '/sitemap.xml' ||
    p === '/robots.txt' ||
    p === '/sw.js' ||
    /\.pdf$/i.test(p)
  ) {
    return true;
  }
  return false;
}

function isDynamicSsrRoute(pathname) {
  const p = String(pathname || '');
  return (
    p === '/tai-lieu' ||
    p === '/tai-lieu.html' ||
    p.startsWith('/tai-lieu/') ||
    p === '/hoc-lieu' ||
    p.startsWith('/hoc-lieu/') ||
    p === '/bai-viet' ||
    p === '/bai-viet.html' ||
    p.startsWith('/bai-viet/')
  );
}

function isCacheableResponse(response) {
  return Boolean(
    response &&
    response.ok &&
    response.status === 200 &&
    response.type === 'basic'
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      // Resilient precache: never cache non-200 responses, never break install on optional asset miss
      await Promise.allSettled(
        PRECACHE_URLS.map(async (url) => {
          try {
            const req = new Request(url, { cache: 'reload' });
            const res = await fetch(req);
            if (isCacheableResponse(res)) {
              await cache.put(url, res);
            }
          } catch (e) {
            // Skip unreachable optional resource during install
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  // 1. STRICT: Never intercept non-GET requests (POST, PUT, DELETE, etc.)
  if (!request || request.method !== 'GET') {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }

  // 2. STRICT: Never intercept non-http(s) or cross-origin requests
  //    (bypasses docs.google.com, drive.google.com, script.google.com, googleapis, etc.)
  if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.origin !== self.location.origin) {
    return;
  }

  const pathname = url.pathname;

  // 3. STRICT: Never intercept API, SEO control files, dev tools, SW itself, or PDFs
  if (isBypassPath(pathname)) {
    return;
  }

  // 4. STRICT: Dynamic SSR routes (/tai-lieu*, /hoc-lieu*, /bai-viet*)
  //    Network-only when online (100% preserves 301/404/503/canonical/headers);
  //    offline.html fallback ONLY on genuine network failure.
  if (isDynamicSsrRoute(pathname)) {
    const wantsHtml = request.mode === 'navigate' ||
      (request.headers.get('accept') || '').includes('text/html');
    if (!wantsHtml) {
      return;
    }
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_VERSION);
        const offlineRes = await cache.match(OFFLINE_URL);
        if (offlineRes) return offlineRes;
        return new Response('Đang ngoại tuyến. Vui lòng kiểm tra kết nối mạng.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
    );
    return;
  }

  // 5. HTML navigations (static app shell & other non-SSR pages):
  //    Network-First so UI updates propagate promptly; fallback to precached page or /offline.html.
  const isNavigation = request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');

  if (isNavigation) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (isCacheableResponse(response) && PRECACHE_HTML_SET.has(pathname)) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE_VERSION).then((cache) => cache.put(pathname, copy)).catch(() => {})
            );
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_VERSION);
          if (PRECACHE_HTML_SET.has(pathname)) {
            const exact = await cache.match(pathname);
            if (exact) return exact;
            if (pathname === '/') {
              const idx = await cache.match('/index.html');
              if (idx) return idx;
            }
          }
          const offlineRes = await cache.match(OFFLINE_URL);
          if (offlineRes) return offlineRes;
          return new Response('Đang ngoại tuyến. Vui lòng thử lại khi có mạng.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        })
    );
    return;
  }

  // 6. Precached static assets (CSS, JS, logo, SVG, webmanifest):
  //    Cache-First with background refresh (stale-while-revalidate).
  //    Never caches non-200 responses.
  if (PRECACHE_ASSET_SET.has(pathname)) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(pathname);
        const networkPromise = fetch(request)
          .then((response) => {
            if (isCacheableResponse(response)) {
              cache.put(pathname, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const fresh = await networkPromise;
        if (fresh) return fresh;
        return new Response('', { status: 504, statusText: 'Offline' });
      })
    );
    return;
  }

  // 7. All other same-origin requests: pass through to network without caching.
});
