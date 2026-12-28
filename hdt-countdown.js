/* HDT Study V2.0 — HDT Countdown & Exam Essentials (Upgrade 07.2)
 * Centralized, verified exam schedule & announcements config.
 * - Timestamp-based calculation in Asia/Ho_Chi_Minh (+07:00), zero server API polling
 * - Single shared 1s interval, pauses automatically when tab is hidden (visibilitychange)
 * - Zero fabricated dates (unannounced exams show honest "Chưa công bố lịch thi")
 * - Native Web Share API + clipboard share fallback
 * - Dual Browser (window.HDTCountdown) & Node (module.exports) support for deterministic QA
 */
(function (global) {
  'use strict';

  const TIMEZONE = 'Asia/Ho_Chi_Minh';
  const SITE_SHARE_URL = 'https://tailieu.hdt.io.vn/';

  // =========================================================================
  // CENTRALIZED EXAM COUNTDOWN CONFIG (Edit ONLY here when MOET/Universities update)
  // status: 'official' | 'estimated' | 'unannounced'
  // =========================================================================
  const EXAMS = Object.freeze([
    Object.freeze({
      id: 'tn-thpt-2027',
      code: 'tn-thpt',
      short: 'THPT 2027',
      name: 'Kỳ thi Tốt nghiệp THPT 2027',
      targetIso: '2027-06-11T00:00:00+07:00',
      endIso: '2027-06-12T23:59:59+07:00',
      dateDisplay: '11 – 12/06/2027',
      status: 'estimated',
      statusLabel: 'Lịch dự kiến',
      timeNote: 'Tính đến 00:00 ngày 11/06/2027 (giờ Việt Nam) — mốc đếm ngược theo ngày, chưa phải giờ bắt đầu thi.',
      encouragement: 'Mỗi ngày ôn chắc một chuyên đề nhỏ sẽ tạo nên bước tiến lớn trước kỳ thi.',
      sourceLabel: 'Bộ GD&ĐT — Quyết định 2308/QĐ-BGDĐT',
      sourceUrl: 'https://xaydungchinhsach.chinhphu.vn/khung-ke-hoach-thoi-gian-nam-hoc-toan-quoc-tu-nam-hoc-2026-2027-119260808104932719.htm',
      verifiedAt: '2026-12-28',
      docsHref: '/hoc-lieu/tn-thpt',
      timezone: TIMEZONE
    }),
    Object.freeze({
      id: 'tsa-2027',
      code: 'tsa',
      short: 'TSA 2027',
      name: 'Đánh giá tư duy Bách Khoa (TSA) — Đợt 1',
      targetIso: '2027-01-16T00:00:00+07:00',
      endIso: '2027-01-17T23:59:59+07:00',
      dateDisplay: 'Đợt 1: 16 – 17/01/2027',
      status: 'estimated',
      statusLabel: 'Lịch dự kiến',
      timeNote: 'Tính đến 00:00 ngày 16/01/2027 (giờ Việt Nam). Đăng ký đợt 1: 05–15/12/2026; Đợt 2: 20–21/03/2027; Đợt 3: 22–23/05/2027.',
      encouragement: 'Luyện đều tư duy Toán, Đọc hiểu và Giải quyết vấn đề để giữ nhịp làm bài trên máy tính.',
      sourceLabel: 'ĐH Bách khoa Hà Nội (hust.edu.vn)',
      sourceUrl: 'https://hust.edu.vn/vi/news/tin-tuc-su-kien/tsa-nam-2027-mo-rong-dia-ban-ung-dung-cong-nghe-hien-dai-656076.html',
      verifiedAt: '2026-12-28',
      docsHref: '/hoc-lieu/tsa',
      timezone: TIMEZONE
    }),
    Object.freeze({
      id: 'v-act-2027',
      code: 'v-act',
      short: 'V-ACT 2027',
      name: 'ĐGNL ĐHQG-HCM (V-ACT) — Đợt 1',
      targetIso: '2027-03-28T00:00:00+07:00',
      endIso: '2027-03-28T23:59:59+07:00',
      dateDisplay: 'Đợt 1: 28/03/2027',
      status: 'estimated',
      statusLabel: 'Lịch dự kiến',
      timeNote: 'Tính đến 00:00 ngày 28/03/2027 (giờ Việt Nam). Đăng ký đợt 1: 22/01–12/02/2027; Đợt 2 dự kiến 23/05/2027.',
      encouragement: 'Cân bằng 3 mảng Ngôn ngữ, Toán học và Tư duy khoa học — rèn phân bổ thời gian 150 phút.',
      sourceLabel: 'ĐHQG TP.HCM (cetqa.vnuhcm.edu.vn)',
      sourceUrl: 'https://cetqa.vnuhcm.edu.vn/tin-tuc/ky-thi-danh-gia-nang-luc-dhqghcm-nam-2027-tiep-tuc-to-chuc-02-dot-truoc-ky-thi-tot-nghiep-thpt-p-407.html',
      verifiedAt: '2026-12-28',
      docsHref: '/hoc-lieu/v-act',
      timezone: TIMEZONE
    }),
    Object.freeze({
      id: 'hsa-2027',
      code: 'hsa',
      short: 'HSA 2027',
      name: 'ĐGNL ĐHQG Hà Nội (HSA) — Đợt 701',
      targetIso: '2027-03-13T00:00:00+07:00',
      endIso: '2027-03-14T23:59:59+07:00',
      dateDisplay: 'Đợt 701: 13 – 14/03/2027',
      status: 'estimated',
      statusLabel: 'Lịch dự kiến',
      timeNote: 'Tính đến 00:00 ngày 13/03/2027 (giờ Việt Nam). Dự kiến 5 đợt: 701 (13–14/03), 702 (27–28/03), 703 (10–11/04), 704 (24–25/04), 705 (08–09/05/2027).',
      encouragement: 'Bạn vẫn có thể ôn trước kho chuyên đề và đề luyện HSA miễn phí để sẵn sàng sớm.',
      sourceLabel: 'ĐHQG Hà Nội (hsa.edu.vn · 26/12/2026)',
      sourceUrl: 'https://www.hsa.edu.vn/bai-dang/64',
      verifiedAt: '2026-12-28',
      docsHref: '/hoc-lieu/hsa',
      timezone: TIMEZONE
    }),
    Object.freeze({
      id: 'spt-2027',
      code: 'spt',
      short: 'SPT 2027',
      name: 'ĐGNL ĐHSP Hà Nội (SPT) 2027',
      targetIso: '',
      endIso: '',
      dateDisplay: 'Chưa công bố lịch thi',
      status: 'unannounced',
      statusLabel: 'Chưa công bố',
      timeNote: 'ĐH Sư phạm Hà Nội chưa công bố ngày thi SPT 2027. Mốc trước 15/01/2027 là hạn công bố thông tin các đợt thi.',
      encouragement: 'Chủ động nắm chắc kiến thức nền lớp 12 theo chương trình GDPT 2018.',
      sourceLabel: 'ĐH Sư phạm Hà Nội (tuyensinh.hnue.edu.vn)',
      sourceUrl: 'https://tuyensinh.hnue.edu.vn/tin-tuc/thong-bao-ve-ky-thi-spt-2027',
      verifiedAt: '2026-12-28',
      docsHref: '/danh-muc.html?exam=spt',
      timezone: TIMEZONE
    }),
    Object.freeze({
      id: 'hsca-2027',
      code: 'hsca',
      short: 'H-SCA 2027',
      name: 'ĐGNL Chuyên biệt HCMUE (H-SCA) 2027',
      targetIso: '',
      endIso: '',
      dateDisplay: 'Chưa công bố lịch thi',
      status: 'unannounced',
      statusLabel: 'Chưa công bố',
      timeNote: 'Trường ĐH Sư phạm TP.HCM chưa công bố lịch thi H-SCA 2027 chính thức.',
      encouragement: 'Bạn có thể khám phá kho đề và chuyên đề H-SCA miễn phí trong lúc chờ lịch chính thức.',
      sourceLabel: 'ĐH Sư phạm TP.HCM (dgnl.hcmue.edu.vn)',
      sourceUrl: 'https://dgnl.hcmue.edu.vn/',
      verifiedAt: '2026-12-28',
      docsHref: '/hoc-lieu/hsca',
      timezone: TIMEZONE
    })
  ]);

  // =========================================================================
  // VERIFIED EXAM ANNOUNCEMENTS (Strictly verified info only)
  // =========================================================================
  const ANNOUNCEMENTS = Object.freeze([
    Object.freeze({
      id: 'ann-thpt-2027-khung',
      tag: 'Lịch thi',
      status: 'estimated',
      statusLabel: 'Dự kiến',
      title: 'Khung lịch Kỳ thi Tốt nghiệp THPT 2027: dự kiến 11 – 12/06/2027',
      summary: 'Theo Quyết định 2308/QĐ-BGDĐT về khung kế hoạch thời gian năm học từ 2026–2027, kỳ thi gồm 2 môn bắt buộc (Toán, Ngữ văn) và 2 môn tự chọn theo Chương trình GDPT 2018.',
      sourceLabel: 'Bộ GD&ĐT (chinhphu.vn)',
      sourceUrl: 'https://xaydungchinhsach.chinhphu.vn/khung-ke-hoach-thoi-gian-nam-hoc-toan-quoc-tu-nam-hoc-2026-2027-119260808104932719.htm',
      updatedAt: '28/12/2026'
    }),
    Object.freeze({
      id: 'ann-tsa-2027',
      tag: 'Lịch đăng ký',
      status: 'estimated',
      statusLabel: 'Dự kiến',
      title: 'ĐGTD Bách Khoa (TSA) 2027 dự kiến 3 đợt — Đợt 1 mở đăng ký từ 05/12/2026',
      summary: 'Đợt 1 thi 16–17/01/2027 (ĐK 05–15/12/2026); Đợt 2 thi 20–21/03/2027 (ĐK 05–15/02/2027); Đợt 3 thi 22–23/05/2027 (ĐK 05–15/04/2027) trên máy tính.',
      sourceLabel: 'ĐH Bách khoa Hà Nội (hust.edu.vn)',
      sourceUrl: 'https://hust.edu.vn/vi/news/tin-tuc-su-kien/tsa-nam-2027-mo-rong-dia-ban-ung-dung-cong-nghe-hien-dai-656076.html',
      updatedAt: '28/12/2026'
    }),
    Object.freeze({
      id: 'ann-vact-2027',
      tag: 'Lịch thi',
      status: 'estimated',
      statusLabel: 'Dự kiến',
      title: 'ĐGNL ĐHQG-HCM (V-ACT) 2027: Đợt 1 dự kiến thi 28/03/2027',
      summary: 'Đăng ký đợt 1 từ 22/01 đến 12/02/2027, giữ cấu trúc 120 câu trắc nghiệm trong 150 phút trên giấy. Đợt 2 dự kiến tổ chức ngày 23/05/2027.',
      sourceLabel: 'ĐHQG TP.HCM (cetqa.vnuhcm.edu.vn)',
      sourceUrl: 'https://cetqa.vnuhcm.edu.vn/tin-tuc/ky-thi-danh-gia-nang-luc-dhqghcm-nam-2027-tiep-tuc-to-chuc-02-dot-truoc-ky-thi-tot-nghiep-thpt-p-407.html',
      updatedAt: '28/12/2026'
    })
  ]);

  // =========================================================================
  // Pure Timestamp Calculation Engine (Zero negative numbers, timezone safe)
  // =========================================================================
  function esc(v) {
    if (global.HDT && typeof global.HDT.escapeHtml === 'function') return global.HDT.escapeHtml(v);
    return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function pad2(n) {
    return String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, '0');
  }

  function getExamById(idOrCode) {
    const key = String(idOrCode || '').trim().toLowerCase();
    return EXAMS.find(e => e.id === key || e.code === key) || EXAMS[0];
  }

  function computeRemaining(exam, nowMs) {
    const now = typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now();
    if (!exam || exam.status === 'unannounced' || !exam.targetIso) {
      return {
        phase: 'unannounced',
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        totalSeconds: 0,
        targetMs: 0
      };
    }

    const targetMs = Date.parse(exam.targetIso);
    if (!Number.isFinite(targetMs)) {
      return { phase: 'unannounced', days: 0, hours: 0, minutes: 0, seconds: 0, totalSeconds: 0, targetMs: 0 };
    }

    const parsedEnd = exam.endIso ? Date.parse(exam.endIso) : NaN;
    const endMs = Number.isFinite(parsedEnd) ? parsedEnd : (targetMs + 24 * 60 * 60 * 1000 - 1000);

    if (now >= targetMs && now <= endMs) {
      return { phase: 'exam_day', days: 0, hours: 0, minutes: 0, seconds: 0, totalSeconds: 0, targetMs };
    }
    if (now > endMs) {
      return { phase: 'passed', days: 0, hours: 0, minutes: 0, seconds: 0, totalSeconds: 0, targetMs };
    }

    const diffSec = Math.max(0, Math.floor((targetMs - now) / 1000));
    const days = Math.floor(diffSec / 86400);
    const hours = Math.floor((diffSec % 86400) / 3600);
    const minutes = Math.floor((diffSec % 3600) / 60);
    const seconds = diffSec % 60;

    return { phase: 'upcoming', days, hours, minutes, seconds, totalSeconds: diffSec, targetMs };
  }

  function buildShareText(exam, nowMs) {
    const rem = computeRemaining(exam, nowMs);
    if (rem.phase === 'upcoming') {
      return `Còn ${rem.days} ngày nữa đến ${exam.name} (${exam.statusLabel.toLowerCase()}: ${exam.dateDisplay}). Cùng ôn thi miễn phí trên HDT Study: ${SITE_SHARE_URL}`;
    }
    if (rem.phase === 'exam_day') {
      return `Hôm nay diễn ra ${exam.name}! Chúc các bạn thí sinh bình tĩnh, tự tin làm bài thật tốt — ${SITE_SHARE_URL}`;
    }
    return `Theo dõi lịch thi & kho tài liệu ôn thi miễn phí ${exam.name} tại HDT Study: ${SITE_SHARE_URL}`;
  }

  // =========================================================================
  // Single Shared Timer Registry (ZERO duplicate timers + pauses when hidden)
  // =========================================================================
  const mountedWidgets = new Set();
  let sharedTimerId = null;
  let visibilityBound = false;

  function updateAllWidgets() {
    if (typeof document !== 'undefined' && document.hidden) return;
    const now = Date.now();
    mountedWidgets.forEach(w => {
      if (!w.root || (typeof document !== 'undefined' && !document.body.contains(w.root))) {
        mountedWidgets.delete(w);
        return;
      }
      w.updateNumbers(now);
    });
    if (!mountedWidgets.size && sharedTimerId !== null) {
      clearInterval(sharedTimerId);
      sharedTimerId = null;
    }
  }

  function ensureSharedTimer() {
    if (typeof document === 'undefined') return;
    if (!visibilityBound) {
      visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (sharedTimerId !== null) {
            clearInterval(sharedTimerId);
            sharedTimerId = null;
          }
        } else if (mountedWidgets.size) {
          updateAllWidgets();
          if (sharedTimerId === null) {
            sharedTimerId = setInterval(updateAllWidgets, 1000);
          }
        }
      });
    }
    if (!document.hidden && sharedTimerId === null && mountedWidgets.size) {
      sharedTimerId = setInterval(updateAllWidgets, 1000);
    }
  }

  function getActiveTimerCount() {
    return sharedTimerId !== null ? 1 : 0;
  }

  // =========================================================================
  // Lucide-style Crisp Inline Icons (Zero external icon dependency)
  // =========================================================================
  const ICONS = {
    calendar: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    clock: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    share: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.9 7.6-4.4M8.2 13.1l7.6 4.4"/></svg>',
    bell: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    book: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M8 7h8M8 11h6"/></svg>'
  };

  // =========================================================================
  // Mount Countdown Widget (Full on Homepage or Compact on My Study Space)
  // =========================================================================
  function mountCountdown(containerEl, opts) {
    if (!containerEl) return null;
    const options = opts || {};
    const compact = Boolean(options.compact);
    const showAnnouncements = Boolean(options.showAnnouncements);
    let selectedId = getExamById(options.defaultExamId || 'tn-thpt-2027').id;

    // Remove any previous instance on the same container (prevent duplicate timers/listeners)
    mountedWidgets.forEach(w => { if (w.root === containerEl) mountedWidgets.delete(w); });

    function render() {
      const exam = getExamById(selectedId);
      const rem = computeRemaining(exam, Date.now());
      const badgeCls = exam.status === 'official' ? 'is-official' : exam.status === 'estimated' ? 'is-estimated' : 'is-unannounced';

      const pillsHtml = EXAMS.map(e => `
        <button class="cd-pill${e.id === exam.id ? ' is-active' : ''}${e.status === 'unannounced' ? ' is-muted' : ''}"
          type="button" data-cd-exam="${esc(e.id)}" aria-pressed="${e.id === exam.id ? 'true' : 'false'}">
          ${esc(e.short)}
        </button>`).join('');

      let clockHtml = '';
      if (rem.phase === 'upcoming') {
        clockHtml = `
          <div class="cd-digits" aria-label="Thời gian đếm ngược đến ${esc(exam.name)}">
            <div class="cd-unit"><strong data-cd-days>${rem.days}</strong><span>Ngày</span></div>
            <span class="cd-sep" aria-hidden="true">:</span>
            <div class="cd-unit"><strong data-cd-hours>${pad2(rem.hours)}</strong><span>Giờ</span></div>
            <span class="cd-sep" aria-hidden="true">:</span>
            <div class="cd-unit"><strong data-cd-mins>${pad2(rem.minutes)}</strong><span>Phút</span></div>
            <span class="cd-sep" aria-hidden="true">:</span>
            <div class="cd-unit"><strong data-cd-secs>${pad2(rem.seconds)}</strong><span>Giây</span></div>
          </div>`;
      } else if (rem.phase === 'exam_day') {
        clockHtml = `
          <div class="cd-state-banner is-exam-day">
            <strong>Hôm nay là ngày thi ${esc(exam.short)}!</strong>
            <span>Chúc bạn giữ tâm lý bình tĩnh, đọc kỹ đề và làm bài thật tự tin.</span>
          </div>`;
      } else if (rem.phase === 'passed') {
        clockHtml = `
          <div class="cd-state-banner is-passed">
            <strong>Mốc thi ${esc(exam.dateDisplay)} đã hoàn thành.</strong>
            <span>Theo dõi đợt thi kế tiếp hoặc thông báo mới tại nguồn chính thức bên dưới.</span>
          </div>`;
      } else {
        clockHtml = `
          <div class="cd-state-banner is-unannounced">
            <strong>Chưa công bố lịch thi chính thức 2027</strong>
            <span>HDT Study không đặt đồng hồ đếm ngược giả — sẽ tự động mở đếm ngược ngay khi đơn vị tổ chức công bố lịch.</span>
          </div>`;
      }

      const announcementsHtml = showAnnouncements ? `
        <div class="cd-ann-box">
          <div class="cd-ann-head">
            <span class="cd-ann-title">${ICONS.bell} Thông tin kỳ thi 2027 đã xác minh</span>
            <span class="cd-ann-verified">Cập nhật: 28/12/2026</span>
          </div>
          <div class="cd-ann-list">
            ${ANNOUNCEMENTS.map(a => `
              <article class="cd-ann-item">
                <div class="cd-ann-meta">
                  <span class="cd-ann-tag">${esc(a.tag)}</span>
                  <span class="cd-status-chip is-${esc(a.status)}">${esc(a.statusLabel)}</span>
                  <a class="cd-ann-source" href="${esc(a.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(a.sourceLabel)} ↗</a>
                </div>
                <h4>${esc(a.title)}</h4>
                <p>${esc(a.summary)}</p>
              </article>`).join('')}
          </div>
        </div>` : '';

      containerEl.innerHTML = `
        <div class="cd-card${compact ? ' is-compact' : ''}" data-cd-phase="${esc(rem.phase)}">
          <div class="cd-top">
            <div class="cd-heading">
              <div class="cd-kicker-row">
                <span class="cd-kicker">${ICONS.clock} ĐẾM NGƯỢC KỲ THI 2027</span>
                <span class="cd-status-chip ${badgeCls}">${esc(exam.statusLabel)}</span>
              </div>
              <h${compact ? '3' : '2'} class="cd-title">${esc(exam.name)}</h${compact ? '3' : '2'}>
              <div class="cd-date-line">
                ${ICONS.calendar}
                <strong>${esc(exam.dateDisplay)}</strong>
                <span class="cd-dot" aria-hidden="true">·</span>
                <a href="${esc(exam.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="cd-source-link">Nguồn: ${esc(exam.sourceLabel)} ↗</a>
              </div>
            </div>
            <div class="cd-actions-top">
              <button class="btn btn-ghost btn-sm cd-share-btn" type="button" data-cd-share aria-label="Chia sẻ đồng hồ đếm ngược ${esc(exam.short)}">
                ${ICONS.share} <span>Chia sẻ</span>
              </button>
            </div>
          </div>

          <div class="cd-pills" role="group" aria-label="Chọn kỳ thi đếm ngược">${pillsHtml}</div>

          <div class="cd-body">
            ${clockHtml}
            <div class="cd-side">
              <p class="cd-encourage">${esc(exam.encouragement)}</p>
              <p class="cd-note">${esc(exam.timeNote)}</p>
              <div class="cd-cta-row">
                <a class="btn btn-primary btn-sm" href="${esc(exam.docsHref)}">${ICONS.book} Khám phá tài liệu ôn thi →</a>
                ${!compact ? `<a class="btn btn-secondary btn-sm" href="tai-lieu-cua-toi.html">Lập kế hoạch ôn tập</a>` : ''}
              </div>
            </div>
          </div>
          ${announcementsHtml}
        </div>`;

      // Bind switcher pills
      containerEl.querySelectorAll('[data-cd-exam]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedId = btn.dataset.cdExam;
          render();
        });
      });

      // Bind Share Countdown
      containerEl.querySelector('[data-cd-share]')?.addEventListener('click', async () => {
        const text = buildShareText(exam, Date.now());
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          try {
            await navigator.share({ title: `Đếm ngược ${exam.name} — HDT Study`, text, url: SITE_SHARE_URL });
            return;
          } catch (e) {
            if (e && e.name === 'AbortError') return;
          }
        }
        try {
          await navigator.clipboard.writeText(text);
          if (global.HDT && global.HDT.toast) global.HDT.toast('Đã sao chép nội dung đếm ngược để chia sẻ');
        } catch {
          if (typeof window !== 'undefined') window.prompt('Sao chép nội dung chia sẻ:', text);
        }
      });
    }

    const widgetRef = {
      root: containerEl,
      updateNumbers(nowMs) {
        const exam = getExamById(selectedId);
        const rem = computeRemaining(exam, nowMs);
        const card = containerEl.querySelector('.cd-card');
        if (!card) return;
        if (card.dataset.cdPhase !== rem.phase) {
          render();
          return;
        }
        if (rem.phase !== 'upcoming') return;
        const dEl = containerEl.querySelector('[data-cd-days]');
        const hEl = containerEl.querySelector('[data-cd-hours]');
        const mEl = containerEl.querySelector('[data-cd-mins]');
        const sEl = containerEl.querySelector('[data-cd-secs]');
        if (dEl) dEl.textContent = String(rem.days);
        if (hEl) hEl.textContent = pad2(rem.hours);
        if (mEl) mEl.textContent = pad2(rem.minutes);
        if (sEl) sEl.textContent = pad2(rem.seconds);
      },
      destroy() {
        mountedWidgets.delete(widgetRef);
      }
    };

    render();
    mountedWidgets.add(widgetRef);
    ensureSharedTimer();
    return widgetRef;
  }

  function autoHydrate() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('[data-hdt-countdown]').forEach(el => {
      if (el.dataset.cdHydrated === '1') return;
      el.dataset.cdHydrated = '1';
      mountCountdown(el, {
        defaultExamId: el.dataset.exam || 'tn-thpt-2027',
        compact: el.dataset.compact === 'true',
        showAnnouncements: el.dataset.announcements === 'true'
      });
    });
  }

  const HDTCountdown = {
    VERSION: '1.0.0',
    TIMEZONE,
    EXAMS,
    ANNOUNCEMENTS,
    getExamById,
    computeRemaining,
    buildShareText,
    mountCountdown,
    autoHydrate,
    getActiveTimerCount
  };

  global.HDTCountdown = HDTCountdown;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HDTCountdown;
  }

  if (typeof document !== 'undefined') {
    // Hydrate immediately if placeholders are already parsed above this script tag (zero wait for external fonts!)
    autoHydrate();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoHydrate);
  }
})(typeof window !== 'undefined' ? window : globalThis);
