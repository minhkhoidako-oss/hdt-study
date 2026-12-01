/* HDT Study V2.0 — Personal Library Module (Upgrade 03)
 * Schema-versioned localStorage for Bookmarks, Recently Viewed, Reading Progress (direct PDF only)
 * + Smart Related Documents engine + Cross-tab & UI sync.
 * Zero login · Zero backend · Zero PDF blob storage · Resilient against corrupt/blocked storage.
 */
(function (global) {
  'use strict';

  const H = global.HDT;
  if (!H) return;

  const STORAGE_KEY = 'hdt_personal_library_v1';
  const SCHEMA_VERSION = 1;
  const MAX_BOOKMARKS = 100;
  const MAX_HISTORY = 30;
  const MAX_PROGRESS = 50;

  let storageAvailable = true;
  let memoryStore = emptyStore();

  function emptyStore() {
    return { version: SCHEMA_VERSION, bookmarks: [], history: [], progress: {} };
  }

  function cleanStr(v, maxLen) {
    return String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen || 200);
  }

  function sanitizeItem(raw, tsKey) {
    if (!raw || typeof raw !== 'object') return null;
    const slug = H.slugifyVi(raw.slug || raw.title || '');
    if (!slug) return null;
    const item = {
      slug,
      id: cleanStr(raw.id || '', 60),
      title: cleanStr(raw.title || 'Tài liệu HDT Study', 200),
      subject: H.normalizeSubject(raw.subject || ''),
      grade: cleanStr(raw.grade || '12', 12),
      type: cleanStr(raw.type || 'Tài liệu', 60),
      exam: cleanStr(raw.exam || '', 60),
      file: cleanStr(raw.file || 'PDF', 40)
    };
    const ts = Number(raw[tsKey]);
    item[tsKey] = Number.isFinite(ts) && ts > 0 ? ts : Date.now();
    return item;
  }

  function sanitizeStore(parsed) {
    const out = emptyStore();
    if (!parsed || typeof parsed !== 'object') return out;

    if (Array.isArray(parsed.bookmarks)) {
      const seen = new Set();
      for (let i = 0; i < parsed.bookmarks.length && out.bookmarks.length < MAX_BOOKMARKS; i++) {
        const it = sanitizeItem(parsed.bookmarks[i], 'savedAt');
        if (it && !seen.has(it.slug)) {
          seen.add(it.slug);
          out.bookmarks.push(it);
        }
      }
      out.bookmarks.sort((a, b) => b.savedAt - a.savedAt);
    }

    if (Array.isArray(parsed.history)) {
      const seen = new Set();
      for (let i = 0; i < parsed.history.length && out.history.length < MAX_HISTORY; i++) {
        const it = sanitizeItem(parsed.history[i], 'viewedAt');
        if (it && !seen.has(it.slug)) {
          seen.add(it.slug);
          out.history.push(it);
        }
      }
      out.history.sort((a, b) => b.viewedAt - a.viewedAt);
    }

    if (parsed.progress && typeof parsed.progress === 'object') {
      const entries = Object.entries(parsed.progress)
        .map(([k, v]) => {
          const slug = H.slugifyVi(k);
          if (!slug || !v || typeof v !== 'object') return null;
          const page = Math.max(1, Math.floor(Number(v.page) || 0));
          const totalPages = Math.max(0, Math.floor(Number(v.totalPages) || 0));
          const updatedAt = Number(v.updatedAt) || Date.now();
          if (!page) return null;
          return [slug, { page, totalPages, updatedAt }];
        })
        .filter(Boolean)
        .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
        .slice(0, MAX_PROGRESS);
      out.progress = Object.fromEntries(entries);
    }

    return out;
  }

  function readStore() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      storageAvailable = true;
      if (!raw) return memoryStore;
      const parsed = JSON.parse(raw);
      memoryStore = sanitizeStore(parsed);
      return memoryStore;
    } catch (err) {
      // Distinguish corrupt JSON from unavailable storage
      try {
        const testKey = '__hdt_storage_probe__';
        global.localStorage.setItem(testKey, '1');
        global.localStorage.removeItem(testKey);
        storageAvailable = true;
        // Storage works, so JSON was corrupt -> reset cleanly
        memoryStore = emptyStore();
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryStore));
      } catch (e) {
        storageAvailable = false;
      }
      return memoryStore;
    }
  }

  function writeStore(store) {
    memoryStore = sanitizeStore(store);
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryStore));
      storageAvailable = true;
    } catch (err) {
      storageAvailable = false;
    }
    notifyChange();
  }

  function notifyChange() {
    syncAllUI();
    try {
      global.dispatchEvent(new CustomEvent('hdt:library-change', { detail: getCounts() }));
    } catch (e) {}
  }

  function docToSnapshot(doc, tsKey) {
    return sanitizeItem({
      slug: doc.slug || H.slugifyVi(doc.title),
      id: doc.id,
      title: doc.title,
      subject: doc.subject,
      grade: doc.grade,
      type: doc.type,
      exam: doc.exam || (Array.isArray(doc.examCodes) ? doc.examCodes.join(',') : ''),
      file: doc.file || doc.formatLabel || 'PDF',
      [tsKey]: Date.now()
    }, tsKey);
  }

  // Bookmarks API
  function getBookmarks() {
    return [...readStore().bookmarks];
  }

  function isBookmarked(slug) {
    const s = H.slugifyVi(slug || '');
    if (!s) return false;
    return readStore().bookmarks.some(b => b.slug === s);
  }

  function toggleBookmark(docOrSlug) {
    const store = readStore();
    const slug = typeof docOrSlug === 'string'
      ? H.slugifyVi(docOrSlug)
      : H.slugifyVi(docOrSlug?.slug || docOrSlug?.title || '');
    if (!slug) return { saved: false };

    const exists = store.bookmarks.some(b => b.slug === slug);
    if (exists) {
      store.bookmarks = store.bookmarks.filter(b => b.slug !== slug);
      writeStore(store);
      if (typeof H.track === 'function') H.track('document_save', { action: 'remove' });
      return { saved: false, slug };
    }

    const snap = typeof docOrSlug === 'object' && docOrSlug
      ? docToSnapshot(docOrSlug, 'savedAt')
      : sanitizeItem({ slug, title: slug, savedAt: Date.now() }, 'savedAt');
    if (!snap) return { saved: false };

    store.bookmarks = [snap, ...store.bookmarks.filter(b => b.slug !== snap.slug)].slice(0, MAX_BOOKMARKS);
    writeStore(store);
    if (typeof H.track === 'function') H.track('document_save', { action: 'save', subject: snap.subject || '' });
    return { saved: true, slug: snap.slug };
  }

  function removeBookmark(slug) {
    const s = H.slugifyVi(slug || '');
    if (!s) return;
    const store = readStore();
    const before = store.bookmarks.length;
    store.bookmarks = store.bookmarks.filter(b => b.slug !== s);
    if (store.bookmarks.length !== before) writeStore(store);
  }

  // Recently Viewed API
  function getHistory() {
    return [...readStore().history];
  }

  function recordView(doc) {
    if (!doc || !doc.title) return;
    const snap = docToSnapshot(doc, 'viewedAt');
    if (!snap) return;
    const store = readStore();
    store.history = [snap, ...store.history.filter(h => h.slug !== snap.slug)].slice(0, MAX_HISTORY);
    writeStore(store);
  }

  function removeHistoryItem(slug) {
    const s = H.slugifyVi(slug || '');
    if (!s) return;
    const store = readStore();
    const before = store.history.length;
    store.history = store.history.filter(h => h.slug !== s);
    if (store.history.length !== before) writeStore(store);
  }

  function clearHistory() {
    const store = readStore();
    store.history = [];
    writeStore(store);
  }

  // Reading Progress API (ONLY for direct PDF viewer where real page number is known)
  function getProgress(slug) {
    const s = H.slugifyVi(slug || '');
    if (!s) return null;
    return readStore().progress[s] || null;
  }

  function saveProgress(slug, page, totalPages) {
    const s = H.slugifyVi(slug || '');
    const p = Math.max(1, Math.floor(Number(page) || 0));
    const total = Math.max(0, Math.floor(Number(totalPages) || 0));
    if (!s || !p) return;
    const store = readStore();
    store.progress[s] = { page: p, totalPages: total, updatedAt: Date.now() };
    writeStore(store);
  }

  function clearProgress(slug) {
    const s = H.slugifyVi(slug || '');
    if (!s) return;
    const store = readStore();
    if (store.progress[s]) {
      delete store.progress[s];
      writeStore(store);
    }
  }

  function getCounts() {
    const s = readStore();
    return { bookmarks: s.bookmarks.length, history: s.history.length };
  }

  function formatRelativeTime(ts) {
    const diffMs = Date.now() - Number(ts || 0);
    if (!Number.isFinite(diffMs) || diffMs < 0) return 'Vừa xem';
    const min = Math.floor(diffMs / 60000);
    if (min < 1) return 'Vừa xem';
    if (min < 60) return `${min} phút trước`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} giờ trước`;
    const day = Math.floor(hr / 24);
    if (day === 1) return 'Hôm qua';
    if (day < 7) return `${day} ngày trước`;
    try {
      return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(ts));
    } catch (e) {
      return '';
    }
  }

  // Clean shareable URL (always uses canonical Production origin on prod/legacy hosts; removes tracking params)
  function cleanShareUrl(doc) {
    const host = (global.location && global.location.hostname || '').toLowerCase();
    const isProdOrLegacy = !host || host === 'tailieu.hdt.io.vn' || host === 'hdt-study.pages.dev';
    const origin = isProdOrLegacy
      ? 'https://tailieu.hdt.io.vn'
      : ((global.location && global.location.origin && global.location.origin !== 'null')
        ? global.location.origin
        : 'https://tailieu.hdt.io.vn');
    const slug = doc?.slug || H.slugifyVi(doc?.title || '');
    return `${origin}/tai-lieu/${encodeURIComponent(slug)}`;
  }

  // Smart Related Documents Engine (multi-signal, zero duplicates, fallback safe)
  const VI_STOPWORDS = new Set([
    'tai', 'lieu', 'on', 'thi', 'lop', 'mon', 'va', 'cua', 'cho', 'trong', 'cac', 'nhung',
    'tu', 'den', 'voi', 'theo', 'phan', 'chuong', 'bai', 'tap', 'de', 'nam', 'moi', 'pdf',
    'hdt', 'study', 'thpt', 'tong', 'hop', 'kien', 'thuc', 'chuyen', 'co', 'dap', 'an'
  ]);

  function extractKeywords(text) {
    return new Set(
      H.normalizeText(text || '')
        .split(' ')
        .filter(w => w.length >= 2 && !VI_STOPWORDS.has(w))
    );
  }

  function getRelated(allDocs, currentDoc, limit) {
    const max = limit || 6;
    if (!Array.isArray(allDocs) || !currentDoc) return [];

    const curSlug = currentDoc.slug || H.slugifyVi(currentDoc.title);
    const curSub = H.normalizeText(currentDoc.subject);
    const curGrade = String(currentDoc.grade || '');
    const curType = H.normalizeText(currentDoc.type);
    const curExams = new Set(currentDoc.examCodes || []);
    const curKw = extractKeywords(`${currentDoc.title} ${currentDoc.tags || ''} ${currentDoc.desc || ''}`);

    const seen = new Set([curSlug]);
    const candidates = [];

    allDocs.forEach((doc, idx) => {
      if (!doc || !doc.title) return;
      const slug = doc.slug || H.slugifyVi(doc.title);
      if (!slug || seen.has(slug) || String(doc.id) === String(currentDoc.id)) return;
      seen.add(slug);

      let score = 0;
      if (curSub && H.normalizeText(doc.subject) === curSub) score += 40;
      if (curGrade && String(doc.grade || '') === curGrade) score += 18;
      if (curType && H.normalizeText(doc.type) === curType) score += 14;

      const docExams = doc.examCodes || [];
      if (docExams.some(e => curExams.has(e))) score += 26;

      // Title + tag keyword similarity
      if (curKw.size) {
        const kw = extractKeywords(`${doc.title} ${doc.tags || ''}`);
        let overlap = 0;
        kw.forEach(w => { if (curKw.has(w)) overlap++; });
        if (overlap > 0) {
          const union = curKw.size + kw.size - overlap;
          score += Math.round((overlap / Math.max(1, union)) * 34) + Math.min(12, overlap * 3);
        }
      }

      if (doc.featured) score += 4;
      if (doc.hot) score += 3;

      candidates.push({ doc, score, idx });
    });

    candidates.sort((a, b) =>
      b.score - a.score ||
      String(b.doc.publishedAt || '').localeCompare(String(a.doc.publishedAt || '')) ||
      b.idx - a.idx
    );

    return candidates.slice(0, max).map(c => c.doc);
  }

  // UI Sync Helpers (Header counter badges + all bookmark buttons across page)
  const BM_ICON_OUTLINE = `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v16l-6-3.8-6 3.8v-16Z"/></svg>`;
  const BM_ICON_FILLED = `<svg class="ui-icon is-filled" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v16l-6-3.8-6 3.8v-16Z"/></svg>`;

  function syncButton(btn) {
    const slug = btn.dataset.bookmarkSlug || '';
    const saved = isBookmarked(slug);
    btn.classList.toggle('is-saved', saved);
    btn.setAttribute('aria-pressed', String(saved));
    const title = btn.dataset.bookmarkTitle || 'tài liệu';
    btn.setAttribute('aria-label', saved ? `Bỏ lưu ${title}` : `Lưu ${title}`);
    btn.setAttribute('title', saved ? 'Đã lưu — bấm để bỏ lưu' : 'Lưu vào Tài liệu của tôi');
    const ico = btn.querySelector('.bm-ico');
    if (ico) ico.innerHTML = saved ? BM_ICON_FILLED : BM_ICON_OUTLINE;
    const lbl = btn.querySelector('.bm-label');
    if (lbl) lbl.textContent = saved ? 'Đã lưu' : 'Lưu tài liệu';
  }

  function syncAllUI() {
    const counts = getCounts();
    document.querySelectorAll('[data-library-badge]').forEach(el => {
      el.textContent = String(counts.bookmarks);
      el.hidden = counts.bookmarks === 0;
    });
    document.querySelectorAll('[data-bookmark-slug]').forEach(syncButton);
  }

  function bindGlobalEvents() {
    // Capture bookmark clicks cleanly without triggering parent card links or modal
    document.addEventListener('click', e => {
      const btn = e.target && e.target.closest ? e.target.closest('[data-bookmark-slug]') : null;
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();

      const docData = {
        slug: btn.dataset.bookmarkSlug || '',
        id: btn.dataset.bookmarkId || '',
        title: btn.dataset.bookmarkTitle || '',
        subject: btn.dataset.bookmarkSubject || '',
        grade: btn.dataset.bookmarkGrade || '12',
        type: btn.dataset.bookmarkType || 'Tài liệu',
        exam: btn.dataset.bookmarkExam || '',
        file: btn.dataset.bookmarkFile || 'PDF'
      };
      const res = toggleBookmark(docData);
      if (!storageAvailable) {
        H.toast('Trình duyệt đang chặn lưu trữ cục bộ (chế độ ẩn danh/hạn chế).');
      } else {
        H.toast(res.saved ? 'Đã lưu vào Tài liệu của tôi' : 'Đã bỏ lưu tài liệu');
      }
    });

    // Cross-tab synchronization
    global.addEventListener('storage', e => {
      if (e.key === STORAGE_KEY || e.key === null) {
        readStore();
        notifyChange();
      }
    });

    syncAllUI();
  }

  global.HDTLibrary = {
    SCHEMA_VERSION,
    STORAGE_KEY,
    isStorageAvailable: () => { readStore(); return storageAvailable; },
    getBookmarks,
    isBookmarked,
    toggleBookmark,
    removeBookmark,
    getHistory,
    recordView,
    removeHistoryItem,
    clearHistory,
    getProgress,
    saveProgress,
    clearProgress,
    getCounts,
    formatRelativeTime,
    cleanShareUrl,
    getRelated,
    syncAllUI,
    BM_ICON_OUTLINE,
    BM_ICON_FILLED
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGlobalEvents);
  } else {
    bindGlobalEvents();
  }
})(window);
