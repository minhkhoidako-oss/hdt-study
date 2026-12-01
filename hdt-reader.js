/* HDT Study V2.0 — Smart PDF Reader & Document Feedback (Upgrade 03)
 * Honest source differentiation:
 *  - 'direct-pdf': Lazy-loads PDF.js ONLY when needed (real zoom, page nav, page count, continue reading)
 *  - 'google-drive' / 'google-docs': Official /preview iframe with lazy load, loading/error states, expand, fullscreen
 *  - 'external' / 'none': Honest fallback without broken iframe or fake controls
 */
(function (global) {
  'use strict';

  const H = global.HDT;
  const L = global.HDTLibrary;
  if (!H) return;

  const PDFJS_CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
  const PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  let pdfJsPromise = null;

  function loadPdfJs() {
    if (global.pdfjsLib) return Promise.resolve(global.pdfjsLib);
    if (pdfJsPromise) return pdfJsPromise;
    pdfJsPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PDFJS_CDN;
      s.async = true;
      s.onload = () => {
        if (global.pdfjsLib) {
          global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
          resolve(global.pdfjsLib);
        } else {
          reject(new Error('PDF.js unavailable'));
        }
      };
      s.onerror = () => reject(new Error('Không tải được trình đọc PDF.js'));
      document.head.appendChild(s);
    });
    return pdfJsPromise;
  }

  function toggleFullscreen(el) {
    if (!el) return;
    if (document.fullscreenElement === el) {
      document.exitFullscreen?.().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {
        el.classList.toggle('is-expanded');
      });
    } else {
      el.classList.toggle('is-expanded');
    }
  }

  function mount(container, doc) {
    if (!container || !doc) return { activate: () => {} };

    const sourceType = H.detectSourceType(doc);
    const viewUrl = H.docViewUrl(doc);
    const dlUrl = H.docDownloadUrl(doc);
    const previewUrl = H.docPreviewEmbedUrl(doc);
    const slug = doc.slug || H.slugifyVi(doc.title);

    if (sourceType === 'none' || !viewUrl) {
      container.innerHTML = `
        <div class="reader-box" id="smartReader">
          <div class="pdf-preview-fallback" style="border:0;border-radius:0">
            <strong>Tài liệu đang cập nhật tệp đính kèm.</strong><br>
            Bạn có thể quay lại sau hoặc báo cho HDT qua nút <strong>Báo lỗi tài liệu</strong>.
          </div>
        </div>`;
      return { activate: () => container.scrollIntoView({ behavior: 'smooth' }) };
    }

    if (sourceType === 'external') {
      container.innerHTML = `
        <div class="reader-box" id="smartReader">
          <div class="reader-toolbar">
            <div class="reader-toolbar-left">
              <span class="reader-source-badge">Liên kết ngoài</span>
            </div>
            <div class="reader-toolbar-right">
              <a class="reader-ctrl-btn" href="${H.escapeHtml(viewUrl)}" target="_blank" rel="noopener noreferrer">Mở tài liệu ↗</a>
            </div>
          </div>
          <div class="pdf-preview-fallback" style="border:0;border-radius:0;padding:28px">
            <strong style="display:block;margin-bottom:6px">Nguồn tài liệu này không hỗ trợ nhúng xem trước trực tiếp</strong>
            <p style="margin-bottom:14px">Để đảm bảo bảo mật và hiển thị chính xác nhất, hãy mở trực tiếp tại trang lưu trữ gốc.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <a class="btn btn-primary" href="${H.escapeHtml(viewUrl)}" target="_blank" rel="noopener noreferrer">Mở tài liệu trực tiếp ↗</a>
            </div>
          </div>
        </div>`;
      return { activate: () => container.scrollIntoView({ behavior: 'smooth' }) };
    }

    if (sourceType === 'direct-pdf') {
      return mountDirectPdfReader(container, doc, slug, viewUrl, dlUrl);
    }

    // Google Drive or Google Docs official preview iframe
    const sourceLabel = sourceType === 'google-docs' ? 'Google Docs Preview' : 'Google Drive Preview';
    container.innerHTML = `
      <section class="reader-box" id="smartReader" aria-label="Trình đọc tài liệu trực tuyến">
        <div class="reader-toolbar">
          <div class="reader-toolbar-left">
            <span class="reader-source-badge">${H.escapeHtml(sourceLabel)}</span>
          </div>
          <div class="reader-toolbar-right">
            <button class="reader-ctrl-btn" type="button" data-reader-expand title="Mở rộng chiều cao khung đọc">Mở rộng</button>
            <button class="reader-ctrl-btn" type="button" data-reader-fullscreen title="Đọc toàn màn hình">
              <svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
              <span>Toàn màn hình</span>
            </button>
            <a class="reader-ctrl-btn" href="${H.escapeHtml(viewUrl)}" target="_blank" rel="noopener noreferrer">Mở tab mới ↗</a>
            <a class="reader-ctrl-btn" href="${H.escapeHtml(dlUrl)}" target="_blank" rel="noopener noreferrer" data-hdt-donate-ignore="true">Tải xuống</a>
          </div>
        </div>

        <div class="reader-stage">
          <div class="reader-overlay" id="readerLoading">
            <span class="reader-spinner" aria-hidden="true"></span>
            <strong>Đang tải bản xem trước từ Google...</strong>
            <span style="font-size:13px;color:var(--muted)">Không làm gián đoạn việc tải PDF trực tiếp ở phía trên.</span>
          </div>
          <div class="reader-overlay" id="readerError" hidden>
            <strong>Không hiển thị được khung xem trước?</strong>
            <p style="max-width:44ch;font-size:13.5px;color:var(--muted)">Một số trình duyệt chặn cookie bên thứ ba hoặc file quá lớn để nhúng. Bạn vẫn có thể mở hoặc tải trực tiếp bên dưới.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px">
              <a class="btn btn-primary" href="${H.escapeHtml(dlUrl)}" target="_blank" rel="noopener noreferrer" data-hdt-donate-ignore="true">Tải PDF trực tiếp</a>
              <a class="btn btn-secondary" href="${H.escapeHtml(viewUrl)}" target="_blank" rel="noopener noreferrer">Mở trong tab mới ↗</a>
            </div>
          </div>
          <iframe class="reader-iframe" id="readerIframe" title="Xem trước ${H.escapeHtml(doc.title)}" allow="autoplay; fullscreen"></iframe>
        </div>

        <div class="reader-foot-note">
          <span>Thu phóng và chuyển trang nằm ngay trên thanh công cụ bên trong khung ${H.escapeHtml(sourceLabel)}.</span>
          <a href="${H.escapeHtml(viewUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--brand);font-weight:700;text-decoration:none">Không thấy khung đọc? Mở file gốc ↗</a>
        </div>
      </section>`;

    const box = container.querySelector('#smartReader');
    const iframe = container.querySelector('#readerIframe');
    const loading = container.querySelector('#readerLoading');
    const errOverlay = container.querySelector('#readerError');
    const expandBtn = container.querySelector('[data-reader-expand]');
    const fsBtn = container.querySelector('[data-reader-fullscreen]');

    let loaded = false;
    let loadTimer = null;

    function startLoad() {
      if (loaded || !iframe) return;
      loaded = true;
      iframe.src = previewUrl;
      loadTimer = setTimeout(() => {
        if (loading && !loading.hidden) {
          loading.hidden = true;
          if (errOverlay) errOverlay.hidden = false;
        }
      }, 12000);
    }

    iframe?.addEventListener('load', () => {
      clearTimeout(loadTimer);
      if (loading) loading.hidden = true;
      if (errOverlay) errOverlay.hidden = true;
    });
    iframe?.addEventListener('error', () => {
      clearTimeout(loadTimer);
      if (loading) loading.hidden = true;
      if (errOverlay) errOverlay.hidden = false;
    });

    expandBtn?.addEventListener('click', () => {
      const expanded = box.classList.toggle('is-expanded');
      expandBtn.textContent = expanded ? 'Thu gọn' : 'Mở rộng';
    });
    fsBtn?.addEventListener('click', () => toggleFullscreen(box));

    // Lazy-load when reader enters viewport
    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) {
          startLoad();
          io.disconnect();
        }
      }, { rootMargin: '180px' });
      io.observe(box);
    } else {
      startLoad();
    }

    return {
      activate: () => {
        startLoad();
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
  }

  function mountDirectPdfReader(container, doc, slug, viewUrl, dlUrl) {
    const savedProgress = L ? L.getProgress(slug) : null;

    container.innerHTML = `
      <section class="reader-box" id="smartReader" aria-label="Trình đọc PDF trực tuyến">
        <div class="reader-resume-banner" id="readerResumeBanner" ${savedProgress && savedProgress.page > 1 ? '' : 'hidden'}>
          <span>Bạn đã đọc tới <strong>trang ${savedProgress ? savedProgress.page : 1}</strong>${savedProgress && savedProgress.totalPages ? ` / ${savedProgress.totalPages}` : ''}.</span>
          <div style="display:flex;gap:6px">
            <button class="reader-ctrl-btn" type="button" data-pdf-restart>Đọc từ đầu</button>
          </div>
        </div>
        <div class="reader-toolbar">
          <div class="reader-toolbar-left">
            <span class="reader-source-badge">PDF Trực tiếp</span>
            <button class="reader-ctrl-btn" type="button" data-pdf-prev aria-label="Trang trước" disabled>←</button>
            <span class="reader-page-indicator" id="pdfPageInfo">Trang — / —</span>
            <button class="reader-ctrl-btn" type="button" data-pdf-next aria-label="Trang sau" disabled>→</button>
          </div>
          <div class="reader-toolbar-right">
            <button class="reader-ctrl-btn" type="button" data-pdf-zoom="-0.2" aria-label="Thu nhỏ" disabled>−</button>
            <span class="reader-page-indicator" id="pdfZoomInfo">100%</span>
            <button class="reader-ctrl-btn" type="button" data-pdf-zoom="0.2" aria-label="Phóng to" disabled>+</button>
            <button class="reader-ctrl-btn" type="button" data-reader-fullscreen>Toàn màn hình</button>
            <a class="reader-ctrl-btn" href="${H.escapeHtml(viewUrl)}" target="_blank" rel="noopener noreferrer">Tab mới ↗</a>
            <a class="reader-ctrl-btn" href="${H.escapeHtml(dlUrl)}" target="_blank" rel="noopener noreferrer" data-hdt-donate-ignore="true">Tải PDF</a>
          </div>
        </div>
        <div class="reader-stage">
          <div class="reader-overlay" id="readerLoading">
            <span class="reader-spinner" aria-hidden="true"></span>
            <strong>Đang tải trình đọc PDF...</strong>
          </div>
          <div class="reader-overlay" id="readerError" hidden>
            <strong>Không thể đọc trực tiếp trong khung PDF</strong>
            <p style="max-width:44ch;font-size:13.5px;color:var(--muted)">Máy chủ chứa tệp PDF không cho phép truy cập CORS. Bạn có thể mở hoặc tải tệp trực tiếp.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px">
              <a class="btn btn-primary" href="${H.escapeHtml(dlUrl)}" target="_blank" rel="noopener noreferrer">Tải PDF trực tiếp</a>
              <a class="btn btn-secondary" href="${H.escapeHtml(viewUrl)}" target="_blank" rel="noopener noreferrer">Mở trong tab mới ↗</a>
            </div>
          </div>
          <div class="reader-canvas-wrap" id="pdfCanvasWrap"><canvas id="pdfCanvas"></canvas></div>
        </div>
      </section>`;

    const box = container.querySelector('#smartReader');
    const loading = container.querySelector('#readerLoading');
    const errEl = container.querySelector('#readerError');
    const pageInfo = container.querySelector('#pdfPageInfo');
    const zoomInfo = container.querySelector('#pdfZoomInfo');
    const prevBtn = container.querySelector('[data-pdf-prev]');
    const nextBtn = container.querySelector('[data-pdf-next]');
    const zoomBtns = container.querySelectorAll('[data-pdf-zoom]');
    const restartBtn = container.querySelector('[data-pdf-restart]');
    const canvas = container.querySelector('#pdfCanvas');
    const fsBtn = container.querySelector('[data-reader-fullscreen]');

    let pdfDoc = null;
    let currentPage = savedProgress && savedProgress.page > 1 ? savedProgress.page : 1;
    let scale = 1.2;
    let started = false;

    async function renderPage(num) {
      if (!pdfDoc) return;
      const pNum = Math.max(1, Math.min(num, pdfDoc.numPages));
      currentPage = pNum;
      const page = await pdfDoc.getPage(pNum);
      const vp = page.getViewport({ scale });
      canvas.width = vp.width;
      canvas.height = vp.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      pageInfo.textContent = `Trang ${currentPage} / ${pdfDoc.numPages}`;
      zoomInfo.textContent = `${Math.round((scale / 1.2) * 100)}%`;
      prevBtn.disabled = currentPage <= 1;
      nextBtn.disabled = currentPage >= pdfDoc.numPages;
      zoomBtns.forEach(b => { b.disabled = false; });
      if (L) L.saveProgress(slug, currentPage, pdfDoc.numPages);
    }

    async function start() {
      if (started) return;
      started = true;
      try {
        const lib = await loadPdfJs();
        pdfDoc = await lib.getDocument({ url: viewUrl }).promise;
        if (currentPage > pdfDoc.numPages) currentPage = 1;
        await renderPage(currentPage);
        if (loading) loading.hidden = true;
      } catch (e) {
        if (loading) loading.hidden = true;
        if (errEl) errEl.hidden = false;
      }
    }

    prevBtn?.addEventListener('click', () => renderPage(currentPage - 1));
    nextBtn?.addEventListener('click', () => renderPage(currentPage + 1));
    zoomBtns.forEach(b => b.addEventListener('click', () => {
      scale = Math.max(0.6, Math.min(2.4, scale + Number(b.dataset.pdfZoom)));
      renderPage(currentPage);
    }));
    restartBtn?.addEventListener('click', () => {
      if (L) L.clearProgress(slug);
      container.querySelector('#readerResumeBanner')?.setAttribute('hidden', '');
      renderPage(1);
    });
    fsBtn?.addEventListener('click', () => toggleFullscreen(box));

    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) { start(); io.disconnect(); }
      }, { rootMargin: '180px' });
      io.observe(box);
    } else {
      start();
    }

    return {
      activate: () => {
        start();
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
  }

  // Document Feedback Modal (Báo lỗi tài liệu — honest Zalo handoff, zero fake "sent" alert)
  const FEEDBACK_REASONS = [
    'Link tải bị hỏng',
    'Không xem được PDF',
    'Sai môn hoặc lớp',
    'Sai nội dung',
    'Tài liệu trùng lặp',
    'Vấn đề bản quyền',
    'Khác'
  ];

  let fbModal = null;
  let fbPrevFocus = null;

  function openFeedbackModal(doc) {
    if (!doc) return;
    if (fbModal) fbModal.remove();
    fbPrevFocus = document.activeElement;

    const cleanUrl = L ? L.cleanShareUrl(doc) : location.href;
    fbModal = document.createElement('div');
    fbModal.className = 'fb-modal is-open';
    fbModal.id = 'hdtFeedbackModal';
    fbModal.innerHTML = `
      <div class="doc-modal-backdrop" data-fb-close></div>
      <section class="fb-panel" role="dialog" aria-modal="true" aria-labelledby="fbTitle">
        <button class="doc-modal-close" type="button" data-fb-close aria-label="Đóng hộp thoại báo lỗi">×</button>
        <h2 id="fbTitle">Báo lỗi tài liệu</h2>
        <p class="fb-sub">Chọn lý do để tạo sẵn nội dung báo lỗi và gửi nhanh cho quản trị viên HDT Study qua Zalo chính thức.</p>
        <div class="fb-reasons" role="radiogroup" aria-label="Lý do báo lỗi">
          ${FEEDBACK_REASONS.map((r, i) => `
            <label class="fb-reason-opt">
              <input type="radio" name="fbReason" value="${H.escapeHtml(r)}" ${i === 0 ? 'checked' : ''} />
              <span>${H.escapeHtml(r)}</span>
            </label>`).join('')}
        </div>
        <textarea class="fb-textarea" id="fbNote" placeholder="Ghi chú thêm (không bắt buộc, ví dụ: trang bị mờ, link đòi quyền truy cập...)"></textarea>
        <div class="fb-preview" id="fbPreview" aria-label="Nội dung báo lỗi tạo sẵn"></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button class="btn btn-primary" type="button" id="fbCopyAndZalo">Sao chép &amp; Mở Zalo HDT ↗</button>
          <button class="btn btn-secondary" type="button" id="fbCopyOnly">Chỉ sao chép nội dung</button>
          <button class="btn btn-ghost" type="button" data-fb-close>Đóng</button>
        </div>
        <p class="fb-honest-note">Lưu ý: Website không tự gửi báo cáo ngầm. Nội dung sẽ được sao chép sẵn để bạn dán và gửi trực tiếp qua Zalo HDT (0976 366 683).</p>
      </section>`;
    document.body.appendChild(fbModal);
    document.body.classList.add('modal-open');

    const noteEl = fbModal.querySelector('#fbNote');
    const previewEl = fbModal.querySelector('#fbPreview');

    function buildReportText() {
      const checked = fbModal.querySelector('input[name="fbReason"]:checked');
      const reason = checked ? checked.value : FEEDBACK_REASONS[0];
      const note = noteEl.value.trim();
      const lines = [
        '[HDT Study — Báo lỗi tài liệu]',
        `• Tài liệu: ${doc.title}`,
        `• Môn / Lớp: ${doc.subject} · Lớp ${doc.grade}`,
        `• Liên kết: ${cleanUrl}`,
        `• Lý do: ${reason}`
      ];
      if (note) lines.push(`• Ghi chú: ${note}`);
      return lines.join('\n');
    }

    function refreshPreview() {
      previewEl.textContent = buildReportText();
    }

    fbModal.querySelectorAll('input[name="fbReason"]').forEach(r => r.addEventListener('change', refreshPreview));
    noteEl.addEventListener('input', refreshPreview);
    refreshPreview();

    async function copyReport() {
      const txt = buildReportText();
      try {
        await navigator.clipboard.writeText(txt);
        return true;
      } catch (e) {
        return false;
      }
    }

    fbModal.querySelector('#fbCopyOnly').addEventListener('click', async () => {
      const ok = await copyReport();
      H.toast(ok ? 'Đã sao chép nội dung báo lỗi — hãy dán vào Zalo HDT' : 'Vui lòng bôi đen và sao chép nội dung khung trên');
    });

    fbModal.querySelector('#fbCopyAndZalo').addEventListener('click', async () => {
      const ok = await copyReport();
      H.toast(ok ? 'Đã sao chép — đang mở Zalo HDT để bạn dán và gửi' : 'Đang mở Zalo HDT — hãy sao chép nội dung báo lỗi');
      global.open('https://zalo.me/0976366683', '_blank', 'noopener,noreferrer');
    });

    function close() {
      if (!fbModal) return;
      fbModal.remove();
      fbModal = null;
      document.body.classList.remove('modal-open');
      document.removeEventListener('keydown', onEsc);
      if (fbPrevFocus && typeof fbPrevFocus.focus === 'function') fbPrevFocus.focus();
    }

    function onEsc(e) { if (e.key === 'Escape') close(); }
    fbModal.addEventListener('click', e => { if (e.target.closest('[data-fb-close]')) close(); });
    document.addEventListener('keydown', onEsc);
    fbModal.querySelector('[data-fb-close]')?.focus();
  }

  global.HDTReader = { mount, openFeedbackModal };
})(window);
