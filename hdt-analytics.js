/* ==========================================================================
   HDT Study — Privacy-First Google Analytics 4 Module (G-3VEN02BYCP)
   - Production-only activation: https://tailieu.hdt.io.vn/
   - Default OFF: zero GA4 script or network requests before valid consent.
   - Minor protection: requires user >= 16 years old or parental consent.
   - Easy decline & instant withdrawal (clears GA cookies + disables tag).
   - No Google Signals, no ad personalization, no remarketing, no User-ID.
   - Strict 6-event allowlist + URL, referrer & parameter PII sanitization.
   ========================================================================== */
(function (global, doc) {
  'use strict';

  if (!global || !doc) return;
  if (global.__HDT_ANALYTICS_INITIALIZED__) return;
  global.__HDT_ANALYTICS_INITIALIZED__ = true;

  var MEASUREMENT_ID = 'G-3VEN02BYCP';
  var PROD_HOST = 'tailieu.hdt.io.vn';
  var COOKIE_DOMAIN = 'hdt.io.vn';
  var CONSENT_KEY = 'hdt_analytics_consent_v1';
  var CONSENT_VERSION = 1;

  var ALLOWED_EVENTS = {
    page_view: true,
    document_view: true,
    document_download: true,
    ecosystem_click: true,
    course_cta_click: true,
    donate_click: true
  };

  var EVENT_PARAM_ALLOWLIST = {
    page_view: ['page_location', 'page_path', 'page_title', 'page_referrer'],
    document_view: ['doc_slug', 'subject', 'grade', 'doc_type', 'exam_code', 'page_path'],
    document_download: ['doc_slug', 'subject', 'grade', 'doc_type', 'format', 'placement'],
    ecosystem_click: ['target_product', 'placement'],
    course_cta_click: ['placement', 'channel'],
    donate_click: ['placement', 'action']
  };

  var FORBIDDEN_KEY_RE = /(email|phone|sdt|name|user_?id|uid|token|secret|pass|query|search|keyword|url|href|link|drive|file|download_?url|message|note|content|cookie|ip)/i;
  var PII_EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
  var PII_PHONE_RE = /(?:\+?84|0)\d{8,10}|\b\d{9,12}\b/;
  var PRIVATE_URL_RE = /(?:drive\.google\.com|docs\.google\.com|script\.google\.com|accounts\.google\.com|mail\.google\.com|zalo\.me|[?&](?:q|s|search|query|keyword|token|key|auth|code|email|phone|sdt)=)/i;
  var PRIVATE_HOSTS = {
    'docs.google.com': true,
    'drive.google.com': true,
    'script.google.com': true,
    'accounts.google.com': true,
    'mail.google.com': true,
    'zalo.me': true
  };

  var gtagInjected = false;
  var gtagConfigured = false;
  var pageViewSent = false;
  var viewedDocs = Object.create(null);
  var recentEventTimestamps = Object.create(null);
  var bannerEl = null;
  var prefsModalEl = null;

  // Hard-disable GA by default until valid consent is verified on Production.
  global['ga-disable-' + MEASUREMENT_ID] = true;

  function isProductionHost() {
    try {
      var loc = global.location;
      if (!loc) return false;
      return String(loc.protocol || '').toLowerCase() === 'https:' &&
        String(loc.hostname || '').toLowerCase() === PROD_HOST;
    } catch (e) {
      return false;
    }
  }

  function readConsent() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(CONSENT_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.status !== 'granted' && parsed.status !== 'denied') return null;
      return {
        status: parsed.status,
        ageConfirmed: parsed.ageConfirmed === true,
        updatedAt: Number(parsed.updatedAt) || 0,
        version: Number(parsed.version) || CONSENT_VERSION
      };
    } catch (e) {
      return null;
    }
  }

  function writeConsent(status, ageConfirmed) {
    var record = {
      status: status === 'granted' && ageConfirmed === true ? 'granted' : 'denied',
      ageConfirmed: status === 'granted' && ageConfirmed === true,
      updatedAt: Date.now(),
      version: CONSENT_VERSION
    };
    try {
      if (global.localStorage) {
        global.localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
      }
    } catch (e) {
      // Ignore storage quota / private mode errors
    }
    return record;
  }

  function hasValidConsent() {
    var c = readConsent();
    return Boolean(c && c.status === 'granted' && c.ageConfirmed === true);
  }

  function clearGaCookies() {
    try {
      var rawCookies = String(doc.cookie || '');
      if (!rawCookies) return;
      var parts = rawCookies.split(';');
      var host = String((global.location && global.location.hostname) || '').toLowerCase();
      var domains = [''];
      if (host) domains.push(host, '.' + host);
      if (host === PROD_HOST || host.slice(-('.' + COOKIE_DOMAIN).length) === '.' + COOKIE_DOMAIN) {
        domains.push(COOKIE_DOMAIN, '.' + COOKIE_DOMAIN);
      }
      var expired = 'Thu, 01 Jan 1970 00:00:00 GMT';
      for (var i = 0; i < parts.length; i++) {
        var eq = parts[i].indexOf('=');
        var name = (eq > -1 ? parts[i].slice(0, eq) : parts[i]).trim();
        if (!/^(_ga|_gid|_gat)(_|$)/i.test(name)) continue;
        for (var d = 0; d < domains.length; d++) {
          var domAttr = domains[d] ? '; domain=' + domains[d] : '';
          doc.cookie = name + '=; expires=' + expired + '; path=/' + domAttr + '; SameSite=Lax';
        }
      }
    } catch (e) {
      // Ignore cookie errors
    }
  }

  function sanitizePath(rawPath) {
    var p = String(rawPath || '/').split('?')[0].split('#')[0];
    p = p.replace(/\/{2,}/g, '/').trim();
    if (!p || p.charAt(0) !== '/') p = '/' + p;
    if (PII_EMAIL_RE.test(p) || PII_PHONE_RE.test(p)) return '/';
    return p.slice(0, 120);
  }

  function sanitizeUrl(rawUrl) {
    if (!rawUrl) return '';
    try {
      var u = new URL(String(rawUrl), global.location && global.location.origin ? global.location.origin : 'https://' + PROD_HOST);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
      var host = String(u.hostname || '').toLowerCase();
      if (!host || PRIVATE_HOSTS[host]) return '';
      return u.origin + sanitizePath(u.pathname);
    } catch (e) {
      return '';
    }
  }

  function sanitizeTitle(rawTitle) {
    var t = String(rawTitle || '').replace(/\s+/g, ' ').trim();
    if (!t) return 'HDT Study';
    t = t.replace(PII_EMAIL_RE, '[redacted]').replace(PII_PHONE_RE, '[redacted]');
    return t.slice(0, 100);
  }

  function sanitizeScalar(val) {
    if (typeof val === 'number' && isFinite(val)) return val;
    if (typeof val === 'boolean') return val;
    if (typeof val !== 'string') return '';
    var s = val.replace(/\s+/g, ' ').trim();
    if (!s) return '';
    if (PII_EMAIL_RE.test(s) || PII_PHONE_RE.test(s) || PRIVATE_URL_RE.test(s)) return '';
    return s.slice(0, 80);
  }

  function sanitizeParams(eventName, rawParams) {
    var allowedKeys = EVENT_PARAM_ALLOWLIST[eventName];
    if (!allowedKeys) return {};
    var out = {};
    var src = rawParams && typeof rawParams === 'object' ? rawParams : {};
    for (var i = 0; i < allowedKeys.length; i++) {
      var k = allowedKeys[i];
      if (!Object.prototype.hasOwnProperty.call(src, k)) continue;
      if (k === 'page_location' || k === 'page_referrer') {
        var cleanUrl = sanitizeUrl(src[k]);
        if (cleanUrl) out[k] = cleanUrl;
        continue;
      }
      if (k === 'page_path') {
        out[k] = sanitizePath(src[k]);
        continue;
      }
      if (k === 'page_title') {
        out[k] = sanitizeTitle(src[k]);
        continue;
      }
      if (FORBIDDEN_KEY_RE.test(k)) continue;
      var cleanVal = sanitizeScalar(src[k]);
      if (cleanVal !== '' && cleanVal !== null && typeof cleanVal !== 'undefined') {
        out[k] = cleanVal;
      }
    }
    return out;
  }

  function isDuplicateEvent(dedupKey, windowMs) {
    var now = Date.now();
    var last = recentEventTimestamps[dedupKey] || 0;
    if (now - last < windowMs) return true;
    recentEventTimestamps[dedupKey] = now;
    return false;
  }

  function extractCurrentDocSlug() {
    var path = sanitizePath(global.location && global.location.pathname);
    var m = path.match(/^\/tai-lieu\/([a-z0-9-]+)$/i);
    if (m && m[1]) return m[1].toLowerCase().slice(0, 80);
    return '';
  }

  function ensureGtagLoaded() {
    if (!isProductionHost() || !hasValidConsent()) return false;

    global['ga-disable-' + MEASUREMENT_ID] = false;
    global.dataLayer = global.dataLayer || [];
    if (typeof global.gtag !== 'function') {
      global.gtag = function () {
        global.dataLayer.push(arguments);
      };
    }

    if (!gtagConfigured) {
      gtagConfigured = true;
      global.gtag('consent', 'default', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'granted'
      });
      global.gtag('set', 'ads_data_redaction', true);
      global.gtag('set', 'url_passthrough', false);
      global.gtag('js', new Date());
      global.gtag('config', MEASUREMENT_ID, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        restricted_data_processing: true,
        anonymize_ip: true,
        cookie_domain: COOKIE_DOMAIN,
        cookie_flags: 'SameSite=Lax;Secure',
        transport_type: 'beacon'
      });
    } else {
      global.gtag('consent', 'update', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'granted'
      });
    }

    if (!gtagInjected) {
      var existing = doc.querySelector('script[src*="googletagmanager.com/gtag/js"]');
      if (!existing) {
        var s = doc.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(MEASUREMENT_ID);
        s.setAttribute('data-hdt-ga4', MEASUREMENT_ID);
        var head = doc.head || doc.getElementsByTagName('head')[0] || doc.documentElement;
        if (head) head.appendChild(s);
      }
      gtagInjected = true;
    }

    return true;
  }

  function sendEvent(eventName, rawParams) {
    if (!ALLOWED_EVENTS[eventName]) return false;
    if (!isProductionHost() || !hasValidConsent()) return false;
    if (!ensureGtagLoaded()) return false;

    var cleanParams = sanitizeParams(eventName, rawParams);
    try {
      global.gtag('event', eventName, cleanParams);
      return true;
    } catch (e) {
      return false;
    }
  }

  function sendPageViewOnce() {
    if (pageViewSent) return false;
    if (!isProductionHost() || !hasValidConsent()) return false;

    var pagePath = sanitizePath(global.location && global.location.pathname);
    var pageLocation = sanitizeUrl(global.location && global.location.href);
    var pageReferrer = sanitizeUrl(doc.referrer || '');
    var pageTitle = sanitizeTitle(doc.title || 'HDT Study');

    var sent = sendEvent('page_view', {
      page_location: pageLocation,
      page_path: pagePath,
      page_title: pageTitle,
      page_referrer: pageReferrer
    });
    if (sent) pageViewSent = true;
    return sent;
  }

  function grantConsent() {
    writeConsent('granted', true);
    hideBanner();
    closePrefsModal();
    updatePrefsIndicators();
    if (isProductionHost()) {
      ensureGtagLoaded();
      sendPageViewOnce();
      replayRecentDocumentView();
    }
  }

  function revokeConsent() {
    writeConsent('denied', false);
    global['ga-disable-' + MEASUREMENT_ID] = true;
    if (typeof global.gtag === 'function') {
      try {
        global.gtag('consent', 'update', {
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
          analytics_storage: 'denied'
        });
      } catch (e) {}
    }
    clearGaCookies();
    hideBanner();
    closePrefsModal();
    updatePrefsIndicators();
  }

  function handleInternalTrack(payload) {
    if (!payload || !payload.event) return;
    var ev = String(payload.event);
    var meta = (payload.meta && typeof payload.meta === 'object') ? payload.meta : {};
    var docSlug = extractCurrentDocSlug();

    if (ev === 'document_view') {
      var viewKey = docSlug || sanitizePath(global.location && global.location.pathname);
      if (viewedDocs[viewKey]) return;
      if (sendEvent('document_view', {
        doc_slug: docSlug,
        subject: meta.subject || '',
        grade: meta.grade || '',
        doc_type: meta.type || '',
        exam_code: meta.exam || '',
        page_path: sanitizePath(global.location && global.location.pathname)
      })) {
        viewedDocs[viewKey] = true;
      }
      return;
    }

    if (ev === 'document_download_click') {
      if (isDuplicateEvent('document_download:' + (docSlug || meta.placement || 'page'), 800)) return;
      sendEvent('document_download', {
        doc_slug: docSlug,
        subject: meta.subject || '',
        grade: meta.grade || '',
        doc_type: meta.type || '',
        format: meta.format || 'PDF',
        placement: meta.placement || 'doc_detail'
      });
      return;
    }

    if (ev === 'course_consult_click') {
      if (isDuplicateEvent('course_cta_click', 800)) return;
      sendEvent('course_cta_click', {
        placement: meta.placement || meta.trigger || 'consult_modal',
        channel: meta.channel || 'modal'
      });
      return;
    }

    if (ev === 'donate_open' || ev === 'donate_qr_download') {
      var action = ev === 'donate_qr_download' ? 'qr_download' : 'open_modal';
      if (isDuplicateEvent('donate_click:' + action, 800)) return;
      sendEvent('donate_click', {
        placement: meta.source || 'ui',
        action: action
      });
    }
  }

  function replayRecentDocumentView() {
    try {
      var H = global.HDT;
      if (!H || typeof H.getTrackedEvents !== 'function') return;
      var events = H.getTrackedEvents();
      for (var i = 0; i < events.length; i++) {
        if (events[i] && events[i].event === 'document_view') {
          handleInternalTrack(events[i]);
          break;
        }
      }
    } catch (e) {}
  }

  function wireEventDelegation() {
    var H = global.HDT;
    if (H && typeof H.setAnalyticsHandler === 'function') {
      H.setAnalyticsHandler(handleInternalTrack);
    }

    doc.addEventListener('click', function (e) {
      var target = e.target && e.target.closest ? e.target : null;
      if (!target) return;

      // Analytics preferences trigger
      var prefsTrigger = target.closest('[data-open-analytics-prefs]');
      if (prefsTrigger) {
        e.preventDefault();
        openPrefsModal();
        return;
      }

      // 1. Ecosystem click (HDT Exam & HDT Uni across promo bar, switcher, mobile drawer, showcase, footer)
      var ecoEl = target.closest('a[data-hdt-exam-link], a.exam-promo-card, a[href*="luyende.hdt.io.vn"], a[data-hdt-uni-link], a[href*="uni.hdt.io.vn"]');
      if (ecoEl) {
        var isUniTarget = ecoEl.hasAttribute('data-hdt-uni-link') || (ecoEl.getAttribute('href') || '').indexOf('uni.hdt.io.vn') !== -1;
        var targetProduct = isUniTarget ? 'hdt_uni' : 'hdt_exam';
        if (!isDuplicateEvent('ecosystem_click:' + targetProduct, 800)) {
          var ecoPlacement = ecoEl.classList.contains('exam-promo-card')
            ? 'promo_bar'
            : (ecoEl.closest('.footer') ? 'footer'
              : (ecoEl.closest('.hdt-eco-drawer-block') ? 'mobile_drawer'
                : (ecoEl.closest('.hdt-eco-menu, .hdt-eco-popover, .hdt-eco-modal') ? 'switcher'
                  : (ecoEl.closest('#he-sinh-thai') ? 'ecosystem_showcase' : 'content'))));
          sendEvent('ecosystem_click', {
            target_product: targetProduct,
            placement: ecoPlacement
          });
        }
        return;
      }

      // 2. Course CTA click (course showcase Zalo button & consult triggers if H.track not yet wired)
      var courseEl = target.closest('[data-placement="course_showcase"], [data-course-cta]');
      if (courseEl) {
        if (!isDuplicateEvent('course_cta_click', 800)) {
          sendEvent('course_cta_click', {
            placement: courseEl.getAttribute('data-placement') || 'course_showcase',
            channel: courseEl.tagName === 'A' ? 'zalo' : 'button'
          });
        }
        return;
      }

      // 3. Direct reader download button fallback (hdt-reader.js buttons without H.track)
      var readerDl = target.closest('.reader-ctrl-btn[href], .pdf-fallback-box a.btn-primary[href]');
      if (readerDl) {
        if (!isDuplicateEvent('document_download:' + (extractCurrentDocSlug() || 'reader'), 800)) {
          sendEvent('document_download', {
            doc_slug: extractCurrentDocSlug(),
            format: 'PDF',
            placement: 'reader'
          });
        }
      }
    }, true);
  }

  function injectStyles() {
    if (doc.getElementById('hdt-analytics-style')) return;
    var style = doc.createElement('style');
    style.id = 'hdt-analytics-style';
    style.textContent =
      '.hdt-consent-bar{position:fixed;left:max(16px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));z-index:120;width:min(390px,calc(100vw - 110px));background:var(--surface,#fff);color:var(--ink,#0f172a);border:1px solid var(--border,rgba(15,23,42,.12));border-radius:16px;padding:14px 16px;box-shadow:0 16px 38px rgba(15,23,42,.16);font-family:inherit;font-size:13px;line-height:1.5}' +
      '[data-theme="dark"] .hdt-consent-bar,[data-theme="dark"] .hdt-consent-dialog{background:#111a2c;color:#e5edf9;border-color:rgba(148,163,184,.22);box-shadow:0 18px 42px rgba(0,0,0,.48)}' +
      '.hdt-consent-bar[hidden],.hdt-consent-backdrop[hidden]{display:none!important}' +
      '.hdt-consent-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px}' +
      '.hdt-consent-title{font-weight:700;font-size:13.5px;color:inherit}' +
      '.hdt-consent-badge{font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:rgba(37,99,235,.1);color:#2563eb}' +
      '[data-theme="dark"] .hdt-consent-badge{background:rgba(96,165,250,.16);color:#93c5fd}' +
      '.hdt-consent-text{margin:0 0 11px;color:var(--muted,#475569);font-size:12.5px;line-height:1.5}' +
      '[data-theme="dark"] .hdt-consent-text{color:#94a3b8}' +
      '.hdt-consent-text a{color:#2563eb;text-decoration:underline;text-underline-offset:2px}' +
      '[data-theme="dark"] .hdt-consent-text a{color:#60a5fa}' +
      '.hdt-consent-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
      '.hdt-consent-btn{appearance:none;border-radius:10px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer;line-height:1.25;transition:background .15s ease,border-color .15s ease,transform .15s ease}' +
      '.hdt-consent-btn-decline{background:transparent;color:var(--ink,#0f172a);border:1px solid var(--border,rgba(15,23,42,.18))}' +
      '[data-theme="dark"] .hdt-consent-btn-decline{color:#e2e8f0;border-color:rgba(148,163,184,.28)}' +
      '.hdt-consent-btn-decline:hover{background:rgba(148,163,184,.12)}' +
      '.hdt-consent-btn-accept{background:#2563eb;color:#fff;border:1px solid #2563eb}' +
      '.hdt-consent-btn-accept:hover{background:#1d4ed8;border-color:#1d4ed8}' +
      '.hdt-consent-backdrop{position:fixed;inset:0;z-index:160;background:rgba(15,23,42,.52);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.hdt-consent-dialog{width:min(440px,100%);background:var(--surface,#fff);color:var(--ink,#0f172a);border:1px solid var(--border,rgba(15,23,42,.12));border-radius:18px;padding:20px;box-shadow:0 24px 54px rgba(15,23,42,.24)}' +
      '.hdt-consent-dialog h2{margin:0 0 8px;font-size:17px;line-height:1.3}' +
      '.hdt-consent-status{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:10px;background:rgba(148,163,184,.16);color:var(--ink,#0f172a)}' +
      '.hdt-consent-status.is-on{background:rgba(16,185,129,.14);color:#047857}' +
      '[data-theme="dark"] .hdt-consent-status.is-on{background:rgba(16,185,129,.2);color:#6ee7b7}' +
      '.hdt-consent-list{margin:0 0 14px;padding-left:18px;color:var(--muted,#475569);font-size:12.5px;line-height:1.55}' +
      '[data-theme="dark"] .hdt-consent-list{color:#94a3b8}' +
      '@media (max-width:640px){.hdt-consent-bar{left:12px;right:12px;width:auto;bottom:max(66px,calc(env(safe-area-inset-bottom) + 64px));padding:12px 14px;border-radius:14px}.hdt-consent-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}.hdt-consent-btn{text-align:center;padding:8px 10px}}';
    (doc.head || doc.documentElement).appendChild(style);
  }

  function showBanner() {
    if (bannerEl) {
      bannerEl.hidden = false;
      return;
    }
    injectStyles();
    bannerEl = doc.createElement('aside');
    bannerEl.className = 'hdt-consent-bar';
    bannerEl.id = 'hdtConsentBar';
    bannerEl.setAttribute('role', 'region');
    bannerEl.setAttribute('aria-label', 'Tùy chọn thống kê ẩn danh');
    bannerEl.innerHTML =
      '<div class="hdt-consent-head">' +
        '<span class="hdt-consent-title">Thống kê ẩn danh (GA4)</span>' +
        '<span class="hdt-consent-badge">Mặc định tắt</span>' +
      '</div>' +
      '<p class="hdt-consent-text">HDT Study dùng thống kê tối giản để cải thiện kho tài liệu — không thu thập dữ liệu cá nhân, không quảng cáo. Chỉ bật khi bạn từ 16 tuổi trở lên (hoặc có sự đồng ý của phụ huynh). <a href="/chinh-sach-bao-mat.html#thong-ke-va-quyen-rieng-tu">Chi tiết</a></p>' +
      '<div class="hdt-consent-actions">' +
        '<button type="button" class="hdt-consent-btn hdt-consent-btn-decline" data-hdt-consent="decline">Từ chối</button>' +
        '<button type="button" class="hdt-consent-btn hdt-consent-btn-accept" data-hdt-consent="accept">Đủ điều kiện &amp; Đồng ý</button>' +
      '</div>';

    bannerEl.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-hdt-consent]') : null;
      if (!btn) return;
      if (btn.getAttribute('data-hdt-consent') === 'accept') grantConsent();
      else revokeConsent();
    });

    doc.body.appendChild(bannerEl);
  }

  function hideBanner() {
    if (bannerEl) bannerEl.hidden = true;
  }

  function openPrefsModal() {
    injectStyles();
    if (!prefsModalEl) {
      prefsModalEl = doc.createElement('div');
      prefsModalEl.className = 'hdt-consent-backdrop';
      prefsModalEl.id = 'hdtConsentPrefsModal';
      prefsModalEl.innerHTML =
        '<div class="hdt-consent-dialog" role="dialog" aria-modal="true" aria-labelledby="hdtConsentDialogTitle">' +
          '<div class="hdt-consent-head">' +
            '<h2 id="hdtConsentDialogTitle">Cài đặt thống kê ẩn danh</h2>' +
            '<button type="button" class="hdt-consent-btn hdt-consent-btn-decline" data-hdt-prefs-close aria-label="Đóng">✕</button>' +
          '</div>' +
          '<div class="hdt-consent-status" id="hdtConsentStatusPill">Đang tắt</div>' +
          '<p class="hdt-consent-text">HDT Study sử dụng Google Analytics 4 ở chế độ tối giản (tắt Google Signals, không quảng cáo cá nhân hóa, không User-ID, không gửi email/SĐT/từ khóa tìm kiếm). Người dùng chưa đủ 16 tuổi cần có sự đồng ý của cha mẹ hoặc người giám hộ trước khi bật.</p>' +
          '<ul class="hdt-consent-list">' +
            '<li>Chỉ ghi nhận 6 sự kiện: xem trang, xem tài liệu, tải tài liệu, chuyển hệ sinh thái, CTA khóa học, ủng hộ.</li>' +
            '<li>Bạn có thể tắt bất cứ lúc nào; cookie thống kê sẽ được xóa ngay lập tức.</li>' +
          '</ul>' +
          '<div class="hdt-consent-actions">' +
            '<button type="button" class="hdt-consent-btn hdt-consent-btn-decline" data-hdt-prefs-action="decline">Tắt thống kê</button>' +
            '<button type="button" class="hdt-consent-btn hdt-consent-btn-accept" data-hdt-prefs-action="accept">Đủ điều kiện &amp; Bật</button>' +
          '</div>' +
        '</div>';

      prefsModalEl.addEventListener('click', function (e) {
        if (e.target === prefsModalEl || (e.target.closest && e.target.closest('[data-hdt-prefs-close]'))) {
          closePrefsModal();
          return;
        }
        var act = e.target.closest && e.target.closest('[data-hdt-prefs-action]');
        if (!act) return;
        if (act.getAttribute('data-hdt-prefs-action') === 'accept') grantConsent();
        else revokeConsent();
      });

      doc.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && prefsModalEl && !prefsModalEl.hidden) closePrefsModal();
      });

      doc.body.appendChild(prefsModalEl);
    }

    updatePrefsIndicators();
    prefsModalEl.hidden = false;
  }

  function closePrefsModal() {
    if (prefsModalEl) prefsModalEl.hidden = true;
  }

  function updatePrefsIndicators() {
    var active = hasValidConsent();
    var pill = doc.getElementById('hdtConsentStatusPill');
    if (pill) {
      pill.textContent = active ? 'Đang bật (ẩn danh · GA4)' : 'Đang tắt';
      pill.className = 'hdt-consent-status' + (active ? ' is-on' : '');
    }
    var inlineStatus = doc.getElementById('hdtPrivacyConsentStatus');
    if (inlineStatus) {
      inlineStatus.textContent = active
        ? 'Đang bật (ẩn danh — đã xác nhận đủ điều kiện)'
        : 'Đang tắt (không gửi dữ liệu thống kê)';
    }
  }

  function injectFooterControl() {
    var footer = doc.querySelector('footer.footer');
    if (!footer || footer.querySelector('[data-open-analytics-prefs]')) return;
    var privacyLink = footer.querySelector('a[href*="chinh-sach-bao-mat"]');
    var btn = doc.createElement('button');
    btn.className = 'footer-link-btn';
    btn.type = 'button';
    btn.setAttribute('data-open-analytics-prefs', 'true');
    btn.textContent = 'Cài đặt thống kê';
    if (privacyLink && privacyLink.parentNode) {
      privacyLink.insertAdjacentElement('afterend', btn);
    }
  }

  function init() {
    injectFooterControl();
    wireEventDelegation();
    updatePrefsIndicators();

    var stored = readConsent();
    if (stored && stored.status === 'granted' && stored.ageConfirmed === true) {
      if (isProductionHost()) {
        ensureGtagLoaded();
        sendPageViewOnce();
        replayRecentDocumentView();
      }
      return;
    }

    // Default OFF: keep ga-disable true and show minimal consent bar only if no decision saved yet.
    global['ga-disable-' + MEASUREMENT_ID] = true;
    if (!stored) {
      showBanner();
    }
  }

  global.HDT_ANALYTICS = Object.freeze({
    measurementId: MEASUREMENT_ID,
    allowedEvents: Object.keys(ALLOWED_EVENTS),
    isProductionHost: isProductionHost,
    getConsent: readConsent,
    hasValidConsent: hasValidConsent,
    grantConsent: grantConsent,
    revokeConsent: revokeConsent,
    openPreferences: openPrefsModal,
    trackEvent: sendEvent,
    sanitizeUrl: sanitizeUrl,
    sanitizeParams: sanitizeParams,
    getStatus: function () {
      return {
        measurementId: MEASUREMENT_ID,
        productionHost: isProductionHost(),
        consent: readConsent(),
        gtagInjected: gtagInjected,
        gtagConfigured: gtagConfigured,
        pageViewSent: pageViewSent,
        disabledFlag: Boolean(global['ga-disable-' + MEASUREMENT_ID])
      };
    }
  });

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window, document);
