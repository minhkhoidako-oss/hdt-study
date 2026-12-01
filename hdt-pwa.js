/* ==========================================================================
   HDT Study V2.0 — Safe PWA & Honest Offline Helper (window.HDTPwa)
   - Safely registers /sw.js over HTTPS or localhost/127.0.0.1.
   - Captures beforeinstallprompt without aggressive auto-popup.
   - Renders subtle, dismissible offline bar ONLY when navigator.onLine === false.
   - Provides renderInstallCard(containerEl) for My Study Space Settings/Backup.
   - Zero external dependencies · Light & Dark Mode via HDT CSS tokens.
   ========================================================================== */
(function (global) {
  'use strict';

  const SW_URL = '/sw.js';
  const STYLE_ID = 'hdt-pwa-styles';
  const BAR_ID = 'hdtOfflineStatusBar';

  let deferredPrompt = null;
  let swRegistration = null;
  let swRegistered = false;
  let offlineDismissed = false;
  let initialized = false;
  const listeners = new Set();
  const mountedCards = new Set();

  function isBrowser() {
    return typeof window !== 'undefined' && typeof document !== 'undefined';
  }

  function isAllowedOrigin() {
    if (!isBrowser() || !window.location) return false;
    const proto = window.location.protocol;
    const host = window.location.hostname;
    return (
      proto === 'https:' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '[::1]'
    );
  }

  function isStandalone() {
    if (!isBrowser()) return false;
    try {
      const dm = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
      const iosStandalone = Boolean(window.navigator && window.navigator.standalone === true);
      return Boolean(dm || iosStandalone);
    } catch (e) {
      return false;
    }
  }

  function isIOS() {
    if (!isBrowser() || !window.navigator) return false;
    const ua = window.navigator.userAgent || '';
    const platform = window.navigator.platform || '';
    const maxTouch = window.navigator.maxTouchPoints || 0;
    return /iPad|iPhone|iPod/i.test(ua) || (platform === 'MacIntel' && maxTouch > 1);
  }

  function isOnline() {
    if (!isBrowser() || !window.navigator) return true;
    return window.navigator.onLine !== false;
  }

  function canInstall() {
    return Boolean(deferredPrompt) && !isStandalone();
  }

  function notify() {
    const snapshot = {
      online: isOnline(),
      canInstall: canInstall(),
      standalone: isStandalone(),
      ios: isIOS()
    };
    listeners.forEach((fn) => {
      try { fn(snapshot); } catch (e) {}
    });
    refreshMountedCards();
  }

  function injectStyles() {
    if (!isBrowser() || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .hdt-offline-bar {
        position: fixed;
        left: 16px;
        right: 16px;
        bottom: 16px;
        z-index: 9500;
        max-width: 780px;
        margin: 0 auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
        border-radius: var(--radius-lg, 18px);
        background: var(--surface, #ffffff);
        color: var(--ink, #0f172a);
        border: 1px solid var(--line, #e2e8f0);
        border-left: 4px solid var(--warning, #d97706);
        box-shadow: var(--shadow-md, 0 12px 28px rgba(15, 23, 42, 0.14));
        font-family: var(--font-body, system-ui, sans-serif);
        font-size: 0.9rem;
        line-height: 1.45;
      }
      .hdt-offline-bar[hidden] { display: none !important; }
      .hdt-offline-bar-main {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .hdt-offline-bar-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        flex-shrink: 0;
        background: var(--warning, #d97706);
      }
      .hdt-offline-bar-text {
        color: var(--ink-2, #334155);
      }
      .hdt-offline-bar-actions {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .hdt-offline-bar-link {
        display: inline-flex;
        align-items: center;
        padding: 6px 11px;
        border-radius: 999px;
        background: var(--brand-soft, #eff6ff);
        color: var(--brand, #1d4ed8);
        font-weight: 700;
        font-size: 0.82rem;
        text-decoration: none;
        white-space: nowrap;
      }
      .hdt-offline-bar-link:hover { text-decoration: underline; }
      .hdt-offline-bar-close {
        width: 30px;
        height: 30px;
        border-radius: 999px;
        border: 1px solid var(--line, #e2e8f0);
        background: var(--surface-2, #f1f5f9);
        color: var(--muted, #64748b);
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1rem;
        line-height: 1;
      }
      .hdt-offline-bar-close:hover { color: var(--ink, #0f172a); }
      .hdt-offline-bar-close:focus-visible,
      .hdt-pwa-btn:focus-visible {
        outline: none;
        box-shadow: var(--focus-ring, 0 0 0 3px rgba(29, 78, 216, 0.28));
      }

      .hdt-pwa-card {
        background: var(--surface, #ffffff);
        border: 1px solid var(--line, #e2e8f0);
        border-radius: var(--radius-lg, 18px);
        padding: 20px;
        box-shadow: var(--shadow-xs, 0 1px 2px rgba(15, 23, 42, 0.05));
      }
      .hdt-pwa-card-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 10px;
        flex-wrap: wrap;
      }
      .hdt-pwa-card-title {
        margin: 0;
        font-family: var(--font-display, system-ui, sans-serif);
        font-size: 1.05rem;
        font-weight: 700;
        color: var(--ink, #0f172a);
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .hdt-pwa-card-title svg {
        width: 20px;
        height: 20px;
        stroke: var(--brand, #1d4ed8);
        fill: none;
        stroke-width: 1.9;
        stroke-linecap: round;
        stroke-linejoin: round;
        flex-shrink: 0;
      }
      .hdt-pwa-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 0.78rem;
        font-weight: 700;
        background: var(--surface-2, #f1f5f9);
        color: var(--muted, #64748b);
      }
      .hdt-pwa-pill.is-installed {
        background: var(--success-soft, #ecfdf5);
        color: var(--success, #059669);
      }
      .hdt-pwa-pill.is-ready {
        background: var(--brand-soft, #eff6ff);
        color: var(--brand, #1d4ed8);
      }
      .hdt-pwa-desc {
        margin: 0 0 14px;
        color: var(--ink-2, #334155);
        font-size: 0.92rem;
        line-height: 1.55;
      }
      .hdt-pwa-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        margin-bottom: 12px;
      }
      .hdt-pwa-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 10px 16px;
        border-radius: 12px;
        border: 1px solid transparent;
        background: var(--brand, #1d4ed8);
        color: #ffffff;
        font-family: inherit;
        font-size: 0.9rem;
        font-weight: 700;
        cursor: pointer;
        transition: background 150ms ease;
      }
      .hdt-pwa-btn:hover { background: var(--brand-hover, #1e40af); }
      .hdt-pwa-btn:disabled { opacity: 0.6; cursor: not-allowed; }
      .hdt-pwa-steps {
        margin: 0 0 12px;
        padding: 12px 14px;
        border-radius: 12px;
        background: var(--surface-2, #f1f5f9);
        border: 1px solid var(--line, #e2e8f0);
        color: var(--ink-2, #334155);
        font-size: 0.88rem;
      }
      .hdt-pwa-steps ol {
        margin: 6px 0 0;
        padding-left: 18px;
      }
      .hdt-pwa-steps li + li { margin-top: 4px; }
      .hdt-pwa-note {
        margin: 0;
        font-size: 0.83rem;
        color: var(--muted, #64748b);
        line-height: 1.5;
      }
      .hdt-pwa-feedback {
        margin-top: 8px;
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--brand, #1d4ed8);
      }
      @media (max-width: 640px) {
        .hdt-offline-bar {
          flex-direction: column;
          align-items: stretch;
          left: 12px;
          right: 12px;
          bottom: 12px;
        }
        .hdt-offline-bar-actions {
          justify-content: space-between;
        }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function ensureOfflineBar() {
    if (!isBrowser() || !document.body) return null;
    injectStyles();
    let bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.className = 'hdt-offline-bar';
      bar.setAttribute('role', 'status');
      bar.setAttribute('aria-live', 'polite');
      bar.hidden = true;

      const onStudySpace = /\/tai-lieu-cua-toi(?:\.html)?$/i.test(window.location.pathname || '');
      const linkHtml = onStudySpace
        ? ''
        : '<a class="hdt-offline-bar-link" href="/tai-lieu-cua-toi.html">Góc học tập</a>';

      bar.innerHTML =
        '<div class="hdt-offline-bar-main">' +
          '<span class="hdt-offline-bar-dot" aria-hidden="true"></span>' +
          '<span class="hdt-offline-bar-text">Đang ngoại tuyến — bạn vẫn dùng được Góc học tập, Kế hoạch &amp; Pomodoro; tải PDF cần có mạng.</span>' +
        '</div>' +
        '<div class="hdt-offline-bar-actions">' +
          linkHtml +
          '<button class="hdt-offline-bar-close" type="button" aria-label="Ẩn thông báo ngoại tuyến" title="Ẩn">&times;</button>' +
        '</div>';

      const closeBtn = bar.querySelector('.hdt-offline-bar-close');
      if (closeBtn) {
        closeBtn.addEventListener('click', function () {
          offlineDismissed = true;
          bar.hidden = true;
        });
      }
      document.body.appendChild(bar);
    }
    return bar;
  }

  function syncOfflineBar() {
    if (!isBrowser()) return;
    if (isOnline()) {
      offlineDismissed = false;
      const existing = document.getElementById(BAR_ID);
      if (existing) existing.hidden = true;
      return;
    }
    if (offlineDismissed) return;
    const bar = ensureOfflineBar();
    if (bar) bar.hidden = false;
  }

  function registerServiceWorker() {
    if (!isBrowser() || swRegistered) return Promise.resolve(swRegistration);
    if (!('serviceWorker' in window.navigator) || !isAllowedOrigin()) {
      return Promise.resolve(null);
    }
    swRegistered = true;
    try {
      return window.navigator.serviceWorker
        .register(SW_URL, { scope: '/' })
        .then(function (reg) {
          swRegistration = reg;
          return reg;
        })
        .catch(function () {
          swRegistered = false;
          return null;
        });
    } catch (e) {
      swRegistered = false;
      return Promise.resolve(null);
    }
  }

  function promptInstall() {
    if (!deferredPrompt) {
      return Promise.resolve({ outcome: 'unavailable' });
    }
    const promptEvt = deferredPrompt;
    deferredPrompt = null;
    try {
      const res = promptEvt.prompt();
      return Promise.resolve(res)
        .then(function () {
          return promptEvt.userChoice;
        })
        .then(function (choice) {
          notify();
          return { outcome: choice && choice.outcome ? choice.outcome : 'dismissed' };
        })
        .catch(function () {
          notify();
          return { outcome: 'dismissed' };
        });
    } catch (e) {
      notify();
      return Promise.resolve({ outcome: 'unavailable' });
    }
  }

  function paintInstallCard(containerEl) {
    if (!containerEl || !isBrowser()) return;
    injectStyles();

    const standalone = isStandalone();
    const ready = canInstall();
    const ios = isIOS();

    let badgeHtml = '<span class="hdt-pwa-pill">Tùy chọn</span>';
    let bodyHtml = '';

    if (standalone) {
      badgeHtml = '<span class="hdt-pwa-pill is-installed">Đã cài đặt</span>';
      bodyHtml =
        '<p class="hdt-pwa-desc">HDT Study đang chạy như ứng dụng trên thiết bị này. Bạn có thể mở nhanh Góc học tập, Kế hoạch và Pomodoro từ màn hình chính.</p>';
    } else if (ready) {
      badgeHtml = '<span class="hdt-pwa-pill is-ready">Sẵn sàng cài đặt</span>';
      bodyHtml =
        '<p class="hdt-pwa-desc">Cài đặt HDT Study lên màn hình chính để mở nhanh Góc học tập cá nhân, Kế hoạch ôn thi và Pomodoro HDT Focus chỉ với 1 chạm.</p>' +
        '<div class="hdt-pwa-actions">' +
          '<button class="hdt-pwa-btn" type="button" data-hdt-pwa-install>' +
            'Cài đặt HDT Study' +
          '</button>' +
        '</div>' +
        '<div class="hdt-pwa-feedback" data-hdt-pwa-feedback hidden></div>';
    } else if (ios) {
      badgeHtml = '<span class="hdt-pwa-pill">Hướng dẫn iOS</span>';
      bodyHtml =
        '<p class="hdt-pwa-desc">Trên iPhone/iPad (Safari), Apple yêu cầu thêm thủ công lên màn hình chính theo 3 bước:</p>' +
        '<div class="hdt-pwa-steps">' +
          '<strong>Cách thêm trên Safari iOS:</strong>' +
          '<ol>' +
            '<li>Mở HDT Study bằng trình duyệt <strong>Safari</strong>.</li>' +
            '<li>Nhấn nút <strong>Chia sẻ</strong> (biểu tượng ô vuông mũi tên hướng lên).</li>' +
            '<li>Chọn <strong>«Thêm vào MH chính»</strong> rồi nhấn <strong>Thêm</strong>.</li>' +
          '</ol>' +
        '</div>';
    } else {
      badgeHtml = '<span class="hdt-pwa-pill">Hỗ trợ theo trình duyệt</span>';
      bodyHtml =
        '<p class="hdt-pwa-desc">Trình duyệt hiện tại chưa hiển thị lời mời cài đặt tự động (có thể do trình duyệt không hỗ trợ PWA, đang ở chế độ ẩn danh, hoặc bạn đã cài đặt trước đó).</p>' +
        '<div class="hdt-pwa-steps">' +
          '<strong>Mẹo mở nhanh:</strong> Trên Chrome / Edge / Cốc Cốc, bạn có thể nhấn biểu tượng <strong>Cài đặt</strong> ở thanh địa chỉ hoặc vào menu trình duyệt chọn <strong>«Thêm vào màn hình chính»</strong>.' +
        '</div>';
    }

    containerEl.innerHTML =
      '<div class="hdt-pwa-card">' +
        '<div class="hdt-pwa-card-head">' +
          '<h3 class="hdt-pwa-card-title">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true">' +
              '<rect x="5" y="2.5" width="14" height="19" rx="3" />' +
              '<path d="M12 7.5v6M9.5 11l2.5 2.5L14.5 11M9.5 17.5h5" />' +
            '</svg>' +
            '<span>Cài đặt ứng dụng HDT Study (PWA)</span>' +
          '</h3>' +
          badgeHtml +
        '</div>' +
        bodyHtml +
        '<p class="hdt-pwa-note">Lưu ý minh bạch: Góc học tập, Kế hoạch học tập, Lịch học, Bộ sưu tập cá nhân và Pomodoro hoạt động được khi ngoại tuyến; xem/tải tệp PDF và cập nhật kho tài liệu cần kết nối mạng.</p>' +
      '</div>';

    const installBtn = containerEl.querySelector('[data-hdt-pwa-install]');
    const feedbackEl = containerEl.querySelector('[data-hdt-pwa-feedback]');
    if (installBtn) {
      installBtn.addEventListener('click', function () {
        installBtn.disabled = true;
        promptInstall().then(function (res) {
          if (!feedbackEl) return;
          feedbackEl.hidden = false;
          if (res.outcome === 'accepted') {
            feedbackEl.textContent = 'Đang cài đặt HDT Study lên thiết bị của bạn...';
          } else {
            feedbackEl.textContent = 'Bạn có thể cài đặt lại bất cứ lúc nào từ mục này.';
          }
        });
      });
    }
  }

  function refreshMountedCards() {
    mountedCards.forEach(function (el) {
      if (!el || (isBrowser() && !document.contains(el))) {
        mountedCards.delete(el);
        return;
      }
      paintInstallCard(el);
    });
  }

  function renderInstallCard(containerEl) {
    if (!containerEl) return null;
    mountedCards.add(containerEl);
    paintInstallCard(containerEl);
    return {
      refresh: function () { paintInstallCard(containerEl); },
      destroy: function () { mountedCards.delete(containerEl); }
    };
  }

  function init() {
    if (!isBrowser() || initialized) return;
    initialized = true;

    // Capture beforeinstallprompt silently — ZERO aggressive auto-popup!
    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      deferredPrompt = event;
      notify();
    });

    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      notify();
    });

    window.addEventListener('online', function () {
      syncOfflineBar();
      notify();
    });

    window.addEventListener('offline', function () {
      offlineDismissed = false;
      syncOfflineBar();
      notify();
    });

    const onReady = function () {
      syncOfflineBar();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
    } else {
      onReady();
    }

    if (document.readyState === 'complete') {
      registerServiceWorker();
    } else {
      window.addEventListener('load', function () {
        registerServiceWorker();
      }, { once: true });
    }
  }

  const HDTPwa = {
    SW_URL: SW_URL,
    registerServiceWorker: registerServiceWorker,
    canInstall: canInstall,
    isStandalone: isStandalone,
    isIOS: isIOS,
    isOnline: isOnline,
    promptInstall: promptInstall,
    renderInstallCard: renderInstallCard,
    subscribe: function (fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return function () { listeners.delete(fn); };
    }
  };

  if (isBrowser()) {
    global.HDTPwa = HDTPwa;
    init();
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HDTPwa;
  }
})(typeof window !== 'undefined' ? window : globalThis);
