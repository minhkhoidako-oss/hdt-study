/* HDT Study V2.0 — Upgrade 05: Donate Experience 3.0, Smart Floating Action Dock
 * & Unified Student Support / Course Consultation Modal
 * Zero dependencies · Lazy modal DOM · Full A11y Focus Trap · Safe-area · Mobile Bottom Sheet
 * Preserves exact original donate-qr.png · Zero invented bank details · Zero fake conversions
 */
(function (global) {
  'use strict';
  if (global.__HDT_GROWTH_UI_V3__) return;
  global.__HDT_GROWTH_UI_V3__ = true;

  const H = global.HDT;
  const G = (H && H.GROWTH) || null;
  const currentScript = document.currentScript;
  const assetBase = currentScript && currentScript.src
    ? new URL('.', currentScript.src).href
    : new URL('.', global.location.href).href;

  const qrAssetName = (G && G.donate && G.donate.qrAsset) || 'donate-qr.png';
  const qrSrc = new URL(qrAssetName, assetBase).href;
  const logoSrc = new URL('hdt-logo-sm.png?v=5', assetBase).href;
  const zaloUrl = (G && G.contact && G.contact.zaloUrl) || 'https://zalo.me/0976366683';
  const zaloDisplay = (G && G.contact && G.contact.zaloDisplay) || '0976 366 683';
  const features = (G && G.features) || { donateModal: true, floatingDock: true };

  function esc(v) {
    return H ? H.escapeHtml(v) : String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function track(eventName, meta) {
    if (H && typeof H.track === 'function') H.track(eventName, meta);
  }

  function toast(msg) {
    if (H && typeof H.toast === 'function') H.toast(msg);
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }

  // Reusable keyboard Focus Trap for accessible dialogs
  function trapFocusIn(container, e) {
    if (e.key !== 'Tab') return;
    const focusables = Array.from(container.querySelectorAll(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(el => el.offsetParent !== null);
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

  // =========================================================================
  // STYLES (Token-driven, Light + Dark Mode, Mobile Bottom Sheet, Reduced Motion)
  // =========================================================================
  const css = `
  .floating-zalo.hdt-dock-replaced{display:none!important}

  /* Smart Floating Action Dock */
  .hdt-dock{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:68;display:flex;flex-direction:column;align-items:flex-end;gap:8px;transition:opacity .18s ease,transform .18s ease}
  .hdt-dock.is-suppressed{opacity:0;pointer-events:none;transform:translateY(8px)}
  .hdt-dock-rail{display:flex;flex-direction:column;align-items:flex-end;gap:7px}
  .hdt-dock-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:0 14px;border:1px solid var(--line-strong,#cbd5e1);border-radius:999px;background:var(--surface,#fff);color:var(--ink,#0f172a);font:700 13px/1 var(--font-body,"Be Vietnam Pro",system-ui,sans-serif);text-decoration:none;box-shadow:var(--shadow-md,0 10px 24px rgba(15,23,42,.12));cursor:pointer;transition:transform .15s ease,background-color .15s ease,border-color .15s ease,color .15s ease}
  .hdt-dock-btn:hover{transform:translateY(-1px);border-color:var(--brand,#1d4ed8);color:var(--brand,#1d4ed8)}
  .hdt-dock-btn:active{transform:translateY(0)}
  .hdt-dock-btn:focus-visible,.hdt-dock-toggle:focus-visible,.hdt-sheet-backdrop button:focus-visible,.hdt-sheet-backdrop a:focus-visible,.hdt-sheet-backdrop textarea:focus-visible,.hdt-sheet-backdrop select:focus-visible,.hdt-sheet-backdrop input:focus-visible{outline:2px solid var(--brand,#1d4ed8);outline-offset:2px}
  .hdt-dock-btn svg,.hdt-dock-toggle svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .hdt-dock-btn.is-primary{background:var(--brand,#1d4ed8);border-color:var(--brand,#1d4ed8);color:#fff}
  .hdt-dock-btn.is-primary:hover{background:var(--brand-hover,#1e40af);border-color:var(--brand-hover,#1e40af);color:#fff}
  .hdt-dock-btn.is-top{min-width:42px;padding:0 12px}
  .hdt-dock-btn[hidden]{display:none!important}
  .hdt-dock-toggle{display:none;align-items:center;justify-content:center;width:46px;height:46px;border-radius:999px;border:1px solid var(--brand,#1d4ed8);background:var(--brand,#1d4ed8);color:#fff;box-shadow:var(--shadow-md,0 10px 24px rgba(15,23,42,.18));cursor:pointer;transition:transform .16s ease,background-color .16s ease}
  .hdt-dock-toggle:hover{background:var(--brand-hover,#1e40af)}
  .hdt-dock-toggle[aria-expanded="true"]{background:var(--surface,#fff);color:var(--ink,#0f172a);border-color:var(--line-strong,#cbd5e1)}

  @media(max-width:640px){
    .hdt-dock{right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom))}
    .hdt-dock-toggle{display:inline-flex}
    .hdt-dock-rail{display:none;margin-bottom:2px}
    .hdt-dock.is-expanded .hdt-dock-rail{display:flex}
    .hdt-dock-btn{min-height:44px;padding:0 14px;font-size:13px}
  }

  /* Shared Responsive Dialog / Bottom Sheet Backdrop */
  .hdt-sheet-backdrop{position:fixed;inset:0;z-index:135;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(7,13,25,.66);backdrop-filter:blur(5px)}
  .hdt-sheet-backdrop.is-open{display:flex}
  .hdt-sheet{position:relative;width:min(760px,100%);max-height:min(90vh,840px);overflow-y:auto;padding:26px;border:1px solid var(--line,#e2e8f0);border-radius:24px;background:var(--surface,#fff);color:var(--ink,#0f172a);box-shadow:var(--shadow-lg,0 24px 64px rgba(0,0,0,.35));font-family:var(--font-body,"Be Vietnam Pro",system-ui,sans-serif)}
  .hdt-sheet-handle{display:none;width:40px;height:4px;border-radius:999px;background:var(--line-strong,#cbd5e1);margin:0 auto 12px}
  .hdt-sheet-close{position:absolute;top:14px;right:14px;display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--line,#e2e8f0);border-radius:50%;background:var(--surface-2,#f1f5f9);color:var(--ink,#0f172a);font-size:21px;line-height:1;cursor:pointer;transition:border-color .15s ease,color .15s ease}
  .hdt-sheet-close:hover{border-color:var(--brand,#1d4ed8);color:var(--brand,#1d4ed8)}

  /* Donate 3.0 Layout */
  .hdt-donate-grid{display:grid;grid-template-columns:minmax(0,.88fr) minmax(0,1.12fr);gap:24px;align-items:center}
  .hdt-donate-brand{display:flex;align-items:center;gap:10px;margin-bottom:10px}
  .hdt-donate-brand img{width:34px;height:34px;border-radius:10px;object-fit:cover}
  .hdt-donate-brand span{font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--brand,#1d4ed8);background:var(--brand-soft,#eff6ff);padding:4px 10px;border-radius:999px}
  .hdt-donate-title{margin:0 36px 8px 0;color:var(--ink,#0f172a);font-family:var(--font-display,"Plus Jakarta Sans",sans-serif);font-size:clamp(21px,2.8vw,28px);line-height:1.2;letter-spacing:-.025em}
  .hdt-donate-title em{font-style:normal;color:var(--brand,#1d4ed8)}
  .hdt-donate-lead{margin:0 0 14px;color:var(--ink-2,#334155);font-size:13.5px;line-height:1.65}
  .hdt-donate-qr-col{text-align:center}
  .hdt-donate-qr-frame{display:inline-grid;place-items:center;width:min(100%,264px);padding:12px;border:1px solid var(--line,#e2e8f0);border-radius:20px;background:#ffffff;box-shadow:var(--shadow-sm,0 6px 18px rgba(15,23,42,.08))}
  .hdt-donate-qr{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain;border-radius:10px;background:#ffffff}
  .hdt-donate-qr-cap{margin:9px 0 0;color:var(--muted,#64748b);font-size:12px;line-height:1.45}
  .hdt-donate-qr-dl{display:inline-flex;align-items:center;justify-content:center;gap:6px;margin-top:10px;min-height:38px;padding:0 14px;border-radius:10px;border:1px solid var(--line-strong,#cbd5e1);background:var(--surface-2,#f1f5f9);color:var(--ink,#0f172a);font:700 12.5px/1 var(--font-body,system-ui,sans-serif);text-decoration:none;cursor:pointer}
  .hdt-donate-qr-dl:hover{border-color:var(--brand,#1d4ed8);color:var(--brand,#1d4ed8)}
  .hdt-amount-group{margin:0 0 12px}
  .hdt-amount-label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px;font-size:12px;font-weight:700;color:var(--ink-2,#334155)}
  .hdt-amount-label small{font-weight:500;color:var(--muted,#64748b)}
  .hdt-amount-pills{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
  .hdt-amount-pill{min-height:38px;padding:0 6px;border-radius:10px;border:1px solid var(--line-strong,#cbd5e1);background:var(--surface-2,#f1f5f9);color:var(--ink,#0f172a);font:700 12.5px/1 var(--font-body,system-ui,sans-serif);cursor:pointer;transition:border-color .14s ease,background-color .14s ease,color .14s ease}
  .hdt-amount-pill:hover{border-color:var(--brand,#1d4ed8)}
  .hdt-amount-pill.is-active{background:var(--brand-soft,#eff6ff);border-color:var(--brand,#1d4ed8);color:var(--brand,#1d4ed8)}
  .hdt-transfer-box{padding:11px 13px;border-radius:12px;border:1px solid var(--line,#e2e8f0);background:var(--surface-2,#f8fafc);margin-bottom:12px;display:grid;gap:7px}
  .hdt-transfer-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px}
  .hdt-transfer-row span{color:var(--muted,#64748b)}
  .hdt-transfer-row strong{color:var(--ink,#0f172a);font-family:ui-monospace,Consolas,monospace;font-size:12.5px}
  .hdt-copy-mini{display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:0 10px;border-radius:8px;border:1px solid var(--line-strong,#cbd5e1);background:var(--surface,#fff);color:var(--ink,#0f172a);font:700 12px/1 var(--font-body,system-ui,sans-serif);cursor:pointer}
  .hdt-copy-mini:hover{border-color:var(--brand,#1d4ed8);color:var(--brand,#1d4ed8)}
  .hdt-donate-ethical{padding:10px 12px;border-radius:12px;background:var(--brand-soft,#eff6ff);border:1px solid var(--brand-border,#bfdbfe);color:var(--ink-2,#1e293b);font-size:12.5px;line-height:1.55;margin:0 0 14px;font-weight:600}
  .hdt-sheet-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}

  /* Support / Consultation Modal */
  .hdt-support-sheet{width:min(640px,100%)}
  .hdt-topic-chips{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 14px}
  .hdt-topic-chip{min-height:36px;padding:0 11px;border-radius:999px;border:1px solid var(--line-strong,#cbd5e1);background:var(--surface-2,#f1f5f9);color:var(--ink-2,#334155);font:600 12.5px/1 var(--font-body,system-ui,sans-serif);cursor:pointer;transition:border-color .14s ease,background-color .14s ease,color .14s ease}
  .hdt-topic-chip:hover{border-color:var(--brand,#1d4ed8)}
  .hdt-topic-chip.is-active{background:var(--brand,#1d4ed8);border-color:var(--brand,#1d4ed8);color:#fff}
  .hdt-support-desc{margin:0 0 12px;font-size:13px;color:var(--muted,#64748b)}
  .hdt-support-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:10px}
  .hdt-support-row[hidden],.hdt-support-field[hidden]{display:none!important}
  .hdt-support-field{display:grid;gap:5px;margin-bottom:10px}
  .hdt-support-field label{font-size:12px;font-weight:700;color:var(--ink-2,#334155)}
  .hdt-support-field input,.hdt-support-field select,.hdt-support-field textarea{width:100%;padding:9px 11px;border-radius:10px;border:1px solid var(--line-strong,#cbd5e1);background:var(--surface-2,#f8fafc);color:var(--ink,#0f172a);font:500 13.5px/1.5 var(--font-body,system-ui,sans-serif)}
  .hdt-support-field textarea{min-height:88px;resize:vertical}
  .hdt-msg-preview{padding:10px 12px;border-radius:10px;border:1px dashed var(--line-strong,#cbd5e1);background:var(--surface-2,#f8fafc);color:var(--ink-2,#334155);font-size:12.5px;line-height:1.55;white-space:pre-wrap;word-break:break-word;margin-bottom:12px;max-height:140px;overflow-y:auto}
  .hdt-honest-note{margin:10px 0 0;font-size:12px;color:var(--muted,#64748b);line-height:1.5}

  @media(max-width:640px){
    .hdt-sheet-backdrop{align-items:flex-end;padding:0}
    .hdt-sheet{width:100%;max-height:92vh;border-radius:22px 22px 0 0;border-bottom:none;padding:12px 16px max(20px,env(safe-area-inset-bottom))}
    .hdt-sheet-handle{display:block}
    .hdt-donate-grid{grid-template-columns:1fr;gap:14px}
    .hdt-donate-qr-frame{width:min(58vw,210px);padding:8px;border-radius:16px}
    .hdt-amount-pills{grid-template-columns:repeat(2,minmax(0,1fr))}
    .hdt-support-row{grid-template-columns:1fr}
    .hdt-sheet-actions{display:grid;grid-template-columns:1fr}
    .hdt-sheet-actions .btn{width:100%;justify-content:center}
  }
  @media(prefers-reduced-motion:reduce){
    .hdt-dock,.hdt-dock-btn,.hdt-dock-toggle,.hdt-sheet-close,.hdt-amount-pill,.hdt-topic-chip{transition:none}
  }
  `;

  if (!document.getElementById('hdt-growth-style-v3')) {
    const style = document.createElement('style');
    style.id = 'hdt-growth-style-v3';
    style.textContent = css;
    document.head.appendChild(style);
  }

  // =========================================================================
  // 1. DONATE EXPERIENCE 3.0 (Lazy DOM construction on first open)
  // =========================================================================
  let donateBackdrop = null;
  let donatePrevFocus = null;
  let selectedAmountId = '20k';

  function buildDonateModal() {
    if (donateBackdrop) return donateBackdrop;
    const donateCfg = (G && G.donate) || {};
    const amounts = donateCfg.suggestedAmounts || [
      { id: '10k', label: '10.000đ', note: 'Ung ho HDT Study 10k' },
      { id: '20k', label: '20.000đ', note: 'Ung ho HDT Study 20k' },
      { id: '50k', label: '50.000đ', note: 'Ung ho HDT Study 50k' },
      { id: 'custom', label: 'Tùy tâm', note: 'Ung ho HDT Study' }
    ];
    const bank = donateCfg.bankInfo || {};
    const hasVerifiedBank = Boolean(bank.bankName && bank.accountNumber);

    const el = document.createElement('div');
    el.className = 'hdt-sheet-backdrop';
    el.id = 'hdtDonateModal';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <section class="hdt-sheet" role="dialog" aria-modal="true" aria-labelledby="hdtDonateTitle" aria-describedby="hdtDonateLead">
        <div class="hdt-sheet-handle" aria-hidden="true"></div>
        <button class="hdt-sheet-close" type="button" aria-label="Đóng cửa sổ ủng hộ">×</button>
        <div class="hdt-donate-grid">
          <div class="hdt-donate-qr-col">
            <div class="hdt-donate-qr-frame">
              <img class="hdt-donate-qr" src="${esc(qrSrc)}" alt="Mã QR VietQR/Napas 24/7 ủng hộ HDT Study" width="240" height="240" decoding="sync" data-hdt-donate-qr="true" />
            </div>
            <p class="hdt-donate-qr-cap">Quét bằng ứng dụng ngân hàng (VietQR/Napas 24/7) và kiểm tra tên người nhận trước khi xác nhận.</p>
            <a class="hdt-donate-qr-dl" id="hdtDonateQrDl" href="${esc(qrSrc)}" download="${esc(donateCfg.qrDownloadName || 'HDT-Study-donate-QR.png')}">
              <svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" style="width:15px;height:15px"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg>
              <span>Tải ảnh mã QR</span>
            </a>
          </div>
          <div>
            <div class="hdt-donate-brand">
              <img src="${esc(logoSrc)}" alt="Logo HDT Study" width="34" height="34" loading="lazy" />
              <span>Ủng hộ HDT Study</span>
            </div>
            <h2 class="hdt-donate-title" id="hdtDonateTitle">Cảm ơn bạn đồng hành cùng <em>HDT Study</em></h2>
            <p class="hdt-donate-lead" id="hdtDonateLead">${esc(donateCfg.purpose || 'Mỗi đóng góp tự nguyện giúp duy trì kho tài liệu ôn thi miễn phí cho học sinh Việt Nam.')}</p>

            <div class="hdt-amount-group">
              <div class="hdt-amount-label">
                <span>Mức ủng hộ gợi ý</span>
                <small>QR tĩnh · nhập số tiền tùy ý trên app ngân hàng</small>
              </div>
              <div class="hdt-amount-pills" role="group" aria-label="Mức ủng hộ gợi ý">
                ${amounts.map(a => `<button class="hdt-amount-pill${a.id === selectedAmountId ? ' is-active' : ''}" type="button" data-amount-id="${esc(a.id)}" data-amount-note="${esc(a.note)}" aria-pressed="${a.id === selectedAmountId ? 'true' : 'false'}">${esc(a.label)}</button>`).join('')}
              </div>
            </div>

            <div class="hdt-transfer-box">
              ${hasVerifiedBank ? `
                <div class="hdt-transfer-row"><span>Ngân hàng</span><strong>${esc(bank.bankName)}</strong></div>
                <div class="hdt-transfer-row">
                  <span>Số tài khoản</span>
                  <div style="display:flex;align-items:center;gap:6px">
                    <strong>${esc(bank.accountNumber)}</strong>
                    <button class="hdt-copy-mini" type="button" data-copy-val="${esc(bank.accountNumber)}">Sao chép STK</button>
                  </div>
                </div>
                ${bank.accountHolder ? `<div class="hdt-transfer-row"><span>Chủ tài khoản</span><strong>${esc(bank.accountHolder)}</strong></div>` : ''}
              ` : ''}
              <div class="hdt-transfer-row">
                <span>Nội dung gợi ý</span>
                <div style="display:flex;align-items:center;gap:6px">
                  <strong id="hdtDonateNoteVal">Ung ho HDT Study 20k</strong>
                  <button class="hdt-copy-mini" type="button" id="hdtDonateCopyNoteBtn">Sao chép</button>
                </div>
              </div>
            </div>

            <p class="hdt-donate-ethical">${esc(donateCfg.ethicalMessage || 'Học liệu luôn miễn phí. Mọi sự ủng hộ đều hoàn toàn tự nguyện.')}</p>

            <div class="hdt-sheet-actions">
              <button class="btn btn-secondary" type="button" data-hdt-donate-close>Đóng cửa sổ</button>
              <a class="btn btn-ghost" href="${esc(zaloUrl)}" target="_blank" rel="noopener noreferrer">Nhắn Zalo HDT ↗</a>
            </div>
          </div>
        </div>
      </section>`;

    document.body.appendChild(el);

    const dialog = el.querySelector('.hdt-sheet');
    const closeBtn = el.querySelector('.hdt-sheet-close');
    const dismissBtn = el.querySelector('[data-hdt-donate-close]');
    const noteEl = el.querySelector('#hdtDonateNoteVal');
    const copyNoteBtn = el.querySelector('#hdtDonateCopyNoteBtn');
    const qrDlLink = el.querySelector('#hdtDonateQrDl');

    el.querySelectorAll('.hdt-amount-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedAmountId = btn.dataset.amountId || 'custom';
        el.querySelectorAll('.hdt-amount-pill').forEach(b => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        if (noteEl) noteEl.textContent = btn.dataset.amountNote || 'Ung ho HDT Study';
      });
    });

    copyNoteBtn?.addEventListener('click', async () => {
      const txt = noteEl ? noteEl.textContent.trim() : 'Ung ho HDT Study';
      try {
        await copyText(txt);
        toast('Đã sao chép nội dung chuyển khoản gợi ý');
      } catch {
        toast('Không sao chép được tự động — bạn có thể nhập trực tiếp trên app ngân hàng');
      }
    });

    el.querySelectorAll('[data-copy-val]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await copyText(btn.getAttribute('data-copy-val') || '');
          toast('Đã sao chép số tài khoản');
        } catch {}
      });
    });

    qrDlLink?.addEventListener('click', () => {
      track('donate_qr_download', { asset: qrAssetName });
    });

    closeBtn?.addEventListener('click', hideDonate);
    dismissBtn?.addEventListener('click', hideDonate);
    el.addEventListener('click', e => { if (e.target === el) hideDonate(); });
    el.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); hideDonate(); return; }
      trapFocusIn(dialog, e);
    });

    donateBackdrop = el;
    return el;
  }

  function showDonate(source) {
    if (!features.donateModal) return;
    hideSupport();
    const el = buildDonateModal();
    const qrImg = el.querySelector('[data-hdt-donate-qr]');
    if (qrImg && !qrImg.getAttribute('src')) {
      qrImg.src = qrImg.dataset.src || qrSrc;
    }
    donatePrevFocus = document.activeElement;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    el.querySelector('.hdt-sheet-close')?.focus();
    track('donate_open', { source: source || 'ui' });
    track('donate_qr_view', { qrType: 'static' });
  }

  function hideDonate() {
    if (!donateBackdrop || !donateBackdrop.classList.contains('is-open')) return;
    donateBackdrop.classList.remove('is-open');
    donateBackdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (donatePrevFocus && typeof donatePrevFocus.focus === 'function') donatePrevFocus.focus();
  }

  // =========================================================================
  // 2. UNIFIED STUDENT SUPPORT & COURSE CONSULTATION MODAL (Lazy DOM)
  // =========================================================================
  let supportBackdrop = null;
  let supportPrevFocus = null;
  let supportState = { topic: 'request', docTitle: '', docUrl: '', grade: '12', goal: 'TN THPT', note: '' };

  function getTopics() {
    return (G && G.supportTopics) || [
      { id: 'request', label: 'Yêu cầu tài liệu mới', short: 'Đề xuất tài liệu', desc: 'Đề xuất tài liệu bạn đang cần.', event: 'resource_request_click', placeholder: 'Nhập tên môn, chuyên đề hoặc bộ đề bạn cần...' },
      { id: 'broken', label: 'Báo link tải bị lỗi', short: 'Báo link lỗi', desc: 'Báo tệp không mở được hoặc thiếu trang.', event: 'report_broken_link', placeholder: 'Mô tả lỗi bạn gặp phải...' },
      { id: 'course', label: 'Tư vấn khóa học THPTQG', short: 'Tư vấn khóa học', desc: 'Hỏi lộ trình, nội dung và học phí khóa học THPTQG.', event: 'course_consult_click', placeholder: 'Chia sẻ mục tiêu môn/kỳ thi bạn muốn tư vấn...' }
    ];
  }

  function formatSupportMessage(st) {
    const topics = getTopics();
    const t = topics.find(x => x.id === st.topic) || topics[0];
    const lines = [`[HDT Study · ${t.label}]`];
    if (st.docTitle) lines.push(`Tài liệu: ${st.docTitle}`);
    if (st.docUrl) lines.push(`Đường dẫn: ${st.docUrl}`);
    if (st.topic === 'course') {
      if (st.grade) lines.push(`Khối lớp: Lớp ${st.grade}`);
      if (st.goal) lines.push(`Mục tiêu quan tâm: ${st.goal}`);
    }
    if (st.note && st.note.trim()) {
      lines.push(`Nội dung: ${st.note.trim()}`);
    } else if (st.topic === 'course') {
      lines.push('Nội dung: Mình muốn tìm hiểu thêm về lộ trình, nội dung học và học phí khóa học THPTQG HDT.');
    }
    return lines.join('\n');
  }

  function buildSupportModal() {
    if (supportBackdrop) return supportBackdrop;
    const topics = getTopics();

    const el = document.createElement('div');
    el.className = 'hdt-sheet-backdrop';
    el.id = 'hdtSupportModal';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <section class="hdt-sheet hdt-support-sheet" role="dialog" aria-modal="true" aria-labelledby="hdtSupportTitle">
        <div class="hdt-sheet-handle" aria-hidden="true"></div>
        <button class="hdt-sheet-close" type="button" aria-label="Đóng trung tâm hỗ trợ">×</button>
        <div class="hdt-donate-brand">
          <img src="${esc(logoSrc)}" alt="Logo HDT Study" width="34" height="34" loading="lazy" />
          <span>Hỗ trợ &amp; Tư vấn HDT</span>
        </div>
        <h2 class="hdt-donate-title" id="hdtSupportTitle" style="font-size:22px">Bạn cần HDT hỗ trợ điều gì?</h2>

        <div class="hdt-topic-chips" id="hdtSupportTopicChips" role="group" aria-label="Chọn nhu cầu hỗ trợ">
          ${topics.map(t => `<button class="hdt-topic-chip" type="button" data-topic-id="${esc(t.id)}">${esc(t.short)}</button>`).join('')}
        </div>
        <p class="hdt-support-desc" id="hdtSupportDesc"></p>

        <div class="hdt-support-row" id="hdtCourseFields" hidden>
          <div class="hdt-support-field" style="margin:0">
            <label for="hdtSupGrade">Khối lớp (tùy chọn)</label>
            <select id="hdtSupGrade">
              <option value="12">Lớp 12</option>
              <option value="11">Lớp 11</option>
              <option value="10">Lớp 10</option>
            </select>
          </div>
          <div class="hdt-support-field" style="margin:0">
            <label for="hdtSupGoal">Kỳ thi quan tâm (tùy chọn)</label>
            <select id="hdtSupGoal">
              <option value="Tốt nghiệp THPT">Tốt nghiệp THPT</option>
              <option value="ĐGNL (V-ACT / HSA / SPT / H-SCA)">ĐGNL (V-ACT / HSA / SPT / H-SCA)</option>
              <option value="ĐGTD (TSA)">ĐGTD (TSA)</option>
              <option value="Cần tư vấn chọn lộ trình">Cần tư vấn chọn lộ trình</option>
            </select>
          </div>
        </div>

        <div class="hdt-support-field" id="hdtDocTitleField" hidden>
          <label for="hdtSupDocTitle">Tên tài liệu liên quan</label>
          <input type="text" id="hdtSupDocTitle" maxlength="200" placeholder="Nhập tên tài liệu (nếu có)" />
        </div>

        <div class="hdt-support-field">
          <label for="hdtSupNote">Nội dung cần nhắn (không bắt buộc nhập tên hay SĐT)</label>
          <textarea id="hdtSupNote" maxlength="600" placeholder=""></textarea>
        </div>

        <div class="hdt-support-field" style="margin-bottom:8px">
          <label>Mẫu tin nhắn định dạng sẵn (xem trước)</label>
          <div class="hdt-msg-preview" id="hdtSupPreview" aria-live="polite"></div>
        </div>

        <div class="hdt-sheet-actions">
          <button class="btn btn-primary" type="button" id="hdtSupCopyBtn">Sao chép nội dung tin nhắn</button>
          <a class="btn btn-zalo" id="hdtSupZaloBtn" href="${esc(zaloUrl)}" target="_blank" rel="noopener noreferrer">Mở Zalo HDT (${esc(zaloDisplay)}) ↗</a>
          <a class="btn btn-ghost" href="lien-he.html">Mở trang Hỗ trợ đầy đủ</a>
        </div>
        <p class="hdt-honest-note">Lưu ý: Sao chép nội dung rồi dán vào Zalo để gửi trực tiếp cho HDT Study — website không tự động gửi tin nhắn và không thu thập thông tin cá nhân của bạn.</p>
      </section>`;

    document.body.appendChild(el);
    const dialog = el.querySelector('.hdt-sheet');
    const closeBtn = el.querySelector('.hdt-sheet-close');
    const descEl = el.querySelector('#hdtSupportDesc');
    const courseFields = el.querySelector('#hdtCourseFields');
    const docField = el.querySelector('#hdtDocTitleField');
    const gradeEl = el.querySelector('#hdtSupGrade');
    const goalEl = el.querySelector('#hdtSupGoal');
    const docTitleEl = el.querySelector('#hdtSupDocTitle');
    const noteEl = el.querySelector('#hdtSupNote');
    const previewEl = el.querySelector('#hdtSupPreview');
    const copyBtn = el.querySelector('#hdtSupCopyBtn');
    const zaloBtn = el.querySelector('#hdtSupZaloBtn');

    function syncSupportUI() {
      const topics = getTopics();
      const t = topics.find(x => x.id === supportState.topic) || topics[0];
      el.querySelectorAll('.hdt-topic-chip').forEach(b => {
        const active = b.dataset.topicId === t.id;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      descEl.textContent = t.desc || '';
      noteEl.placeholder = t.placeholder || '';
      courseFields.hidden = t.id !== 'course';
      docField.hidden = !['broken', 'wrong-info', 'copyright', 'takedown'].includes(t.id) && !supportState.docTitle;
      previewEl.textContent = formatSupportMessage(supportState);
    }

    el.querySelectorAll('.hdt-topic-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        supportState.topic = btn.dataset.topicId || 'request';
        syncSupportUI();
      });
    });

    gradeEl.addEventListener('change', () => { supportState.grade = gradeEl.value; syncSupportUI(); });
    goalEl.addEventListener('change', () => { supportState.goal = goalEl.value; syncSupportUI(); });
    docTitleEl.addEventListener('input', () => { supportState.docTitle = docTitleEl.value.trim(); syncSupportUI(); });
    noteEl.addEventListener('input', () => { supportState.note = noteEl.value; syncSupportUI(); });

    copyBtn.addEventListener('click', async () => {
      const msg = formatSupportMessage(supportState);
      const t = getTopics().find(x => x.id === supportState.topic);
      if (t && t.event) track(t.event, { topic: t.id, channel: 'copy' });
      try {
        await copyText(msg);
        toast('Đã sao chép tin nhắn — hãy dán và gửi trong Zalo HDT');
      } catch {
        toast('Không sao chép tự động được — bạn có thể bôi đen khung xem trước');
      }
    });

    zaloBtn.addEventListener('click', () => {
      const t = getTopics().find(x => x.id === supportState.topic);
      if (t && t.event) track(t.event, { topic: t.id, channel: 'zalo' });
    });

    closeBtn.addEventListener('click', hideSupport);
    el.addEventListener('click', e => { if (e.target === el) hideSupport(); });
    el.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); hideSupport(); return; }
      trapFocusIn(dialog, e);
    });

    el._syncSupport = (ctx) => {
      gradeEl.value = supportState.grade || '12';
      goalEl.value = supportState.goal || 'Tốt nghiệp THPT';
      docTitleEl.value = supportState.docTitle || '';
      noteEl.value = supportState.note || '';
      syncSupportUI();
    };

    supportBackdrop = el;
    return el;
  }

  function showSupport(topicId, context) {
    hideDonate();
    const ctx = context || {};
    supportState = {
      topic: topicId || 'request',
      docTitle: ctx.docTitle || '',
      docUrl: ctx.docUrl || '',
      grade: ctx.grade || '12',
      goal: ctx.exam ? `Ôn thi ${ctx.exam}` : (ctx.goal || 'Tốt nghiệp THPT'),
      note: ctx.prefill || ctx.note || ''
    };
    const el = buildSupportModal();
    el._syncSupport(ctx);
    supportPrevFocus = document.activeElement;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    el.querySelector('.hdt-sheet-close')?.focus();

    const t = getTopics().find(x => x.id === supportState.topic);
    if (t && t.event) track(t.event, { topic: t.id, trigger: 'modal_open' });
  }

  function hideSupport() {
    if (!supportBackdrop || !supportBackdrop.classList.contains('is-open')) return;
    supportBackdrop.classList.remove('is-open');
    supportBackdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (supportPrevFocus && typeof supportPrevFocus.focus === 'function') supportPrevFocus.focus();
  }

  // =========================================================================
  // 3. SMART FLOATING ACTION DOCK (Clean desktop rail / expandable mobile FAB)
  // =========================================================================
  function mountFloatingDock() {
    if (!features.floatingDock) return;
    // Hide legacy single floating-zalo button to avoid competing floating pills
    document.querySelectorAll('.floating-zalo').forEach(el => el.classList.add('hdt-dock-replaced'));

    const dock = document.createElement('div');
    dock.className = 'hdt-dock';
    dock.id = 'hdtFloatingDock';
    dock.setAttribute('role', 'region');
    dock.setAttribute('aria-label', 'Tiện ích nhanh');
    dock.innerHTML = `
      <div class="hdt-dock-rail" id="hdtDockRail">
        <button class="hdt-dock-btn is-top" id="hdtDockTop" type="button" hidden aria-label="Lên đầu trang" title="Lên đầu trang">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m0 0-5 5m5-5 5 5"/></svg>
          <span>Lên đầu</span>
        </button>
        <button class="hdt-dock-btn" id="hdtDockDonate" type="button" aria-haspopup="dialog" aria-controls="hdtDonateModal" aria-label="Ủng hộ duy trì HDT Study">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9-8.6C1.4 8 3.6 4.5 7 4.5c2 0 3.6 1.1 5 2.8 1.4-1.7 3-2.8 5-2.8 3.4 0 5.6 3.5 4 6.9-2 4.2-9 8.6-9 8.6Z"/></svg>
          <span>Ủng hộ</span>
        </button>
        <button class="hdt-dock-btn is-primary" id="hdtDockSupport" type="button" aria-haspopup="dialog" aria-controls="hdtSupportModal" aria-label="Trung tâm hỗ trợ và tư vấn HDT">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6.5A3.5 3.5 0 0 1 8.5 3h7A3.5 3.5 0 0 1 19 6.5V13a3.5 3.5 0 0 1-3.5 3.5H12l-4 3v-3.1A3.5 3.5 0 0 1 5 13V6.5Z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/></svg>
          <span>Hỗ trợ</span>
        </button>
      </div>
      <button class="hdt-dock-toggle" id="hdtDockToggle" type="button" aria-expanded="false" aria-controls="hdtDockRail" aria-label="Mở tiện ích hỗ trợ và ủng hộ">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6.5A3.5 3.5 0 0 1 8.5 3h7A3.5 3.5 0 0 1 19 6.5V13a3.5 3.5 0 0 1-3.5 3.5H12l-4 3v-3.1A3.5 3.5 0 0 1 5 13V6.5Z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/></svg>
      </button>`;

    document.body.appendChild(dock);

    const toggleBtn = dock.querySelector('#hdtDockToggle');
    const topBtn = dock.querySelector('#hdtDockTop');
    const donateBtn = dock.querySelector('#hdtDockDonate');
    const supportBtn = dock.querySelector('#hdtDockSupport');

    function setExpanded(open) {
      dock.classList.toggle('is-expanded', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
      toggleBtn.setAttribute('aria-label', open ? 'Thu gọn tiện ích nhanh' : 'Mở tiện ích hỗ trợ và ủng hộ');
    }

    toggleBtn.addEventListener('click', e => {
      e.stopPropagation();
      setExpanded(!dock.classList.contains('is-expanded'));
    });

    donateBtn.addEventListener('click', () => {
      setExpanded(false);
      showDonate('floating_dock');
    });

    supportBtn.addEventListener('click', () => {
      setExpanded(false);
      showSupport('request', {});
    });

    topBtn.addEventListener('click', () => {
      setExpanded(false);
      const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      global.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });

    document.addEventListener('click', e => {
      if (dock.classList.contains('is-expanded') && !dock.contains(e.target)) setExpanded(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && dock.classList.contains('is-expanded')) {
        setExpanded(false);
        toggleBtn.focus();
      }
    });

    // Show Back-to-top only when scrolled past hero
    let scrollTick = false;
    function updateScrollBtn() {
      scrollTick = false;
      topBtn.hidden = (global.scrollY || document.documentElement.scrollTop || 0) < 420;
    }
    global.addEventListener('scroll', () => {
      if (!scrollTick) {
        scrollTick = true;
        global.requestAnimationFrame(updateScrollBtn);
      }
    }, { passive: true });
    updateScrollBtn();

    // Auto-suppress dock when ANY modal, mobile drawer, or Ctrl+K Command Search is open
    function syncSuppression() {
      const bodyCls = document.body.classList;
      const cmdOpen = Boolean(document.querySelector('.hdt-cmd-backdrop.is-open, .hdt-sheet-backdrop.is-open, .doc-modal.is-open, .fb-modal.is-open'));
      const suppressed = bodyCls.contains('modal-open') || bodyCls.contains('drawer-open') || cmdOpen;
      dock.classList.toggle('is-suppressed', suppressed);
      if (suppressed) setExpanded(false);
    }

    if (typeof MutationObserver === 'function') {
      const obs = new MutationObserver(syncSuppression);
      obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
  }

  mountFloatingDock();

  global.HDTDonate = { open: showDonate, close: hideDonate };
  global.HDTGrowth = {
    openDonate: showDonate,
    closeDonate: hideDonate,
    openSupport: showSupport,
    closeSupport: hideSupport,
    openConsult: (ctx) => showSupport('course', ctx || {}),
    formatSupportMessage
  };
})(window);
