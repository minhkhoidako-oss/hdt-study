/* HDT Study V2.0 — HDT Ecosystem 2.0 Module
 * Centralized Ecosystem Config · Header Switcher · Mobile Drawer Entry · Contextual Exam Discovery CTA
 * Isomorphic vanilla JS: runs in browsers (window.HDTEcosystem) and Node.js QA (module.exports).
 * Zero external dependencies · Zero AI API · Zero SSO/tokens/cookies/Supabase access · Honest status.
 */
(function (global) {
  'use strict';

  const VERSION = '2.1.0';

  // =========================================================================
  // 1. CENTRALIZED ECOSYSTEM CONFIG (Single Source of Truth via config.js)
  // =========================================================================
  const EXTERNAL_URLS = (global && global.HDT_ECOSYSTEM_URLS) || {};
  const LEGACY_EXAM_HOSTS = ['hdtexam.pages.dev'];
  const CONFIG = {
    study: {
      id: 'hdt-study',
      name: 'HDT Study',
      tagline: 'Kho học liệu THPT miễn phí & Góc học tập',
      status: 'active',
      url: EXTERNAL_URLS.study || 'https://tailieu.hdt.io.vn/'
    },
    exam: {
      id: 'hdt-exam',
      name: 'HDT Exam',
      tagline: 'Luyện đề trực tuyến & Phân tích kết quả',
      status: 'active',
      productionUrl: EXTERNAL_URLS.exam || 'https://luyende.hdt.io.vn/',
      deepLinkTemplate: ''
    },
    uni: {
      id: 'hdt-uni',
      name: 'HDT Uni',
      tagline: 'Tính điểm xét tuyển, tra cứu điểm chuẩn và quản lý nguyện vọng',
      status: 'active',
      productionUrl: EXTERNAL_URLS.uni || 'https://uni.hdt.io.vn/'
    }
  };

  const EXAM_DESCRIPTION =
    'Luyện đề trực tuyến, chấm điểm tức thì và phân tích kết quả ôn thi chuyên sâu.';
  const UNI_DESCRIPTION =
    'Tính điểm xét tuyển, tra cứu điểm chuẩn và quản lý nguyện vọng.';

  const FALLBACK_COMMUNITY = {
    facebookUrl: 'https://www.facebook.com/groups/331305393251199',
    zaloUrl: 'https://zalo.me/0976366683',
    zaloGroupUrl: 'https://zalo.me/g/ldsfemgkdi7k7yawa82m'
  };

  const EXAM_LABEL_FALLBACK = {
    'tn-thpt': 'Tốt nghiệp THPT',
    'v-act': 'ĐGNL V-ACT',
    'hsa': 'ĐGNL HSA',
    'tsa': 'ĐGTD TSA',
    'spt': 'ĐGNL SPT',
    'hsca': 'ĐGNL H-SCA'
  };

  // =========================================================================
  // 2. SECURITY & SANITIZATION HELPERS (Anti-XSS, Safe URLs, Safe Deep Links)
  // =========================================================================
  function fallbackEscapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] || ch;
    });
  }

  function escapeHtml(value) {
    if (global.HDT && typeof global.HDT.escapeHtml === 'function') {
      return global.HDT.escapeHtml(value);
    }
    return fallbackEscapeHtml(value);
  }

  function sanitizeExternalUrl(rawUrl) {
    const raw = String(rawUrl || '').trim();
    if (!raw) return '';
    if (/^\s*(javascript|data|vbscript|file):/i.test(raw)) return '';
    if (global.HDT && typeof global.HDT.safeHttpUrl === 'function') {
      return global.HDT.safeHttpUrl(raw);
    }
    try {
      const u = new URL(raw);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
    } catch (e) {}
    return '';
  }

  function sanitizeProductionUrl(rawUrl) {
    const raw = String(rawUrl || '').trim();
    if (!raw) return '';
    if (/^\s*(javascript|data|vbscript|file):/i.test(raw)) return '';
    try {
      const u = new URL(raw);
      if (u.protocol !== 'https:') return '';
      if (u.username || u.password) return '';
      const host = (u.hostname || '').toLowerCase();
      if (!host || !host.includes('.')) return '';
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '0.0.0.0' ||
        host === '[::1]' ||
        host.endsWith('.local') ||
        host.endsWith('.localhost') ||
        host.endsWith('.internal')
      ) {
        return '';
      }
      return u.href;
    } catch (e) {
      return '';
    }
  }

  function sanitizeExamCode(rawCode) {
    const raw = String(rawCode || '').trim();
    if (!raw) return '';
    if (global.HDT && typeof global.HDT.normalizeExamCode === 'function') {
      const normalized = global.HDT.normalizeExamCode(raw);
      if (normalized) return normalized;
    }
    const lower = raw.toLowerCase();
    if (/^[a-z0-9][a-z0-9-]{0,31}$/.test(lower)) return lower;
    return '';
  }

  function sanitizeLabel(raw, maxLen) {
    const clean = String(raw || '')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return clean.slice(0, maxLen || 60);
  }

  function getExamDisplayName(examCode) {
    const code = sanitizeExamCode(examCode);
    if (!code) return '';
    if (global.HDT && global.HDT.EXAM_MAP && global.HDT.EXAM_MAP[code]) {
      return global.HDT.EXAM_MAP[code].short || global.HDT.EXAM_MAP[code].name || '';
    }
    return EXAM_LABEL_FALLBACK[code] || code.toUpperCase();
  }

  function getCommunityLinks() {
    const growth = global.HDT && global.HDT.GROWTH ? global.HDT.GROWTH : null;
    const fbRaw = (growth && growth.community && growth.community.facebook && growth.community.facebook.url) || FALLBACK_COMMUNITY.facebookUrl;
    const zaloContactRaw = (growth && growth.contact && growth.contact.zaloUrl) || FALLBACK_COMMUNITY.zaloUrl;
    const zaloGroups = (growth && growth.community && Array.isArray(growth.community.zaloGroups)) ? growth.community.zaloGroups : [];
    const primaryZalo = zaloGroups.find(function (z) {
      return z && (z.primary || (growth.community.primaryZaloGroupId && z.id === growth.community.primaryZaloGroupId));
    }) || zaloGroups[zaloGroups.length - 1] || zaloGroups[0];
    const zaloGroupRaw =
      (primaryZalo && primaryZalo.url) ||
      zaloContactRaw ||
      FALLBACK_COMMUNITY.zaloGroupUrl;

    return {
      facebookUrl: sanitizeExternalUrl(fbRaw) || FALLBACK_COMMUNITY.facebookUrl,
      zaloUrl: sanitizeExternalUrl(zaloContactRaw) || FALLBACK_COMMUNITY.zaloUrl,
      zaloGroupUrl: sanitizeExternalUrl(zaloGroupRaw) || FALLBACK_COMMUNITY.zaloGroupUrl
    };
  }

  // =========================================================================
  // 3. PUBLIC STATUS & URL HELPERS
  // =========================================================================
  function isExamLive() {
    const exam = CONFIG && CONFIG.exam;
    if (!exam) return false;
    const st = String(exam.status || '').trim().toLowerCase();
    if (st === 'disabled' || st === 'off' || st === 'maintenance' || st === 'hidden') return false;
    return Boolean(sanitizeProductionUrl(exam.productionUrl));
  }

  function getExamStatus() {
    if (isExamLive()) return 'active';
    return (CONFIG && CONFIG.exam && CONFIG.exam.status) || 'coming_soon';
  }

  function safeDeepLink(examCode) {
    if (!isExamLive()) return '';
    const baseUrl = sanitizeProductionUrl(CONFIG.exam.productionUrl);
    if (!baseUrl) return '';

    const code = sanitizeExamCode(examCode);
    const tpl = String((CONFIG.exam && CONFIG.exam.deepLinkTemplate) || '').trim();
    if (!code || !tpl) return baseUrl;

    try {
      const filled = tpl.replace(/\{examCode\}|\{exam\}/g, encodeURIComponent(code));
      const baseParsed = new URL(baseUrl);
      const resolved = new URL(filled, baseUrl);
      // Strict same-origin + https guard against open redirects
      if (resolved.protocol !== 'https:' || resolved.origin !== baseParsed.origin) {
        return baseUrl;
      }
      return resolved.href;
    } catch (e) {
      return baseUrl;
    }
  }

  function getExamUrl(examCode) {
    return safeDeepLink(examCode);
  }

  function normalizeExamUrl(rawUrl) {
    const baseUrl = sanitizeProductionUrl(CONFIG.exam && CONFIG.exam.productionUrl);
    if (!baseUrl) return '';
    const raw = String(rawUrl || '').trim();
    if (!raw || raw === '#') return baseUrl;
    try {
      const targetBase = new URL(baseUrl);
      const parsed = new URL(raw, baseUrl);
      const host = (parsed.hostname || '').toLowerCase();
      if (host === targetBase.hostname.toLowerCase() || LEGACY_EXAM_HOSTS.includes(host)) {
        const synced = new URL(parsed.pathname + parsed.search + parsed.hash, targetBase.origin);
        return synced.href;
      }
    } catch (e) {}
    return baseUrl;
  }

  function syncExamLinks(root) {
    if (typeof document === 'undefined' || !isExamLive()) return 0;
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    const baseUrl = getExamUrl();
    if (!baseUrl) return 0;
    let count = 0;

    scope.querySelectorAll('a[data-hdt-exam-link], a[href*="hdtexam.pages.dev"]').forEach(function (a) {
      const currentHref = a.getAttribute('href') || '';
      const explicitPath = a.getAttribute('data-exam-path') || '';
      const nextHref = explicitPath
        ? normalizeExamUrl(explicitPath)
        : (currentHref.includes('hdtexam.pages.dev') || currentHref.includes('luyende.hdt.io.vn')
            ? normalizeExamUrl(currentHref)
            : baseUrl);
      if (nextHref) {
        a.setAttribute('href', nextHref);
        if (!a.getAttribute('target')) a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
        count += 1;
      }
    });

    return count;
  }

  function isUniLive() {
    const uni = CONFIG && CONFIG.uni;
    if (!uni) return false;
    const st = String(uni.status || '').trim().toLowerCase();
    if (st === 'disabled' || st === 'off' || st === 'maintenance' || st === 'hidden') return false;
    return Boolean(sanitizeProductionUrl(uni.productionUrl));
  }

  function getUniStatus() {
    if (isUniLive()) return 'active';
    return (CONFIG && CONFIG.uni && CONFIG.uni.status) || 'coming_soon';
  }

  function getUniUrl() {
    if (!isUniLive()) return '';
    return sanitizeProductionUrl(CONFIG.uni.productionUrl);
  }

  function normalizeUniUrl(rawUrl) {
    const baseUrl = sanitizeProductionUrl(CONFIG.uni && CONFIG.uni.productionUrl);
    if (!baseUrl) return '';
    const raw = String(rawUrl || '').trim();
    if (!raw || raw === '#') return baseUrl;
    try {
      const targetBase = new URL(baseUrl);
      const parsed = new URL(raw, baseUrl);
      const host = (parsed.hostname || '').toLowerCase();
      if (host === targetBase.hostname.toLowerCase()) {
        const synced = new URL(parsed.pathname + parsed.search + parsed.hash, targetBase.origin);
        return synced.href;
      }
    } catch (e) {}
    return baseUrl;
  }

  function syncUniLinks(root) {
    if (typeof document === 'undefined' || !isUniLive()) return 0;
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    const baseUrl = getUniUrl();
    if (!baseUrl) return 0;
    let count = 0;

    scope.querySelectorAll('a[data-hdt-uni-link], a[href*="uni.hdt.io.vn"]').forEach(function (a) {
      const currentHref = a.getAttribute('href') || '';
      const explicitPath = a.getAttribute('data-uni-path') || '';
      const nextHref = explicitPath
        ? normalizeUniUrl(explicitPath)
        : (currentHref.includes('uni.hdt.io.vn') ? normalizeUniUrl(currentHref) : baseUrl);
      if (nextHref) {
        a.setAttribute('href', nextHref);
        if (!a.getAttribute('target')) a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
        count += 1;
      }
    });

    return count;
  }

  function buildStudyExamLibraryUrl(opts) {
    const o = opts || {};
    const params = [];
    params.push('type=' + encodeURIComponent('Đề thi'));
    const code = sanitizeExamCode(o.examCode);
    if (code) params.push('exam=' + encodeURIComponent(code));
    const subject = sanitizeLabel(o.subject, 48);
    if (subject) params.push('subject=' + encodeURIComponent(subject));
    return 'danh-muc.html?' + params.join('&');
  }

  // =========================================================================
  // 4. INLINE SVG ICONS (Zero external icon dependencies)
  // =========================================================================
  const SVG = {
    appsGrid:
      '<svg class="hdt-eco-trigger-grid" viewBox="0 0 16 16" aria-hidden="true">' +
      '<rect x="1.5" y="1.5" width="3.2" height="3.2" rx="0.8"/>' +
      '<rect x="6.4" y="1.5" width="3.2" height="3.2" rx="0.8"/>' +
      '<rect x="11.3" y="1.5" width="3.2" height="3.2" rx="0.8"/>' +
      '<rect x="1.5" y="6.4" width="3.2" height="3.2" rx="0.8"/>' +
      '<rect x="6.4" y="6.4" width="3.2" height="3.2" rx="0.8"/>' +
      '<rect x="11.3" y="6.4" width="3.2" height="3.2" rx="0.8"/>' +
      '<rect x="1.5" y="11.3" width="3.2" height="3.2" rx="0.8"/>' +
      '<rect x="6.4" y="11.3" width="3.2" height="3.2" rx="0.8"/>' +
      '<rect x="11.3" y="11.3" width="3.2" height="3.2" rx="0.8"/>' +
      '</svg>',
    chevron:
      '<svg class="hdt-eco-trigger-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    study:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h9a3.5 3.5 0 0 1 3.5 3.5v11.5h-9A3.5 3.5 0 0 1 5 16V4.5Z"/><path d="M17.5 8v11.5h-9M9 9.5h5M9 12.5h4.5"/></svg>',
    exam:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="m8.5 11.5 2.2 2.2 4.8-4.7"/><path d="M8.5 17h7"/></svg>',
    uni:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 2.5 8.8 12 13.5l9.5-4.7L12 4Z"/><path d="M6 10.7v4.8c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.8"/><path d="M20 9.6v5.2"/></svg>',
    external:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5"/><path d="M10 14 19 5"/><path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/></svg>',
    info:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 10.5v5"/><path d="M12 7.5h.01"/></svg>',
    community:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1"/><circle cx="9.5" cy="7.5" r="3"/><path d="M21 19v-1a3.5 3.5 0 0 0-2.6-3.4"/><path d="M16 4.6a3 3 0 0 1 0 5.8"/></svg>',
    chat:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6.5A3.5 3.5 0 0 1 8.5 3h7A3.5 3.5 0 0 1 19 6.5V13a3.5 3.5 0 0 1-3.5 3.5H12l-4 3v-3.1A3.5 3.5 0 0 1 5 13V6.5Z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/></svg>',
    spark:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></svg>'
  };

  // =========================================================================
  // 5. ACCESSIBLE HDT EXAM INFO MODAL (When !isExamLive())
  // =========================================================================
  let modalBackdropEl = null;
  let modalLastFocus = null;
  let modalKeyHandler = null;

  function trapFocus(container, e) {
    if (e.key !== 'Tab') return;
    const focusables = Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter(function (el) {
      return el.offsetParent !== null;
    });
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function closeExamModal() {
    if (typeof document === 'undefined' || !modalBackdropEl) return;
    modalBackdropEl.classList.remove('is-open');
    modalBackdropEl.setAttribute('aria-hidden', 'true');
    if (modalKeyHandler) {
      document.removeEventListener('keydown', modalKeyHandler);
      modalKeyHandler = null;
    }
    const otherModalOpen = document.querySelector('.hdt-sheet-backdrop.is-open, .modal.is-open, .cmd-modal.is-open');
    if (!otherModalOpen) {
      document.body.classList.remove('modal-open');
    }
    if (modalLastFocus && typeof modalLastFocus.focus === 'function') {
      try { modalLastFocus.focus(); } catch (e) {}
    }
    modalLastFocus = null;
  }

  function openExamModal(opts) {
    if (typeof document === 'undefined') return false;
    const o = opts || {};
    const comm = getCommunityLinks();
    const studyPdfUrl = buildStudyExamLibraryUrl(o);
    const examLabel = getExamDisplayName(o.examCode);
    const subjectLabel = sanitizeLabel(o.subject, 48);

    let pdfCtaLabel = 'Tải đề thi thử PDF miễn phí trên HDT Study →';
    if (examLabel) {
      pdfCtaLabel = 'Tải đề ' + examLabel + ' PDF miễn phí trên HDT Study →';
    } else if (subjectLabel) {
      pdfCtaLabel = 'Tải đề thi ' + subjectLabel + ' miễn phí trên HDT Study →';
    }

    if (!modalBackdropEl) {
      modalBackdropEl = document.createElement('div');
      modalBackdropEl.id = 'hdtEcoExamModalBackdrop';
      modalBackdropEl.className = 'hdt-eco-modal-backdrop';
      modalBackdropEl.setAttribute('aria-hidden', 'true');
      modalBackdropEl.addEventListener('click', function (e) {
        if (e.target === modalBackdropEl) closeExamModal();
      });
      document.body.appendChild(modalBackdropEl);
    }

    modalBackdropEl.innerHTML =
      '<div class="hdt-eco-modal" role="dialog" aria-modal="true" aria-labelledby="hdtEcoModalTitle">' +
        '<div class="hdt-eco-modal-handle" aria-hidden="true"></div>' +
        '<button class="hdt-eco-modal-close" type="button" data-hdt-eco-modal-close aria-label="Đóng cửa sổ thông tin HDT Exam">×</button>' +
        '<div class="hdt-eco-modal-head">' +
          '<span class="hdt-eco-app-ico is-exam" aria-hidden="true">' + SVG.exam + '</span>' +
          '<div>' +
            '<span class="hdt-eco-badge is-soon">Đang phát triển · Sắp ra mắt</span>' +
            '<h2 class="hdt-eco-modal-title" id="hdtEcoModalTitle">' + escapeHtml(CONFIG.exam.name) + ' — Luyện đề trực tuyến</h2>' +
          '</div>' +
        '</div>' +
        '<p class="hdt-eco-modal-lead">' +
          escapeHtml(EXAM_DESCRIPTION) + ' Nền tảng hiện đang trong giai đoạn hoàn thiện để đảm bảo trải nghiệm ổn định trước khi mở chính thức.' +
        '</p>' +
        '<ul class="hdt-eco-modal-points">' +
          '<li>Thi thử trực tuyến có bấm giờ, bám sát cấu trúc TN THPT, ĐGNL và ĐGTD.</li>' +
          '<li>Chấm điểm tức thì và phân tích kết quả để bạn nhận ra phần kiến thức cần ôn kỹ.</li>' +
          '<li>Vận hành độc lập với HDT Study; kho tài liệu PDF miễn phí trên HDT Study vẫn mở tự do, không cần đăng nhập.</li>' +
        '</ul>' +
        '<div class="hdt-eco-modal-section-label">Nhận thông báo khi HDT Exam ra mắt</div>' +
        '<div class="hdt-eco-modal-comm">' +
          '<a href="' + escapeHtml(comm.facebookUrl) + '" target="_blank" rel="noopener noreferrer" data-community-id="facebook" data-placement="exam_modal">' +
            SVG.community + '<span>Nhóm Facebook HDT</span>' +
          '</a>' +
          '<a href="' + escapeHtml(comm.zaloGroupUrl) + '" target="_blank" rel="noopener noreferrer" data-community-id="zalo-6" data-placement="exam_modal">' +
            SVG.chat + '<span>Nhóm Zalo HDT</span>' +
          '</a>' +
        '</div>' +
        '<div class="hdt-eco-modal-study-cta">' +
          '<a class="hdt-eco-modal-primary" href="' + escapeHtml(studyPdfUrl) + '">' +
            escapeHtml(pdfCtaLabel) +
          '</a>' +
          '<p class="hdt-eco-modal-note">Miễn phí 100% · Tải đề PDF và ôn luyện ngay trong lúc chờ HDT Exam ra mắt.</p>' +
        '</div>' +
      '</div>';

    const closeBtn = modalBackdropEl.querySelector('[data-hdt-eco-modal-close]');
    const dialogEl = modalBackdropEl.querySelector('.hdt-eco-modal');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeExamModal);
    }

    modalLastFocus = document.activeElement;
    modalBackdropEl.classList.add('is-open');
    modalBackdropEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    if (modalKeyHandler) {
      document.removeEventListener('keydown', modalKeyHandler);
    }
    modalKeyHandler = function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeExamModal();
      } else if (dialogEl) {
        trapFocus(dialogEl, e);
      }
    };
    document.addEventListener('keydown', modalKeyHandler);

    if (closeBtn && typeof closeBtn.focus === 'function') {
      closeBtn.focus();
    }
    return true;
  }

  // =========================================================================
  // 6. PREMIUM HEADER ECOSYSTEM SWITCHER + MOBILE DRAWER ENTRY
  // =========================================================================
  function buildLockupHtml(lightSrc, darkSrc, altText, width, height) {
    return (
      '<span class="hdt-eco-lockup-wrap">' +
        '<img class="hdt-eco-lockup hdt-eco-lockup-light" src="' + escapeHtml(lightSrc) + '" alt="' + escapeHtml(altText) + '" width="' + width + '" height="' + height + '" decoding="async" />' +
        '<img class="hdt-eco-lockup hdt-eco-lockup-dark" src="' + escapeHtml(darkSrc) + '" alt="" aria-hidden="true" width="' + width + '" height="' + height + '" decoding="async" />' +
      '</span>'
    );
  }

  function buildSwitcherMenuHtml() {
    const live = isExamLive();
    const examUrl = live ? getExamUrl() : '';
    const uniLive = isUniLive();
    const uniUrl = uniLive ? getUniUrl() : '';
    const comm = getCommunityLinks();

    const studyCardHtml =
      '<div class="hdt-eco-card is-current" role="group" aria-label="Nền tảng HDT Study">' +
        '<div class="hdt-eco-card-top">' +
          '<div class="hdt-eco-card-main">' +
            '<div class="hdt-eco-card-title-row">' +
              buildLockupHtml('/hdt-study-lockup-light.webp?v=5', '/hdt-study-lockup-dark.webp?v=5', CONFIG.study.name, 96, 23) +
              '<span class="hdt-eco-badge is-active">Đang dùng</span>' +
            '</div>' +
            '<p class="hdt-eco-card-desc">' + escapeHtml(CONFIG.study.tagline) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="hdt-eco-quick-links">' +
          '<a class="hdt-eco-quick-link" href="danh-muc.html"><span>Kho tài liệu</span><span aria-hidden="true">→</span></a>' +
          '<a class="hdt-eco-quick-link" href="tai-lieu-cua-toi.html"><span>Góc học tập</span><span aria-hidden="true">→</span></a>' +
        '</div>' +
      '</div>';

    const examCardHtml = live
      ? '<a class="hdt-eco-card hdt-eco-card-btn is-exam-card" href="' + escapeHtml(examUrl) + '" target="_blank" rel="noopener noreferrer" data-hdt-exam-link>' +
          '<div class="hdt-eco-card-top">' +
            '<div class="hdt-eco-card-main">' +
              '<div class="hdt-eco-card-title-row">' +
                buildLockupHtml('/hdt-exam-lockup-light.webp?v=5', '/hdt-exam-lockup-dark.webp?v=5', CONFIG.exam.name, 96, 23) +
                '<span class="hdt-eco-badge is-live">Mở ↗</span>' +
              '</div>' +
              '<p class="hdt-eco-card-desc">' + escapeHtml(EXAM_DESCRIPTION) + '</p>' +
            '</div>' +
          '</div>' +
        '</a>'
      : '<button class="hdt-eco-card hdt-eco-card-btn is-exam-card" type="button" data-hdt-eco-exam-trigger>' +
          '<div class="hdt-eco-card-top">' +
            '<div class="hdt-eco-card-main">' +
              '<div class="hdt-eco-card-title-row">' +
                buildLockupHtml('/hdt-exam-lockup-light.webp?v=5', '/hdt-exam-lockup-dark.webp?v=5', CONFIG.exam.name, 96, 23) +
                '<span class="hdt-eco-badge is-soon">Sắp ra mắt</span>' +
              '</div>' +
              '<p class="hdt-eco-card-desc">' + escapeHtml(EXAM_DESCRIPTION) + '</p>' +
            '</div>' +
          '</div>' +
        '</button>';

    const uniCardHtml = uniLive
      ? '<a class="hdt-eco-card hdt-eco-card-btn is-uni-card" href="' + escapeHtml(uniUrl) + '" target="_blank" rel="noopener noreferrer" data-hdt-uni-link>' +
          '<div class="hdt-eco-card-top">' +
            '<div class="hdt-eco-card-main">' +
              '<div class="hdt-eco-card-title-row">' +
                buildLockupHtml('/hdt-uni-lockup-light.png', '/hdt-uni-lockup-dark.png', CONFIG.uni.name, 81, 23) +
                '<span class="hdt-eco-badge is-uni">Mở ↗</span>' +
              '</div>' +
              '<p class="hdt-eco-card-desc">' + escapeHtml(UNI_DESCRIPTION) + '</p>' +
            '</div>' +
          '</div>' +
        '</a>'
      : '';

    return (
      '<div class="hdt-eco-menu-head">' +
        '<span class="hdt-eco-menu-kicker">Hệ sinh thái HDT</span>' +
        '<span class="hdt-eco-menu-sub">Học liệu · Luyện đề · Xét tuyển</span>' +
      '</div>' +
      '<div class="hdt-eco-platform-list">' +
        studyCardHtml +
        examCardHtml +
        uniCardHtml +
      '</div>' +
      '<div class="hdt-eco-menu-foot">' +
        '<div class="hdt-eco-foot-group">' +
          '<a class="hdt-eco-foot-link" href="' + escapeHtml(comm.facebookUrl) + '" target="_blank" rel="noopener noreferrer" data-community-id="facebook" data-placement="ecosystem_switcher">' +
            SVG.community + '<span>Facebook</span>' +
          '</a>' +
          '<a class="hdt-eco-foot-link" href="' + escapeHtml(comm.zaloUrl) + '" target="_blank" rel="noopener noreferrer" data-community-id="zalo" data-placement="ecosystem_switcher">' +
            SVG.chat + '<span>Zalo</span>' +
          '</a>' +
        '</div>' +
        '<button class="hdt-eco-foot-link is-consult" type="button" data-open-consult>' +
          SVG.spark + '<span>Tư vấn khóa học</span>' +
        '</button>' +
      '</div>'
    );
  }

  function closeMobileDrawerIfOpen() {
    if (typeof document === 'undefined') return;
    const drawer = document.getElementById('mobileDrawer');
    if (drawer && drawer.classList.contains('is-open')) {
      const closeBtn = document.getElementById('mobileDrawerClose');
      if (closeBtn) {
        closeBtn.click();
      } else {
        drawer.classList.remove('is-open');
        drawer.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('drawer-open');
      }
    }
  }

  function initMobileDrawerEcosystem() {
    if (typeof document === 'undefined') return false;
    const drawer = document.getElementById('mobileDrawer');
    if (!drawer || drawer.querySelector('[data-hdt-eco-drawer]')) return false;
    const body = drawer.querySelector('.mobile-drawer-body');
    if (!body) return false;

    const live = isExamLive();
    const examUrl = live ? getExamUrl() : '';
    const uniLive = isUniLive();
    const uniUrl = uniLive ? getUniUrl() : '';

    const block = document.createElement('div');
    block.className = 'hdt-eco-drawer-block';
    block.setAttribute('data-hdt-eco-drawer', '1');

    const examDrawerItem = live
      ? '<a class="hdt-eco-drawer-item" href="' + escapeHtml(examUrl) + '" target="_blank" rel="noopener noreferrer" data-hdt-exam-link>' +
          '<span class="hdt-eco-drawer-meta">' +
            '<span class="hdt-eco-app-ico is-exam" aria-hidden="true">' + SVG.exam + '</span>' +
            '<span class="hdt-eco-drawer-text">' +
              '<strong>' + escapeHtml(CONFIG.exam.name) + '</strong>' +
              '<small>' + escapeHtml(CONFIG.exam.tagline) + '</small>' +
            '</span>' +
          '</span>' +
          '<span class="hdt-eco-badge is-live">Mở ↗</span>' +
        '</a>'
      : '<button class="hdt-eco-drawer-item" type="button" data-hdt-eco-drawer-exam>' +
          '<span class="hdt-eco-drawer-meta">' +
            '<span class="hdt-eco-app-ico is-exam" aria-hidden="true">' + SVG.exam + '</span>' +
            '<span class="hdt-eco-drawer-text">' +
              '<strong>' + escapeHtml(CONFIG.exam.name) + '</strong>' +
              '<small>' + escapeHtml(CONFIG.exam.tagline) + '</small>' +
            '</span>' +
          '</span>' +
          '<span class="hdt-eco-badge is-soon">Sắp ra mắt</span>' +
        '</button>';

    const uniDrawerItem = uniLive
      ? '<a class="hdt-eco-drawer-item is-uni" href="' + escapeHtml(uniUrl) + '" target="_blank" rel="noopener noreferrer" data-hdt-uni-link>' +
          '<span class="hdt-eco-drawer-meta">' +
            '<span class="hdt-eco-app-ico is-uni" aria-hidden="true">' + SVG.uni + '</span>' +
            '<span class="hdt-eco-drawer-text">' +
              '<strong>' + escapeHtml(CONFIG.uni.name) + '</strong>' +
              '<small>' + escapeHtml(CONFIG.uni.tagline) + '</small>' +
            '</span>' +
          '</span>' +
          '<span class="hdt-eco-badge is-uni">Mở ↗</span>' +
        '</a>'
      : '';

    block.innerHTML =
      '<div class="drawer-group-label">Hệ sinh thái HDT</div>' +
      '<div class="hdt-eco-drawer-cards">' +
        '<a class="hdt-eco-drawer-item is-current" href="tai-lieu-cua-toi.html">' +
          '<span class="hdt-eco-drawer-meta">' +
            '<span class="hdt-eco-app-ico is-study" aria-hidden="true">' + SVG.study + '</span>' +
            '<span class="hdt-eco-drawer-text">' +
              '<strong>' + escapeHtml(CONFIG.study.name) + '</strong>' +
              '<small>Góc học tập của tôi</small>' +
            '</span>' +
          '</span>' +
          '<span class="hdt-eco-badge is-active">Đang dùng</span>' +
        '</a>' +
        examDrawerItem +
        uniDrawerItem +
      '</div>';

    const footerActions = body.querySelector('.drawer-footer-actions');
    if (footerActions && footerActions.parentNode === body) {
      body.insertBefore(block, footerActions);
    } else {
      body.appendChild(block);
    }

    const drawerExamBtn = block.querySelector('[data-hdt-eco-drawer-exam]');
    if (drawerExamBtn) {
      drawerExamBtn.addEventListener('click', function () {
        closeMobileDrawerIfOpen();
        openExamModal({ context: 'mobile_drawer' });
      });
    }

    block.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', closeMobileDrawerIfOpen);
    });

    return true;
  }

  function initHeaderSwitcher() {
    if (typeof document === 'undefined') return false;

    initMobileDrawerEcosystem();

    if (document.querySelector('[data-hdt-eco-switcher]')) return true;

    const navWrap = document.querySelector('header .nav-wrap, .header .nav-wrap, .nav-wrap');
    if (!navWrap) return false;

    navWrap.classList.add('hdt-has-eco-switcher');

    const switcher = document.createElement('div');
    switcher.className = 'hdt-eco-switcher';
    switcher.setAttribute('data-hdt-eco-switcher', '1');

    switcher.innerHTML =
      '<button class="hdt-eco-trigger" type="button" id="hdtEcoTrigger" aria-haspopup="true" aria-expanded="false" aria-controls="hdtEcoMenu" aria-label="Hệ sinh thái HDT — Chuyển nền tảng" title="Hệ sinh thái HDT">' +
        SVG.appsGrid +
        '<span class="hdt-eco-trigger-label">Hệ sinh thái</span>' +
        SVG.chevron +
      '</button>' +
      '<div class="hdt-eco-menu" id="hdtEcoMenu" role="region" aria-label="Hệ sinh thái HDT" aria-hidden="true">' +
        buildSwitcherMenuHtml() +
      '</div>';

    const brand = navWrap.querySelector('.brand');
    const navActions = navWrap.querySelector('.nav-actions');
    if (brand && brand.parentNode === navWrap) {
      const slot = document.createElement('div');
      slot.className = 'hdt-eco-brand-slot';
      navWrap.insertBefore(slot, brand);
      slot.appendChild(brand);
      slot.appendChild(switcher);
    } else if (navActions) {
      switcher.classList.add('is-align-right');
      navActions.insertBefore(switcher, navActions.firstChild);
    } else {
      navWrap.insertBefore(switcher, navWrap.firstChild);
    }

    const trigger = switcher.querySelector('#hdtEcoTrigger');
    const menu = switcher.querySelector('#hdtEcoMenu');

    function setOpen(open) {
      const next = Boolean(open);
      switcher.classList.toggle('is-open', next);
      trigger.setAttribute('aria-expanded', String(next));
      menu.setAttribute('aria-hidden', String(!next));
      if (next) {
        // Close any other open header dropdown to avoid overlap
        document.querySelectorAll('[data-dropdown].is-open').forEach(function (el) {
          el.classList.remove('is-open');
          const tr = el.querySelector('[data-dropdown-trigger]');
          if (tr) tr.setAttribute('aria-expanded', 'false');
        });
      }
    }

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(!switcher.classList.contains('is-open'));
    });

    // Click outside closes
    document.addEventListener('click', function (e) {
      if (switcher.classList.contains('is-open') && !switcher.contains(e.target)) {
        setOpen(false);
      }
    });

    // Escape closes and returns focus; Tab navigation closes cleanly when focus leaves switcher
    switcher.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && switcher.classList.contains('is-open')) {
        e.preventDefault();
        setOpen(false);
        trigger.focus();
      }
    });

    switcher.addEventListener('focusout', function (e) {
      if (!switcher.classList.contains('is-open')) return;
      const nextTarget = e.relatedTarget;
      if (nextTarget && !switcher.contains(nextTarget)) {
        setOpen(false);
      }
    });

    // Delegated clicks inside switcher menu
    menu.addEventListener('click', function (e) {
      const examTrigger = e.target.closest('[data-hdt-eco-exam-trigger]');
      if (examTrigger) {
        e.preventDefault();
        setOpen(false);
        openExamModal({ context: 'header_switcher' });
        return;
      }
      if (e.target.closest('[data-open-consult]') || e.target.closest('a[href]')) {
        setOpen(false);
      }
    });

    return true;
  }

  // =========================================================================
  // 7. CONTEXTUAL EXAM DISCOVERY CTA (renderExamCta & Auto-Hydration)
  // =========================================================================
  function getContextualCopy(opts) {
    const o = opts || {};
    const context = String(o.context || 'exam_hub').trim().toLowerCase();
    const examLabel = getExamDisplayName(o.examCode);
    const subjectLabel = sanitizeLabel(o.subject, 48);

    if (context === 'doc_detail') {
      let title = 'Kết hợp học tài liệu & luyện đề trực tuyến';
      if (examLabel && subjectLabel) {
        title = 'Thử sức trực tuyến môn ' + subjectLabel + ' (' + examLabel + ')?';
      } else if (examLabel) {
        title = 'Muốn bấm giờ luyện đề ' + examLabel + ' trực tuyến?';
      } else if (subjectLabel) {
        title = 'Muốn làm đề thi thử môn ' + subjectLabel + ' trực tuyến?';
      }
      return {
        kicker: 'Hệ sinh thái HDT · Luyện đề trực tuyến',
        title: title,
        desc: 'Sau khi ôn xong tài liệu này trên HDT Study, HDT Exam giúp bạn thi thử có tính giờ, chấm điểm nhanh và rà soát phần kiến thức còn hổng.'
      };
    }

    if (context === 'learning_path') {
      return {
        kicker: 'Bước tiếp theo trong lộ trình ôn thi',
        title: examLabel
          ? 'Sẵn sàng bấm giờ luyện đề ' + examLabel + ' trực tuyến?'
          : 'Sẵn sàng chuyển sang giai đoạn luyện đề bấm giờ?',
        desc: 'Nắm chắc chuyên đề miễn phí trên HDT Study, sau đó kiểm tra năng lực thực chiến với hệ thống luyện đề và phân tích kết quả trên HDT Exam.'
      };
    }

    if (context === 'workspace') {
      return {
        kicker: 'Hệ sinh thái HDT · Mở rộng góc học tập',
        title: 'Kết nối kho tài liệu đã lưu với luyện đề trực tuyến',
        desc: 'Tài liệu đã lưu giúp bạn ôn nhanh lý thuyết trên HDT Study; HDT Exam bổ trợ phần thi thử có bấm giờ và phân tích kết quả độc lập.'
      };
    }

    // Default: exam_hub
    return {
      kicker: 'Hệ sinh thái HDT · HDT Exam',
      title: examLabel
        ? 'Luyện đề ' + examLabel + ' trực tuyến & phân tích kết quả'
        : 'Làm đề thi thử trực tuyến cùng HDT Exam',
      desc: 'Song song với kho đề PDF miễn phí trên HDT Study, HDT Exam là nền tảng độc lập tập trung vào thi thử có bấm giờ và đánh giá kết quả theo từng kỳ thi.'
    };
  }

  function buildExamCtaHtml(opts) {
    const o = opts || {};
    const live = isExamLive();
    const examCode = sanitizeExamCode(o.examCode);
    const subject = sanitizeLabel(o.subject, 48);
    const compact = Boolean(o.compact);
    const copy = getContextualCopy({ context: o.context, examCode: examCode, subject: subject });
    const examUrl = live ? getExamUrl(examCode) : '';

    const badgeHtml = live
      ? '<span class="hdt-eco-badge is-live">HDT Exam</span>'
      : '<span class="hdt-eco-badge is-soon">Sắp ra mắt</span>';

    const actionHtml = live
      ? '<a class="hdt-exam-cta-btn" href="' + escapeHtml(examUrl) + '" target="_blank" rel="noopener noreferrer">' +
          '<span>Luyện đề trên HDT Exam</span>' +
          SVG.external +
        '</a>'
      : '<button class="hdt-exam-cta-btn is-soon-btn" type="button" data-hdt-open-exam-modal' +
          (examCode ? ' data-exam="' + escapeHtml(examCode) + '"' : '') +
          (subject ? ' data-subject="' + escapeHtml(subject) + '"' : '') +
          ' data-context="' + escapeHtml(sanitizeLabel(o.context || 'exam_hub', 32)) + '">' +
          SVG.info +
          '<span>Tìm hiểu HDT Exam (Sắp ra mắt)</span>' +
        '</button>';

    return (
      '<aside class="hdt-exam-cta' + (compact ? ' is-compact' : '') + '" aria-label="' + escapeHtml(copy.title) + '">' +
        '<div class="hdt-exam-cta-body">' +
          '<span class="hdt-exam-cta-icon" aria-hidden="true">' + SVG.exam + '</span>' +
          '<div class="hdt-exam-cta-copy">' +
            '<div class="hdt-exam-cta-top">' +
              '<span class="hdt-exam-cta-kicker">' + escapeHtml(copy.kicker) + '</span>' +
              badgeHtml +
            '</div>' +
            '<h3 class="hdt-exam-cta-title">' + escapeHtml(copy.title) + '</h3>' +
            '<p class="hdt-exam-cta-desc">' + escapeHtml(copy.desc) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="hdt-exam-cta-actions">' +
          actionHtml +
        '</div>' +
      '</aside>'
    );
  }

  function renderExamCta(containerEl, opts) {
    if (typeof document === 'undefined') return null;
    const target = typeof containerEl === 'string'
      ? document.querySelector(containerEl)
      : containerEl;
    if (!target || typeof target.innerHTML !== 'string') return null;

    const o = opts || {};
    target.innerHTML = buildExamCtaHtml(o);
    target.setAttribute('data-hdt-exam-cta-ready', '1');

    const modalBtn = target.querySelector('[data-hdt-open-exam-modal]');
    if (modalBtn) {
      modalBtn.addEventListener('click', function () {
        openExamModal({
          context: o.context || 'exam_hub',
          examCode: o.examCode || '',
          subject: o.subject || ''
        });
      });
    }

    return target.firstElementChild;
  }

  function hydrateExamCtas(root) {
    if (typeof document === 'undefined') return 0;
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    const nodes = scope.querySelectorAll('[data-hdt-exam-cta]');
    let count = 0;

    nodes.forEach(function (el) {
      if (el.getAttribute('data-hdt-exam-cta-ready') === '1') return;
      const compactAttr = el.getAttribute('data-compact');
      const compact = compactAttr === '' || compactAttr === 'true' || compactAttr === '1';
      const rendered = renderExamCta(el, {
        context: el.getAttribute('data-context') || 'exam_hub',
        examCode: el.getAttribute('data-exam') || el.getAttribute('data-exam-code') || '',
        subject: el.getAttribute('data-subject') || '',
        compact: compact
      });
      if (rendered) count += 1;
    });

    return count;
  }

  function autoInit() {
    if (typeof document === 'undefined') return;
    initHeaderSwitcher();
    hydrateExamCtas(document);
    syncExamLinks(document);
    syncUniLinks(document);
  }

  // =========================================================================
  // 8. PUBLIC API EXPORT (window.HDTEcosystem + CommonJS module.exports)
  // =========================================================================
  const HDTEcosystem = {
    VERSION,
    CONFIG,
    isExamLive,
    getExamStatus,
    getExamUrl,
    normalizeExamUrl,
    syncExamLinks,
    isUniLive,
    getUniStatus,
    getUniUrl,
    normalizeUniUrl,
    syncUniLinks,
    safeDeepLink,
    initHeaderSwitcher,
    renderExamCta,
    hydrateExamCtas,
    buildExamCtaHtml,
    openExamModal,
    closeExamModal,
    escapeHtml
  };

  global.HDTEcosystem = HDTEcosystem;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HDTEcosystem;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', autoInit);
    } else {
      autoInit();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
