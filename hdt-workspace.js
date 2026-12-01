/* HDT Study V2.0 — Personal Study Workspace ("Góc học tập của tôi")
 * Isomorphic vanilla JS: runs in browsers (window.HDTWorkspace) and Node.js QA (module.exports).
 * Reuses window.HDT, window.HDTLibrary, window.HDTSmart, and integrates optionally with
 * window.HDTFocus, window.HDTEcosystem, and window.HDTPwa.
 *
 * Privacy & Honesty Principles:
 * - 100% client-side localStorage (key: 'hdt_workspace_v1', v1), zero login, zero credentials/tokens/PDF bytes.
 * - Graceful in-memory fallback when localStorage is blocked, full, or corrupt.
 * - Explicit manual toggle ONLY for "Đã học xong" (never auto-marked from viewing a PDF).
 * - Zero fabricated exam dates, scores, ranks, admission odds, or AI tutor claims.
 * - Strict XSS escaping via HDT.escapeHtml and safe JSON import/export (<= 256 KB, atomic rollback).
 */
(function (global) {
  'use strict';

  const H = global.HDT || (typeof require === 'function' ? require('./hdt-core.js') : null);
  if (!H) return;

  const SCHEMA_VERSION = 1;
  const STORAGE_KEY = 'hdt_workspace_v1';
  const MAX_COLLECTIONS = 40;
  const MAX_COLLECTION_DOCS = 200;
  const MAX_TASKS = 300;
  const MAX_STUDIED_IDS = 500;
  const MAX_IMPORT_BYTES = 256 * 1024; // 256 KB strict cap

  const VALID_PRIORITIES = new Set(['high', 'normal', 'low']);
  const VALID_COLORS = new Set(['blue', 'emerald', 'amber', 'rose', 'violet', 'cyan']);
  const VALID_ICONS = new Set(['folder', 'book', 'star', 'target', 'layers', 'bookmark']);
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const SENSITIVE_KEY_RE = /(token|secret|password|passwd|credential|admin|cookie|session|auth|apikey|api_key|bearer|pdfbytes|pdfdata|blob)/i;

  const COLLECTION_COLORS = [
    { id: 'blue', label: 'Xanh dương' },
    { id: 'emerald', label: 'Xanh lá' },
    { id: 'amber', label: 'Vàng ấm' },
    { id: 'rose', label: 'Hồng san hô' },
    { id: 'violet', label: 'Tím nhẹ' },
    { id: 'cyan', label: 'Xanh ngọc' }
  ];

  const COLLECTION_ICON_LIST = [
    { id: 'folder', label: 'Thư mục' },
    { id: 'book', label: 'Sách học' },
    { id: 'star', label: 'Trọng tâm' },
    { id: 'target', label: 'Mục tiêu' },
    { id: 'layers', label: 'Chuyên đề' },
    { id: 'bookmark', label: 'Đánh dấu' }
  ];

  const WS_ICONS = {
    overview: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/></svg>',
    planner: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v3.5M16 3v3.5M3.5 9.5h17M9 14.5l2 2 4-4"/></svg>',
    collections: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h4l2 2.5h6A2.5 2.5 0 0 1 20.5 9.5v8A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5V7Z"/></svg>',
    focus: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 1.8M9.5 3h5M12 3v2.5"/></svg>',
    progress: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5h15M7 16v-5M12 16V7M17 16v-8.5"/></svg>',
    backup: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 5 6.5v5.5c0 4.6 3 7.8 7 9 4-1.2 7-4.4 7-9V6.5l-7-3Z"/><path d="m9.2 12.2 2 2 3.8-4"/></svg>',
    folder: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h4l2 2.5h6A2.5 2.5 0 0 1 20.5 9.5v8A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5V7Z"/></svg>',
    book: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h10.5A2.5 2.5 0 0 1 18 7v12.5H7.5A2.5 2.5 0 0 1 5 17V4.5Z"/><path d="M8.5 9h6M8.5 12.5h4.5"/></svg>',
    star: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.8Z"/></svg>',
    target: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></svg>',
    layers: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 4 8 4.5-8 4.5-8-4.5L12 4Z"/><path d="m4 12.5 8 4.5 8-4.5M4 16.5 12 21l8-4.5"/></svg>',
    bookmark: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v16l-6-3.8-6 3.8v-16Z"/></svg>',
    check: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    plus: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    trash: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M9.5 4.5h5M7 7l.8 12a1.8 1.8 0 0 0 1.8 1.5h4.8a1.8 1.8 0 0 0 1.8-1.5L17 7"/></svg>',
    edit: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4.5L19 9.5a2.1 2.1 0 0 0-3-3L5.5 17 4 20Z"/></svg>',
    info: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8.2h.01M12 11.5V16"/></svg>',
    spark: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/></svg>',
    download: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg>',
    upload: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5m0 0-4 4m4-4 4 4M5 19h14"/></svg>',
    clock: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v4.8l3.2 1.8"/></svg>',
    search: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    alert: '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 3.5 19h17L12 4Z"/><path d="M12 10v4M12 16.8h.01"/></svg>'
  };

  // =========================================================================
  // Utility & Sanitization Helpers
  // =========================================================================
  const esc = H.escapeHtml;

  function sanitizeText(value, maxLen) {
    const str = String(value ?? '')
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return str.slice(0, maxLen || 160);
  }

  function sanitizeId(value, maxLen) {
    const clean = String(value ?? '')
      .replace(/[\u0000-\u001F\u007F<>'"`]/g, '')
      .trim()
      .slice(0, maxLen || 96);
    if (!clean || FORBIDDEN_KEYS.has(clean)) return '';
    return clean;
  }

  function generateId(prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    const ts = Date.now().toString(36);
    return `${prefix}_${ts}_${rand}`;
  }

  function utf8ByteLength(str) {
    const s = String(str ?? '');
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(s).length;
    }
    if (typeof Buffer !== 'undefined' && typeof Buffer.byteLength === 'function') {
      return Buffer.byteLength(s, 'utf8');
    }
    let bytes = 0;
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      if (code < 0x80) bytes += 1;
      else if (code < 0x800) bytes += 2;
      else if (code >= 0xd800 && code <= 0xdbff) {
        bytes += 4;
        i++;
      } else bytes += 3;
    }
    return bytes;
  }

  function formatLocalDate(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function todayIso() {
    return formatLocalDate(new Date());
  }

  function isValidIsoDate(str) {
    const m = String(str || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return false;
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (y < 2000 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
    const dt = new Date(y, mo - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
  }

  function parseIsoLocal(iso) {
    if (!isValidIsoDate(iso)) return new Date();
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDaysIso(iso, offsetDays) {
    const base = parseIsoLocal(iso);
    base.setDate(base.getDate() + Number(offsetDays || 0));
    return formatLocalDate(base);
  }

  function startOfWeekIso(iso) {
    const dt = parseIsoLocal(iso);
    const day = dt.getDay(); // 0=Sun, 1=Mon
    const diff = day === 0 ? -6 : 1 - day;
    dt.setDate(dt.getDate() + diff);
    return formatLocalDate(dt);
  }

  function formatViDate(iso) {
    if (!isValidIsoDate(iso)) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  function formatViShortDate(iso) {
    if (!isValidIsoDate(iso)) return '';
    const [, m, d] = iso.split('-');
    return `${d}/${m}`;
  }

  const VI_WEEKDAYS_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const VI_WEEKDAYS_FULL = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

  function weekdayShort(iso) {
    return VI_WEEKDAYS_SHORT[parseIsoLocal(iso).getDay()];
  }

  function weekdayFull(iso) {
    return VI_WEEKDAYS_FULL[parseIsoLocal(iso).getDay()];
  }

  function stableDocId(docOrId) {
    if (!docOrId) return '';
    if (typeof docOrId === 'string') return sanitizeId(docOrId, 120);
    if (typeof docOrId === 'object') {
      const candidate = docOrId.id || docOrId.driveId || docOrId.slug || H.slugifyVi(docOrId.title || '');
      return sanitizeId(candidate, 120);
    }
    return '';
  }

  function normalizeTaskSubject(subject) {
    const raw = sanitizeText(subject, 48);
    if (!raw) return 'Tổng hợp';
    return H.normalizeSubject(raw);
  }

  function clampInt(val, min, max, fallback) {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function validTimestamp(val, fallback) {
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : (fallback ?? Date.now());
  }

  // =========================================================================
  // Unified Local Storage Layer (hdt_workspace_v1, SCHEMA_VERSION = 1)
  // =========================================================================
  let storageAvailable = true;
  let memoryState = defaultState();
  const mountedInstances = new Set();

  function defaultState() {
    return {
      v: SCHEMA_VERSION,
      collections: [],
      studiedIds: [],
      tasks: [],
      goals: {
        weeklyTasks: 6,
        weeklyMinutes: 180
      },
      updatedAt: 0
    };
  }

  function sanitizeCollection(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = sanitizeText(raw.name, 60);
    if (!name) return null;
    const id = sanitizeId(raw.id, 64) || generateId('col');
    const color = VALID_COLORS.has(String(raw.color || '')) ? String(raw.color) : 'blue';
    const icon = VALID_ICONS.has(String(raw.icon || '')) ? String(raw.icon) : 'folder';
    const docIds = Array.isArray(raw.docIds)
      ? [...new Set(raw.docIds.map(x => sanitizeId(x, 120)).filter(Boolean))].slice(0, MAX_COLLECTION_DOCS)
      : [];
    return {
      id,
      name,
      color,
      icon,
      docIds,
      createdAt: validTimestamp(raw.createdAt, Date.now())
    };
  }

  function sanitizeTask(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const title = sanitizeText(raw.title, 160);
    if (!title) return null;
    const id = sanitizeId(raw.id, 64) || generateId('tsk');
    const subject = normalizeTaskSubject(raw.subject);
    const dueDate = isValidIsoDate(raw.dueDate) ? String(raw.dueDate).trim() : todayIso();
    const durationMin = clampInt(raw.durationMin, 5, 300, 30);
    const priority = VALID_PRIORITIES.has(String(raw.priority || '')) ? String(raw.priority) : 'normal';
    const docId = sanitizeId(raw.docId, 120);
    const docTitle = docId ? sanitizeText(raw.docTitle, 180) : '';
    const done = Boolean(raw.done);
    const createdAt = validTimestamp(raw.createdAt, Date.now());
    const completedAt = done ? validTimestamp(raw.completedAt, createdAt) : null;
    return {
      id,
      title,
      subject,
      dueDate,
      durationMin,
      priority,
      docId,
      docTitle,
      done,
      completedAt,
      createdAt
    };
  }

  function sanitizeGoals(raw) {
    const g = raw && typeof raw === 'object' ? raw : {};
    return {
      weeklyTasks: clampInt(g.weeklyTasks, 1, 50, 6),
      weeklyMinutes: clampInt(g.weeklyMinutes, 30, 1800, 180)
    };
  }

  function sanitizeState(parsed) {
    const out = defaultState();
    if (!parsed || typeof parsed !== 'object') return out;

    if (Array.isArray(parsed.collections)) {
      const seenCol = new Set();
      for (let i = 0; i < parsed.collections.length && out.collections.length < MAX_COLLECTIONS; i++) {
        const c = sanitizeCollection(parsed.collections[i]);
        if (c && !seenCol.has(c.id)) {
          seenCol.add(c.id);
          out.collections.push(c);
        }
      }
    }

    if (Array.isArray(parsed.studiedIds)) {
      out.studiedIds = [...new Set(parsed.studiedIds.map(x => sanitizeId(x, 120)).filter(Boolean))]
        .slice(0, MAX_STUDIED_IDS);
    }

    if (Array.isArray(parsed.tasks)) {
      const seenTask = new Set();
      for (let i = 0; i < parsed.tasks.length && out.tasks.length < MAX_TASKS; i++) {
        const t = sanitizeTask(parsed.tasks[i]);
        if (t && !seenTask.has(t.id)) {
          seenTask.add(t.id);
          out.tasks.push(t);
        }
      }
    }

    out.goals = sanitizeGoals(parsed.goals);
    out.updatedAt = validTimestamp(parsed.updatedAt, 0);
    return out;
  }

  function cloneState(st) {
    return {
      v: SCHEMA_VERSION,
      collections: st.collections.map(c => ({ ...c, docIds: [...c.docIds] })),
      studiedIds: [...st.studiedIds],
      tasks: st.tasks.map(t => ({ ...t })),
      goals: { ...st.goals },
      updatedAt: st.updatedAt
    };
  }

  function resolveStorage(storageOverride) {
    if (storageOverride) return storageOverride;
    try {
      if (typeof window === 'undefined') {
        const desc = Object.getOwnPropertyDescriptor(global, 'localStorage');
        if (!desc || !('value' in desc)) return null;
        return desc.value || null;
      }
      return typeof global.localStorage !== 'undefined' ? global.localStorage : null;
    } catch (e) {
      return null;
    }
  }

  function probeStorage(store) {
    if (!store) return false;
    try {
      const probeKey = '__hdt_ws_probe__';
      store.setItem(probeKey, '1');
      store.removeItem(probeKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  function readState(storageOverride) {
    const store = resolveStorage(storageOverride);
    if (!store) {
      storageAvailable = false;
      return cloneState(memoryState);
    }
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) {
        storageAvailable = probeStorage(store);
        return cloneState(storageOverride ? defaultState() : memoryState);
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.v !== SCHEMA_VERSION) {
        // Unsupported/corrupt schema -> reset cleanly if writable
        const fresh = defaultState();
        if (!storageOverride) memoryState = fresh;
        storageAvailable = probeStorage(store);
        if (storageAvailable) {
          try { store.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch (e) { storageAvailable = false; }
        }
        return cloneState(fresh);
      }
      const clean = sanitizeState(parsed);
      if (!storageOverride) memoryState = clean;
      storageAvailable = true;
      return cloneState(clean);
    } catch (err) {
      if (probeStorage(store)) {
        // Storage works, JSON was corrupt -> recover cleanly
        storageAvailable = true;
        const fresh = defaultState();
        if (!storageOverride) memoryState = fresh;
        try { store.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch (e) { storageAvailable = false; }
        return cloneState(fresh);
      }
      storageAvailable = false;
      return cloneState(memoryState);
    }
  }

  function writeState(nextState, storageOverride) {
    const clean = sanitizeState(nextState);
    clean.updatedAt = Date.now();
    if (!storageOverride) memoryState = clean;

    const store = resolveStorage(storageOverride);
    if (!store) {
      storageAvailable = false;
      notifyWorkspaceChange();
      return false;
    }
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(clean));
      storageAvailable = true;
    } catch (err) {
      storageAvailable = false;
    }
    notifyWorkspaceChange();
    return storageAvailable;
  }

  function notifyWorkspaceChange() {
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try {
        global.dispatchEvent(new global.CustomEvent('hdt:workspace-change', {
          detail: { updatedAt: memoryState.updatedAt }
        }));
      } catch (e) {}
    }
    mountedInstances.forEach(inst => {
      try { inst.scheduleRefresh(); } catch (e) {}
    });
  }

  function isStorageAvailable(storageOverride) {
    const store = resolveStorage(storageOverride);
    if (!store) {
      storageAvailable = false;
      return false;
    }
    storageAvailable = probeStorage(store);
    return storageAvailable;
  }

  function getState(storageOverride) {
    return readState(storageOverride);
  }

  // =========================================================================
  // Tasks CRUD API
  // =========================================================================
  function getTasks(filterOpts, storageOverride) {
    // Support getTasks(storageOverride) if someone passes a storage-like object directly
    let opts = filterOpts;
    let store = storageOverride;
    if (opts && typeof opts.getItem === 'function' && typeof opts.setItem === 'function') {
      store = opts;
      opts = null;
    }
    let list = readState(store).tasks;
    if (opts && typeof opts === 'object') {
      const today = todayIso();
      if (opts.status === 'today') {
        list = list.filter(t => !t.done && t.dueDate === today);
      } else if (opts.status === 'upcoming') {
        list = list.filter(t => !t.done && t.dueDate > today);
      } else if (opts.status === 'overdue') {
        list = list.filter(t => !t.done && t.dueDate < today);
      } else if (opts.status === 'done') {
        list = list.filter(t => t.done);
      } else if (opts.status === 'pending') {
        list = list.filter(t => !t.done);
      }
      if (opts.subject && opts.subject !== 'all') {
        const normSub = H.normalizeText(normalizeTaskSubject(opts.subject));
        list = list.filter(t => H.normalizeText(t.subject) === normSub);
      }
      if (opts.date && isValidIsoDate(opts.date)) {
        list = list.filter(t => t.dueDate === opts.date);
      }
    }
    const prioWeight = { high: 0, normal: 1, low: 2 };
    return list.sort((a, b) =>
      Number(a.done) - Number(b.done) ||
      String(a.dueDate).localeCompare(String(b.dueDate)) ||
      (prioWeight[a.priority] ?? 1) - (prioWeight[b.priority] ?? 1) ||
      b.createdAt - a.createdAt
    );
  }

  function addTask(input, storageOverride) {
    if (!input || typeof input !== 'object') return null;
    const st = readState(storageOverride);
    if (st.tasks.length >= MAX_TASKS) return null;
    const task = sanitizeTask({
      ...input,
      id: sanitizeId(input.id, 64) || generateId('tsk'),
      done: Boolean(input.done),
      createdAt: Date.now()
    });
    if (!task) return null;
    st.tasks.unshift(task);
    writeState(st, storageOverride);
    return { ...task };
  }

  function updateTask(taskId, patch, storageOverride) {
    const id = sanitizeId(taskId, 64);
    if (!id || !patch || typeof patch !== 'object') return null;
    const st = readState(storageOverride);
    const idx = st.tasks.findIndex(t => t.id === id);
    if (idx === -1) return null;
    const prev = st.tasks[idx];
    const merged = sanitizeTask({
      ...prev,
      ...patch,
      id: prev.id,
      createdAt: prev.createdAt
    });
    if (!merged) return null;
    st.tasks[idx] = merged;
    writeState(st, storageOverride);
    return { ...merged };
  }

  function toggleTask(taskId, storageOverride) {
    const id = sanitizeId(taskId, 64);
    if (!id) return null;
    const st = readState(storageOverride);
    const idx = st.tasks.findIndex(t => t.id === id);
    if (idx === -1) return null;
    const t = st.tasks[idx];
    t.done = !t.done;
    t.completedAt = t.done ? Date.now() : null;
    writeState(st, storageOverride);
    return { ...t };
  }

  function deleteTask(taskId, storageOverride) {
    const id = sanitizeId(taskId, 64);
    if (!id) return false;
    const st = readState(storageOverride);
    const before = st.tasks.length;
    st.tasks = st.tasks.filter(t => t.id !== id);
    if (st.tasks.length === before) return false;
    writeState(st, storageOverride);
    return true;
  }

  // =========================================================================
  // Collections CRUD API
  // =========================================================================
  function getCollections(storageOverride) {
    return readState(storageOverride).collections;
  }

  function createCollection(input, storageOverride) {
    const raw = typeof input === 'string' ? { name: input } : input;
    if (!raw || typeof raw !== 'object') return null;
    const st = readState(storageOverride);
    if (st.collections.length >= MAX_COLLECTIONS) return null;
    const col = sanitizeCollection({
      ...raw,
      id: sanitizeId(raw.id, 64) || generateId('col'),
      createdAt: Date.now()
    });
    if (!col) return null;
    st.collections.push(col);
    writeState(st, storageOverride);
    return { ...col, docIds: [...col.docIds] };
  }

  function renameCollection(collectionId, newNameOrPatch, storageOverride) {
    const id = sanitizeId(collectionId, 64);
    if (!id) return null;
    const patch = typeof newNameOrPatch === 'string'
      ? { name: newNameOrPatch }
      : (newNameOrPatch && typeof newNameOrPatch === 'object' ? newNameOrPatch : null);
    if (!patch) return null;
    const st = readState(storageOverride);
    const idx = st.collections.findIndex(c => c.id === id);
    if (idx === -1) return null;
    const prev = st.collections[idx];
    const updated = sanitizeCollection({
      ...prev,
      ...patch,
      id: prev.id,
      docIds: prev.docIds,
      createdAt: prev.createdAt
    });
    if (!updated) return null;
    st.collections[idx] = updated;
    writeState(st, storageOverride);
    return { ...updated, docIds: [...updated.docIds] };
  }

  function deleteCollection(collectionId, storageOverride) {
    const id = sanitizeId(collectionId, 64);
    if (!id) return false;
    const st = readState(storageOverride);
    const before = st.collections.length;
    st.collections = st.collections.filter(c => c.id !== id);
    if (st.collections.length === before) return false;
    writeState(st, storageOverride);
    return true;
  }

  function addDocToCollection(collectionId, docIdOrDoc, storageOverride) {
    const colId = sanitizeId(collectionId, 64);
    const docId = stableDocId(docIdOrDoc);
    if (!colId || !docId) return null;
    const st = readState(storageOverride);
    const col = st.collections.find(c => c.id === colId);
    if (!col) return null;
    if (!col.docIds.includes(docId)) {
      if (col.docIds.length >= MAX_COLLECTION_DOCS) return null;
      col.docIds.push(docId);
      writeState(st, storageOverride);
    }
    return { ...col, docIds: [...col.docIds] };
  }

  function removeDocFromCollection(collectionId, docIdOrDoc, storageOverride) {
    const colId = sanitizeId(collectionId, 64);
    const docId = stableDocId(docIdOrDoc);
    if (!colId || !docId) return null;
    const st = readState(storageOverride);
    const col = st.collections.find(c => c.id === colId);
    if (!col) return null;
    const before = col.docIds.length;
    col.docIds = col.docIds.filter(x => x !== docId);
    if (col.docIds.length !== before) {
      writeState(st, storageOverride);
    }
    return { ...col, docIds: [...col.docIds] };
  }

  function moveDocBetweenCollections(fromCollectionId, toCollectionId, docIdOrDoc, storageOverride) {
    const fromId = sanitizeId(fromCollectionId, 64);
    const toId = sanitizeId(toCollectionId, 64);
    const docId = stableDocId(docIdOrDoc);
    if (!fromId || !toId || !docId || fromId === toId) return false;
    const st = readState(storageOverride);
    const fromCol = st.collections.find(c => c.id === fromId);
    const toCol = st.collections.find(c => c.id === toId);
    if (!fromCol || !toCol) return false;
    if (!toCol.docIds.includes(docId) && toCol.docIds.length >= MAX_COLLECTION_DOCS) return false;

    fromCol.docIds = fromCol.docIds.filter(x => x !== docId);
    if (!toCol.docIds.includes(docId)) {
      toCol.docIds.push(docId);
    }
    writeState(st, storageOverride);
    return true;
  }

  // =========================================================================
  // Explicit "Đã học xong" Toggle API (NEVER auto-triggered by viewing PDF!)
  // =========================================================================
  function isStudiedDoc(docIdOrDoc, storageOverride) {
    const docId = stableDocId(docIdOrDoc);
    if (!docId) return false;
    const st = readState(storageOverride);
    if (st.studiedIds.includes(docId)) return true;
    // Also match alternate slug/id if doc object passed
    if (docIdOrDoc && typeof docIdOrDoc === 'object') {
      const altSlug = sanitizeId(docIdOrDoc.slug, 120);
      const altDrive = sanitizeId(docIdOrDoc.driveId, 120);
      if (altSlug && st.studiedIds.includes(altSlug)) return true;
      if (altDrive && st.studiedIds.includes(altDrive)) return true;
    }
    return false;
  }

  function toggleStudiedDoc(docIdOrDoc, storageOverride) {
    const docId = stableDocId(docIdOrDoc);
    if (!docId) return false;
    const st = readState(storageOverride);
    const altKeys = new Set([docId]);
    if (docIdOrDoc && typeof docIdOrDoc === 'object') {
      const altSlug = sanitizeId(docIdOrDoc.slug, 120);
      const altDrive = sanitizeId(docIdOrDoc.driveId, 120);
      if (altSlug) altKeys.add(altSlug);
      if (altDrive) altKeys.add(altDrive);
    }

    const exists = st.studiedIds.some(x => altKeys.has(x));
    if (exists) {
      st.studiedIds = st.studiedIds.filter(x => !altKeys.has(x));
      writeState(st, storageOverride);
      return false;
    }

    st.studiedIds = [docId, ...st.studiedIds.filter(x => x !== docId)].slice(0, MAX_STUDIED_IDS);
    writeState(st, storageOverride);
    return true;
  }

  function updateGoals(patch, storageOverride) {
    if (!patch || typeof patch !== 'object') return getState(storageOverride).goals;
    const st = readState(storageOverride);
    st.goals = sanitizeGoals({ ...st.goals, ...patch });
    writeState(st, storageOverride);
    return { ...st.goals };
  }

  // =========================================================================
  // Live Document Resolution Helper (Never shows fake links for removed docs!)
  // =========================================================================
  function buildLiveDocIndex(docs) {
    const list = Array.isArray(docs) ? docs : [];
    const byId = new Map();
    const byDriveId = new Map();
    const bySlug = new Map();
    const byStable = new Map();

    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      if (!d || typeof d !== 'object') continue;
      const sid = stableDocId(d);
      if (sid) byStable.set(sid, d);
      if (d.id) byId.set(String(d.id), d);
      if (d.driveId) byDriveId.set(String(d.driveId), d);
      if (d.slug) bySlug.set(String(d.slug), d);
    }
    return { list, byId, byDriveId, bySlug, byStable };
  }

  function resolveLiveDoc(index, ref) {
    if (!index || !ref) return null;
    if (typeof ref === 'string') {
      return index.byStable.get(ref) || index.byId.get(ref) || index.byDriveId.get(ref) || index.bySlug.get(ref) || null;
    }
    const sid = stableDocId(ref);
    return (
      (ref.id && index.byId.get(String(ref.id))) ||
      (ref.driveId && index.byDriveId.get(String(ref.driveId))) ||
      (ref.slug && index.bySlug.get(String(ref.slug))) ||
      (sid && index.byStable.get(sid)) ||
      null
    );
  }

  // =========================================================================
  // Focus Stats Bridge (Optional window.HDTFocus integration, real data only)
  // =========================================================================
  function readFocusStats(overrideStats) {
    let raw = overrideStats || null;
    if (!raw && global.HDTFocus && typeof global.HDTFocus.getStats === 'function') {
      try { raw = global.HDTFocus.getStats(); } catch (e) { raw = null; }
    }
    const dailyMap = Object.create(null);
    if (raw && typeof raw === 'object') {
      const byDay = raw.dailyMinutes || raw.byDate || raw.daysMap || null;
      if (byDay && typeof byDay === 'object' && !Array.isArray(byDay)) {
        Object.keys(byDay).forEach(k => {
          if (isValidIsoDate(k)) dailyMap[k] = Math.max(0, Math.round(Number(byDay[k]) || 0));
        });
      } else if (Array.isArray(raw.last7Days)) {
        raw.last7Days.forEach(item => {
          if (item && isValidIsoDate(item.date)) {
            dailyMap[item.date] = Math.max(0, Math.round(Number(item.minutes ?? item.focusMinutes ?? 0) || 0));
          }
        });
      }
    }
    // Also read sessions if HDTFocus exposes getSessions() and dailyMap is empty
    if (!Object.keys(dailyMap).length && global.HDTFocus && typeof global.HDTFocus.getSessions === 'function') {
      try {
        const sessions = global.HDTFocus.getSessions();
        if (Array.isArray(sessions)) {
          sessions.forEach(s => {
            if (!s) return;
            const dStr = isValidIsoDate(s.date)
              ? s.date
              : (s.completedAt || s.ts ? formatLocalDate(new Date(s.completedAt || s.ts)) : '');
            const mins = Math.max(0, Math.round(Number(s.minutes ?? s.durationMin ?? 0) || 0));
            if (dStr && mins > 0) dailyMap[dStr] = (dailyMap[dStr] || 0) + mins;
          });
        }
      } catch (e) {}
    }

    const weekStart = addDaysIso(todayIso(), -6);
    let computedWeekMins = 0;
    Object.keys(dailyMap).forEach(k => {
      if (k >= weekStart && k <= todayIso()) computedWeekMins += dailyMap[k];
    });

    const weeklyMinutes = Math.max(
      0,
      Math.round(Number(raw?.weeklyMinutes ?? raw?.weekMinutes ?? raw?.minutesThisWeek ?? computedWeekMins) || 0)
    );
    const totalMinutes = Math.max(
      weeklyMinutes,
      Math.round(Number(raw?.totalMinutes ?? raw?.allTimeMinutes ?? weeklyMinutes) || 0)
    );
    const weeklySessions = Math.max(
      0,
      Math.round(Number(raw?.weeklySessions ?? raw?.weekSessions ?? raw?.sessionsThisWeek ?? raw?.totalSessions ?? 0) || 0)
    );
    const todayMinutes = Math.max(
      0,
      Math.round(Number(raw?.todayMinutes ?? dailyMap[todayIso()] ?? 0) || 0)
    );

    return {
      available: Boolean(raw || (global.HDTFocus && typeof global.HDTFocus.getStats === 'function')),
      weeklyMinutes,
      totalMinutes,
      weeklySessions,
      todayMinutes,
      dailyMap
    };
  }

  // =========================================================================
  // Healthy Progress Summary (Real Data Only — Zero Fake Scores/Ranks!)
  // =========================================================================
  function getProgressSummary(options) {
    const opts = options || {};
    const st = readState(opts.storage);
    const today = isValidIsoDate(opts.today) ? opts.today : todayIso();
    const weekDates = [];
    for (let i = 6; i >= 0; i--) {
      weekDates.push(addDaysIso(today, -i));
    }
    const weekStart = weekDates[0];

    const bookmarks = Array.isArray(opts.bookmarks)
      ? opts.bookmarks
      : (global.HDTLibrary && typeof global.HDTLibrary.getBookmarks === 'function'
        ? global.HDTLibrary.getBookmarks()
        : []);
    const focus = readFocusStats(opts.focusStats);

    const todayTasks = st.tasks.filter(t => t.dueDate === today);
    const todayTasksDone = todayTasks.filter(t => t.done).length;
    const todayTasksPending = todayTasks.length - todayTasksDone;
    const overdueTasks = st.tasks.filter(t => !t.done && t.dueDate < today).length;
    const completedTasksTotal = st.tasks.filter(t => t.done).length;

    const tasksDoneByDate = Object.create(null);
    st.tasks.forEach(t => {
      if (!t.done) return;
      const doneIso = t.completedAt ? formatLocalDate(new Date(t.completedAt)) : t.dueDate;
      if (isValidIsoDate(doneIso)) {
        tasksDoneByDate[doneIso] = (tasksDoneByDate[doneIso] || 0) + 1;
      }
    });

    let completedTasksThisWeek = 0;
    const weeklyDays = weekDates.map(d => {
      const tasksDone = tasksDoneByDate[d] || 0;
      const focusMinutes = focus.dailyMap[d] || 0;
      completedTasksThisWeek += tasksDone;
      return {
        date: d,
        label: d === today ? 'Hôm nay' : `${weekdayShort(d)} ${formatViShortDate(d)}`,
        shortLabel: d === today ? 'Nay' : weekdayShort(d),
        tasksDone,
        focusMinutes,
        isToday: d === today
      };
    });

    // Gentle, encouraging real study streak (consecutive active days ending today or yesterday)
    const activeDates = new Set();
    Object.keys(tasksDoneByDate).forEach(d => { if (tasksDoneByDate[d] > 0) activeDates.add(d); });
    Object.keys(focus.dailyMap).forEach(d => { if (focus.dailyMap[d] > 0) activeDates.add(d); });

    let streakDays = 0;
    let cursor = activeDates.has(today) ? today : addDaysIso(today, -1);
    while (activeDates.has(cursor) && streakDays < 365) {
      streakDays++;
      cursor = addDaysIso(cursor, -1);
    }

    let streakMessage = 'Bắt đầu 1 nhiệm vụ nhỏ hoặc 1 phiên tập trung hôm nay để khởi động nhịp học nhẹ nhàng.';
    if (streakDays === 1) {
      streakMessage = 'Bạn đã duy trì học tập hôm nay — bước khởi đầu rất tốt!';
    } else if (streakDays >= 2 && streakDays < 5) {
      streakMessage = `Nhịp học đều đặn ${streakDays} ngày liên tiếp. Tiếp tục giữ nhịp thoải mái nhé!`;
    } else if (streakDays >= 5) {
      streakMessage = `Tuyệt vời! ${streakDays} ngày học đều liên tiếp — nhớ nghỉ ngơi hợp lý để giữ phong độ.`;
    }

    // Subject breakdown (only subjects with real activity)
    const subjectMap = new Map();
    const ensureSub = (subName) => {
      const norm = normalizeTaskSubject(subName);
      if (!subjectMap.has(norm)) {
        const info = H.subjectInfo(norm);
        subjectMap.set(norm, {
          subject: norm,
          tone: info.tone || 'blue',
          tasksTotal: 0,
          tasksDone: 0,
          savedCount: 0,
          studiedCount: 0
        });
      }
      return subjectMap.get(norm);
    };

    st.tasks.forEach(t => {
      const row = ensureSub(t.subject);
      row.tasksTotal++;
      if (t.done) row.tasksDone++;
    });

    const studiedSet = new Set(st.studiedIds);
    bookmarks.forEach(bm => {
      if (!bm) return;
      const row = ensureSub(bm.subject);
      row.savedCount++;
      const sid = stableDocId(bm);
      if (studiedSet.has(sid) || (bm.slug && studiedSet.has(bm.slug))) {
        row.studiedCount++;
      }
    });

    const bySubject = [...subjectMap.values()].sort((a, b) =>
      (b.tasksDone + b.studiedCount) - (a.tasksDone + a.studiedCount) ||
      (b.tasksTotal + b.savedCount) - (a.tasksTotal + a.savedCount) ||
      a.subject.localeCompare(b.subject, 'vi')
    );

    const goals = { ...st.goals };
    const taskGoalPercent = Math.min(100, Math.round((completedTasksThisWeek / Math.max(1, goals.weeklyTasks)) * 100));
    const minutesGoalPercent = Math.min(100, Math.round((focus.weeklyMinutes / Math.max(1, goals.weeklyMinutes)) * 100));

    return {
      todayDate: today,
      weekStart,
      todayTasksTotal: todayTasks.length,
      todayTasksDone,
      todayTasksPending,
      overdueTasks,
      totalTasks: st.tasks.length,
      completedTasksTotal,
      completedTasksThisWeek,
      studiedDocsCount: st.studiedIds.length,
      savedDocsCount: bookmarks.length,
      collectionsCount: st.collections.length,
      focusMinutesToday: focus.todayMinutes,
      focusMinutesTotal: focus.totalMinutes,
      focusMinutesThisWeek: focus.weeklyMinutes,
      focusSessionsThisWeek: focus.weeklySessions,
      goals,
      taskGoalPercent,
      minutesGoalPercent,
      weeklyDays,
      bySubject,
      streakDays,
      streakMessage
    };
  }

  // =========================================================================
  // Zero-Cost Study Assistant (Rule-based, Real Signals, ZERO AI Claims!)
  // =========================================================================
  function getAssistantSuggestions(docs, options) {
    const opts = options || {};
    const liveList = Array.isArray(docs) ? docs : [];
    const index = buildLiveDocIndex(liveList);
    const st = readState(opts.storage);
    const today = isValidIsoDate(opts.today) ? opts.today : todayIso();
    const bookmarks = Array.isArray(opts.bookmarks)
      ? opts.bookmarks
      : (global.HDTLibrary && typeof global.HDTLibrary.getBookmarks === 'function'
        ? global.HDTLibrary.getBookmarks()
        : []);
    const focus = readFocusStats(opts.focusStats);
    const suggestions = [];
    const usedDocIds = new Set();

    // 1. Overdue or Today's highest priority incomplete task
    const pendingTasks = getTasks({ status: 'pending' }, opts.storage);
    const overdue = pendingTasks.find(t => t.dueDate < today);
    const todayPending = pendingTasks.find(t => t.dueDate === today);
    const priorityTask = overdue || todayPending || pendingTasks[0];

    if (priorityTask) {
      const isOverdue = priorityTask.dueDate < today;
      suggestions.push({
        id: `sug_task_${priorityTask.id}`,
        type: 'task',
        badge: isOverdue ? 'Nhiệm vụ quá hạn' : (priorityTask.dueDate === today ? 'Việc hôm nay' : 'Sắp tới'),
        title: priorityTask.title,
        desc: `${priorityTask.subject} · Dự kiến ${priorityTask.durationMin} phút · Hạn ${formatViDate(priorityTask.dueDate)}`,
        actionLabel: 'Mở kế hoạch',
        actionType: 'tab',
        targetTab: 'planner',
        taskId: priorityTask.id,
        subject: priorityTask.subject
      });
    }

    // 2. Saved document not yet explicitly marked "Đã học xong"
    const studiedSet = new Set(st.studiedIds);
    for (let i = 0; i < bookmarks.length; i++) {
      const bm = bookmarks[i];
      if (!bm) continue;
      const live = resolveLiveDoc(index, bm);
      if (liveList.length > 0 && !live) continue; // Skip removed docs
      const doc = live || bm;
      const sid = stableDocId(doc);
      if (studiedSet.has(sid) || (bm.slug && studiedSet.has(bm.slug))) continue;
      usedDocIds.add(sid);
      suggestions.push({
        id: `sug_saved_${sid}`,
        type: 'saved-doc',
        badge: 'Tài liệu đã lưu chưa học xong',
        title: doc.title,
        desc: `${doc.subject || 'Tài liệu'}${doc.grade ? ` · Lớp ${doc.grade}` : ''} — mở ôn tập và tự đánh dấu khi hoàn thành.`,
        actionLabel: 'Mở tài liệu',
        actionType: 'link',
        docId: sid,
        docUrl: live ? H.detailUrlFor(live) : `/tai-lieu/${encodeURIComponent(bm.slug || '')}`,
        subject: doc.subject || ''
      });
      break;
    }

    // 3. Recommended document from preferred subjects via HDTSmart
    if (suggestions.length < 3 && liveList.length > 0 && global.HDTSmart && typeof global.HDTSmart.recommend === 'function') {
      try {
        const recs = global.HDTSmart.recommend(liveList, { limit: 6 });
        const pick = Array.isArray(recs)
          ? recs.find(item => {
            const d = item && item.doc ? item.doc : item;
            if (!d || !d.title) return false;
            const sid = stableDocId(d);
            return sid && !usedDocIds.has(sid) && !studiedSet.has(sid);
          })
          : null;
        if (pick) {
          const doc = pick.doc || pick;
          const sid = stableDocId(doc);
          const reason = pick.reason || (doc.subject ? `Phù hợp môn ${doc.subject} bạn đang quan tâm` : 'Tài liệu nổi bật trong kho');
          usedDocIds.add(sid);
          suggestions.push({
            id: `sug_smart_${sid}`,
            type: 'recommended-doc',
            badge: 'Gợi ý theo môn quan tâm',
            title: doc.title,
            desc: `${doc.subject || 'Tài liệu'}${doc.grade ? ` · Lớp ${doc.grade}` : ''} — ${reason}.`,
            actionLabel: 'Xem tài liệu',
            actionType: 'link',
            docId: sid,
            docUrl: H.detailUrlFor(doc),
            subject: doc.subject || ''
          });
        }
      } catch (e) {}
    }

    // 4. Focus session suggestion if < 3 suggestions (or no focus yet today)
    if (suggestions.length < 3) {
      suggestions.push({
        id: 'sug_focus_session',
        type: 'focus',
        badge: 'Tập trung sâu',
        title: focus.todayMinutes > 0
          ? `Tiếp tục thêm 1 phiên tập trung 25 phút`
          : 'Bắt đầu 1 phiên tập trung 25 phút',
        desc: focus.todayMinutes > 0
          ? `Hôm nay bạn đã tập trung ${focus.todayMinutes} phút. Một phiên ngắn nữa giúp giữ nhịp học ổn định.`
          : 'Chọn 1 nhiệm vụ hoặc tài liệu và bấm giờ học tập trung không gián đoạn.',
        actionLabel: 'Mở Tập trung',
        actionType: 'tab',
        targetTab: 'focus'
      });
    }

    // 5. Fallback suggestion if still < 3 and user has no tasks yet
    if (suggestions.length < 3 && st.tasks.length === 0) {
      suggestions.push({
        id: 'sug_template_plan',
        type: 'planner',
        badge: 'Gợi ý khởi đầu',
        title: 'Tạo nhanh lịch học từ 4 mẫu tham khảo',
        desc: 'Chọn mẫu Ôn tập hằng ngày hoặc Kế hoạch 7 ngày, tự chỉnh sửa trước khi áp dụng.',
        actionLabel: 'Xem mẫu kế hoạch',
        actionType: 'tab',
        targetTab: 'planner'
      });
    }

    return suggestions.slice(0, 3);
  }

  // =========================================================================
  // 4 Previewable & Editable Reference Plan Templates (ZERO Fake Exam Dates!)
  // =========================================================================
  function getPlanTemplates(baseDateIso) {
    const start = isValidIsoDate(baseDateIso) ? baseDateIso : todayIso();
    return [
      {
        id: 'daily-review',
        name: 'Ôn tập hằng ngày',
        badge: '1 ngày · Nhẹ nhàng',
        desc: '3 khung việc gọn gàng để ôn bài mới, làm bài tập vận dụng và rà soát lỗi sai trong ngày.',
        note: 'Mẫu tham khảo — bạn có thể chỉnh lại tên, môn học và thời lượng trước khi thêm.',
        defaultSubject: 'Toán',
        items: [
          { title: 'Ôn lại lý thuyết & công thức trọng tâm trong ngày', dueDate: start, durationMin: 25, priority: 'normal' },
          { title: 'Làm 10–15 câu bài tập vận dụng cơ bản', dueDate: start, durationMin: 40, priority: 'high' },
          { title: 'Tổng hợp lỗi sai & ghi chú cần xem lại', dueDate: start, durationMin: 20, priority: 'low' }
        ]
      },
      {
        id: 'seven-day-plan',
        name: 'Kế hoạch 7 ngày',
        badge: '7 ngày · Đều đặn',
        desc: 'Lịch tự học 7 ngày liên tiếp theo trình tự: nắm nền tảng → thực hành → tổng hợp kiến thức.',
        note: 'Ngày học tính tương đối từ hôm nay, không áp đặt mốc thi cố định — chỉnh tự do theo lịch của bạn.',
        defaultSubject: 'Tổng hợp',
        items: [
          { title: 'Ngày 1: Rà soát đề cương & chọn 2 chuyên đề ưu tiên', dueDate: addDaysIso(start, 0), durationMin: 30, priority: 'high' },
          { title: 'Ngày 2: Học sâu chuyên đề 1 & ghi chú công thức', dueDate: addDaysIso(start, 1), durationMin: 45, priority: 'high' },
          { title: 'Ngày 3: Luyện bài tập thực hành chuyên đề 1', dueDate: addDaysIso(start, 2), durationMin: 45, priority: 'normal' },
          { title: 'Ngày 4: Học sâu chuyên đề 2 & ví dụ mẫu', dueDate: addDaysIso(start, 3), durationMin: 45, priority: 'high' },
          { title: 'Ngày 5: Luyện bài tập thực hành chuyên đề 2', dueDate: addDaysIso(start, 4), durationMin: 45, priority: 'normal' },
          { title: 'Ngày 6: Tự kiểm tra tổng hợp 2 chuyên đề', dueDate: addDaysIso(start, 5), durationMin: 50, priority: 'high' },
          { title: 'Ngày 7: Xem lại câu sai & nghỉ ngơi nạp lại năng lượng', dueDate: addDaysIso(start, 6), durationMin: 30, priority: 'low' }
        ]
      },
      {
        id: 'subject-review',
        name: 'Tổng ôn theo môn',
        badge: '5 bước · Theo môn',
        desc: 'Quy trình 5 bước hệ thống hóa kiến thức một môn học từ cơ bản đến tổng hợp.',
        note: 'Chọn môn bạn muốn tổng ôn rồi chỉnh lại tên chuyên đề cụ thể trước khi xác nhận.',
        defaultSubject: 'Vật Lý',
        items: [
          { title: 'Hệ thống hóa sơ đồ kiến thức & công thức cốt lõi', dueDate: addDaysIso(start, 0), durationMin: 40, priority: 'high' },
          { title: 'Ôn tập dạng bài nhận biết – thông hiểu', dueDate: addDaysIso(start, 1), durationMin: 45, priority: 'normal' },
          { title: 'Luyện các dạng bài vận dụng thường gặp', dueDate: addDaysIso(start, 2), durationMin: 50, priority: 'high' },
          { title: 'Rà soát các bẫy lý thuyết & lỗi tính toán hay mắc', dueDate: addDaysIso(start, 3), durationMin: 30, priority: 'normal' },
          { title: 'Hoàn thành 1 bộ câu hỏi tổng ôn cuối chặng', dueDate: addDaysIso(start, 4), durationMin: 60, priority: 'high' }
        ]
      },
      {
        id: 'exam-prep',
        name: 'Chuẩn bị luyện đề',
        badge: '4 bước · Luyện đề',
        desc: 'Chuẩn bị tâm thế, làm đề bấm giờ nghiêm túc và phân tích lỗi sai để tiến bộ thực chất.',
        note: 'Kết hợp với tab Tập trung để tự bấm giờ làm đề như thật.',
        defaultSubject: 'Tiếng Anh',
        items: [
          { title: 'Chọn 1 đề tham khảo phù hợp & rà nhanh công thức nền', dueDate: addDaysIso(start, 0), durationMin: 25, priority: 'normal' },
          { title: 'Làm trọn vẹn 1 đề bấm giờ (không mở tài liệu)', dueDate: addDaysIso(start, 1), durationMin: 60, priority: 'high' },
          { title: 'Chấm đáp án & phân loại các câu làm sai / làm chậm', dueDate: addDaysIso(start, 1), durationMin: 30, priority: 'high' },
          { title: 'Ôn bổ sung đúng dạng bài còn lúng túng', dueDate: addDaysIso(start, 2), durationMin: 40, priority: 'normal' }
        ]
      },
      {
        id: 'exam-checklist-2027',
        name: 'Checklist chuẩn bị kỳ thi THPT 2027',
        badge: '6 mục · Tham khảo',
        desc: 'Các đầu việc thiết yếu từ xác định tổ hợp môn thi, chuẩn bị tài liệu, luyện đề đến rà soát hồ sơ và dụng cụ phòng thi.',
        note: 'Mẫu tham khảo tích hợp thẳng vào Kế hoạch học — bạn có thể sửa ngày và tự đánh dấu hoàn thành.',
        defaultSubject: 'Tổng hợp',
        items: [
          { title: 'Xác định 2 môn tự chọn bên cạnh Toán & Ngữ văn', dueDate: addDaysIso(start, 0), durationMin: 20, priority: 'high' },
          { title: 'Tập hợp & lưu tài liệu ôn tập trọng tâm cho các môn thi', dueDate: addDaysIso(start, 1), durationMin: 30, priority: 'high' },
          { title: 'Xây dựng kế hoạch ôn tập hằng tuần theo từng chuyên đề', dueDate: addDaysIso(start, 2), durationMin: 30, priority: 'normal' },
          { title: 'Luyện đề thi thử bấm giờ & ghi chú lỗi sai thường gặp', dueDate: addDaysIso(start, 4), durationMin: 60, priority: 'high' },
          { title: 'Kiểm tra thông tin đăng ký dự thi & lịch hướng dẫn từ Bộ GD&ĐT', dueDate: addDaysIso(start, 6), durationMin: 20, priority: 'normal' },
          { title: 'Chuẩn bị giấy tờ tùy thân (CCCD) và dụng cụ được phép mang vào phòng thi', dueDate: addDaysIso(start, 7), durationMin: 15, priority: 'low' }
        ]
      }
    ];
  }

  // =========================================================================
  // Safe Export & Import JSON (Schema Validated, <= 256 KB, Atomic Rollback)
  // =========================================================================
  function stripSensitiveKeysDeep(obj, depth) {
    if (depth > 8 || obj === null || obj === undefined) return obj;
    if (Array.isArray(obj)) return obj.map(x => stripSensitiveKeysDeep(x, depth + 1));
    if (typeof obj !== 'object') return obj;
    const out = {};
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (FORBIDDEN_KEYS.has(k) || SENSITIVE_KEY_RE.test(k)) continue;
      out[k] = stripSensitiveKeysDeep(obj[k], depth + 1);
    }
    return out;
  }

  function sanitizeBackupBookmark(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const title = sanitizeText(raw.title || '', 200);
    const slug = H.slugifyVi(raw.slug || title);
    if (!slug) return null;
    return {
      slug,
      id: sanitizeId(raw.id || '', 80),
      title: title || 'Tài liệu HDT Study',
      subject: normalizeTaskSubject(raw.subject || ''),
      grade: sanitizeText(raw.grade || '12', 12),
      type: sanitizeText(raw.type || 'Tài liệu', 60),
      exam: sanitizeText(raw.exam || '', 60),
      file: sanitizeText(raw.file || 'PDF', 40),
      savedAt: validTimestamp(raw.savedAt, Date.now())
    };
  }

  function sanitizeBackupSmartPrefs(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const validGrades = new Set(['', '6', '7', '8', '9', '10', '11', '12']);
    const grade = validGrades.has(String(raw.grade || '')) ? String(raw.grade) : '';
    const exam = raw.exam ? (H.normalizeExamCode(raw.exam) || '') : '';
    const type = sanitizeText(raw.type || '', 40);
    const subjects = Array.isArray(raw.subjects)
      ? [...new Set(raw.subjects.map(s => normalizeTaskSubject(s)).filter(Boolean))].slice(0, 12)
      : [];
    return {
      enabled: raw.enabled !== false,
      grade,
      subjects,
      exam,
      type
    };
  }

  function exportBackupData(options) {
    const opts = options || {};
    const st = readState(opts.storage);
    const bookmarksRaw = Array.isArray(opts.bookmarks)
      ? opts.bookmarks
      : (global.HDTLibrary && typeof global.HDTLibrary.getBookmarks === 'function'
        ? global.HDTLibrary.getBookmarks()
        : []);
    const bookmarks = bookmarksRaw.map(sanitizeBackupBookmark).filter(Boolean).slice(0, 100);

    const prefsRaw = opts.smartPrefs !== undefined
      ? opts.smartPrefs
      : (global.HDTSmart && typeof global.HDTSmart.getPrefs === 'function'
        ? global.HDTSmart.getPrefs()
        : null);
    const smartPrefs = prefsRaw ? sanitizeBackupSmartPrefs(prefsRaw) : null;

    return stripSensitiveKeysDeep({
      app: 'HDT Study',
      format: 'hdt-study-backup',
      version: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      workspace: {
        v: SCHEMA_VERSION,
        collections: st.collections,
        studiedIds: st.studiedIds,
        tasks: st.tasks,
        goals: st.goals
      },
      library: {
        bookmarks
      },
      smart: smartPrefs ? { prefs: smartPrefs } : null
    }, 0);
  }

  function exportBackupJson(options) {
    return JSON.stringify(exportBackupData(options), null, 2);
  }

  function validateBackupJson(rawJsonOrObj) {
    const errors = [];
    const warnings = [];
    let rawText = '';
    let parsed = null;

    if (typeof rawJsonOrObj === 'string') {
      rawText = rawJsonOrObj;
    } else if (rawJsonOrObj && typeof rawJsonOrObj === 'object') {
      try {
        rawText = JSON.stringify(rawJsonOrObj);
      } catch (e) {
        return { valid: false, errors: ['Dữ liệu sao lưu không hợp lệ.'], warnings: [], bytes: 0, data: null, summary: null };
      }
    } else {
      return { valid: false, errors: ['Tệp sao lưu trống hoặc sai định dạng.'], warnings: [], bytes: 0, data: null, summary: null };
    }

    const bytes = utf8ByteLength(rawText);
    if (bytes === 0) {
      return { valid: false, errors: ['Tệp sao lưu đang trống.'], warnings: [], bytes: 0, data: null, summary: null };
    }
    if (bytes > MAX_IMPORT_BYTES) {
      return {
        valid: false,
        errors: [`Tệp sao lưu vượt quá giới hạn an toàn 256 KB (${Math.ceil(bytes / 1024)} KB).`],
        warnings: [],
        bytes,
        data: null,
        summary: null
      };
    }

    if (/<script[\s>]/i.test(rawText) || /javascript:/i.test(rawText)) {
      warnings.push('Đã tự động lọc bỏ nội dung HTML/script không an toàn trong tệp nhập.');
    }

    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      return { valid: false, errors: ['Không thể đọc JSON — tệp bị lỗi cú pháp hoặc bị cắt ngang.'], warnings, bytes, data: null, summary: null };
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, errors: ['Cấu trúc JSON gốc phải là một đối tượng sao lưu HDT Study.'], warnings, bytes, data: null, summary: null };
    }

    // Check top-level format or workspace schema
    const hasFormat = parsed.format === 'hdt-study-backup';
    const wsRaw = parsed.workspace && typeof parsed.workspace === 'object'
      ? parsed.workspace
      : (parsed.v === SCHEMA_VERSION && (Array.isArray(parsed.tasks) || Array.isArray(parsed.collections) || Array.isArray(parsed.studiedIds))
        ? parsed
        : null);

    if (!wsRaw) {
      return {
        valid: false,
        errors: ['Tệp không đúng cấu trúc sao lưu của HDT Study (thiếu dữ liệu workspace hợp lệ).'],
        warnings,
        bytes,
        data: null,
        summary: null
      };
    }

    const version = Number(parsed.version ?? wsRaw.v);
    if (version !== SCHEMA_VERSION) {
      return {
        valid: false,
        errors: [`Phiên bản sao lưu không được hỗ trợ (v=${String(version)}).`],
        warnings,
        bytes,
        data: null,
        summary: null
      };
    }

    if (!hasFormat) {
      warnings.push('Tệp sao lưu chỉ chứa dữ liệu workspace (không có phần thư viện đã lưu).');
    }

    // Check for sensitive keys that will be stripped
    const stripped = stripSensitiveKeysDeep(parsed, 0);
    const cleanWs = sanitizeState(stripped.workspace || stripped);

    if (Array.isArray(wsRaw.tasks) && wsRaw.tasks.length > MAX_TASKS) {
      warnings.push(`Danh sách nhiệm vụ vượt ${MAX_TASKS} mục — hệ thống giữ ${MAX_TASKS} mục hợp lệ đầu tiên.`);
    }
    if (Array.isArray(wsRaw.collections) && wsRaw.collections.length > MAX_COLLECTIONS) {
      warnings.push(`Danh sách bộ sưu tập vượt ${MAX_COLLECTIONS} mục — hệ thống giữ ${MAX_COLLECTIONS} mục đầu tiên.`);
    }

    const bookmarksRaw = stripped.library && Array.isArray(stripped.library.bookmarks)
      ? stripped.library.bookmarks
      : [];
    const seenBm = new Set();
    const cleanBookmarks = [];
    for (let i = 0; i < bookmarksRaw.length && cleanBookmarks.length < 100; i++) {
      const bm = sanitizeBackupBookmark(bookmarksRaw[i]);
      if (bm && !seenBm.has(bm.slug)) {
        seenBm.add(bm.slug);
        cleanBookmarks.push(bm);
      }
    }

    const cleanSmartPrefs = stripped.smart && stripped.smart.prefs
      ? sanitizeBackupSmartPrefs(stripped.smart.prefs)
      : null;

    const cleanExportedAt = typeof stripped.exportedAt === 'string' && !Number.isNaN(Date.parse(stripped.exportedAt))
      ? stripped.exportedAt
      : '';

    const data = {
      app: 'HDT Study',
      format: 'hdt-study-backup',
      version: SCHEMA_VERSION,
      exportedAt: cleanExportedAt,
      workspace: cleanWs,
      library: { bookmarks: cleanBookmarks },
      smart: cleanSmartPrefs ? { prefs: cleanSmartPrefs } : null
    };

    const summary = {
      collections: cleanWs.collections.length,
      tasks: cleanWs.tasks.length,
      studiedIds: cleanWs.studiedIds.length,
      bookmarks: cleanBookmarks.length,
      hasSmartPrefs: Boolean(cleanSmartPrefs),
      exportedAt: cleanExportedAt
    };

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      bytes,
      data,
      summary
    };
  }

  function importBackup(rawJsonOrObj, options) {
    const opts = options || {};
    const mode = opts.mode === 'replace' ? 'replace' : 'merge';
    const store = opts.storage;

    const check = validateBackupJson(rawJsonOrObj);
    if (!check.valid || !check.data) {
      return {
        ok: false,
        mode,
        errors: check.errors,
        warnings: check.warnings,
        summary: null
      };
    }

    // Atomic snapshot for rollback if anything fails during apply
    const prevSnapshot = readState(store);
    const incoming = check.data;
    const incWs = incoming.workspace;

    try {
      let nextState;
      if (mode === 'replace') {
        nextState = sanitizeState({
          v: SCHEMA_VERSION,
          collections: incWs.collections,
          studiedIds: incWs.studiedIds,
          tasks: incWs.tasks,
          goals: incWs.goals
        });
      } else {
        // Merge with deduplication by ID
        const colMap = new Map();
        prevSnapshot.collections.forEach(c => colMap.set(c.id, { ...c, docIds: [...c.docIds] }));
        incWs.collections.forEach(c => {
          if (colMap.has(c.id)) {
            const ex = colMap.get(c.id);
            ex.docIds = [...new Set([...ex.docIds, ...c.docIds])].slice(0, MAX_COLLECTION_DOCS);
          } else if (colMap.size < MAX_COLLECTIONS) {
            colMap.set(c.id, { ...c, docIds: [...c.docIds] });
          }
        });

        const taskMap = new Map();
        prevSnapshot.tasks.forEach(t => taskMap.set(t.id, { ...t }));
        incWs.tasks.forEach(t => {
          if (!taskMap.has(t.id) && taskMap.size < MAX_TASKS) {
            taskMap.set(t.id, { ...t });
          } else if (taskMap.has(t.id)) {
            const ex = taskMap.get(t.id);
            // Keep completed state if either is done
            if (t.done && !ex.done) {
              ex.done = true;
              ex.completedAt = t.completedAt || Date.now();
            }
          }
        });

        const studiedUnion = [...new Set([...prevSnapshot.studiedIds, ...incWs.studiedIds])].slice(0, MAX_STUDIED_IDS);

        nextState = sanitizeState({
          v: SCHEMA_VERSION,
          collections: [...colMap.values()],
          studiedIds: studiedUnion,
          tasks: [...taskMap.values()],
          goals: incWs.goals || prevSnapshot.goals
        });
      }

      writeState(nextState, store);

      // Sync optional bookmarks into window.HDTLibrary (only when not using isolated storageOverride)
      if (!store && global.HDTLibrary && incoming.library && Array.isArray(incoming.library.bookmarks)) {
        const L = global.HDTLibrary;
        if (mode === 'replace') {
          const existing = L.getBookmarks();
          existing.forEach(b => L.removeBookmark(b.slug));
        }
        incoming.library.bookmarks.forEach(bm => {
          if (!L.isBookmarked(bm.slug)) {
            L.toggleBookmark(bm);
          }
        });
      }

      // Sync optional smart prefs into window.HDTSmart
      if (!store && global.HDTSmart && incoming.smart && incoming.smart.prefs && typeof global.HDTSmart.setPrefs === 'function') {
        global.HDTSmart.setPrefs(incoming.smart.prefs);
      }

      const finalState = readState(store);
      return {
        ok: true,
        mode,
        errors: [],
        warnings: check.warnings,
        summary: check.summary,
        counts: {
          collections: finalState.collections.length,
          tasks: finalState.tasks.length,
          studiedIds: finalState.studiedIds.length,
          bookmarks: incoming.library.bookmarks.length
        }
      };
    } catch (err) {
      // Atomic rollback to previous snapshot
      try { writeState(prevSnapshot, store); } catch (e) {}
      return {
        ok: false,
        mode,
        errors: ['Không thể áp dụng bản sao lưu — dữ liệu cũ đã được giữ nguyên an toàn.'],
        warnings: check.warnings,
        summary: null
      };
    }
  }

  function clearWorkspaceData(options) {
    const opts = options || {};
    const store = opts.storage;
    const fresh = defaultState();
    writeState(fresh, store);

    if (!store && opts.includeLibrary && global.HDTLibrary) {
      try {
        const L = global.HDTLibrary;
        L.getBookmarks().forEach(b => L.removeBookmark(b.slug));
        L.clearHistory();
      } catch (e) {}
    }
    if (!store && opts.includeSmart && global.HDTSmart && typeof global.HDTSmart.resetAllPersonalization === 'function') {
      try { global.HDTSmart.resetAllPersonalization(); } catch (e) {}
    }
    return true;
  }

  // =========================================================================
  // Cross-tab Synchronization
  // =========================================================================
  let globalListenersBound = false;
  function bindCrossTabListeners() {
    if (globalListenersBound || typeof global.addEventListener !== 'function') return;
    globalListenersBound = true;

    global.addEventListener('storage', e => {
      const k = e && e.key;
      if (k === STORAGE_KEY || k === 'hdt_personal_library_v1' || k === 'hdt_smart_v1' || k === 'hdt_focus_v1' || k === null) {
        readState();
        mountedInstances.forEach(inst => {
          try { inst.scheduleRefresh(); } catch (err) {}
        });
      }
    });

    global.addEventListener('hdt:library-change', () => {
      mountedInstances.forEach(inst => {
        try { inst.scheduleRefresh(); } catch (err) {}
      });
    });

    global.addEventListener('hdt:focus-change', () => {
      mountedInstances.forEach(inst => {
        try { inst.scheduleRefresh(); } catch (err) {}
      });
    });
  }

  // =========================================================================
  // Interactive Workspace UI (HDTWorkspace.mount(rootEl, docs, options))
  // =========================================================================
  function mount(rootEl, docs, options) {
    if (typeof document === 'undefined' || !rootEl) return null;
    bindCrossTabListeners();

    const opts = options || {};
    let liveDocs = Array.isArray(docs) ? docs : [];
    let liveIndex = buildLiveDocIndex(liveDocs);
    let catalogReady = liveDocs.length > 0 || Boolean(opts.catalogReady);

    const ui = {
      activeTab: opts.initialTab || 'overview',
      // Planner state
      taskFilter: 'today',
      taskSubjectFilter: 'all',
      calendarMode: 'week', // 'week' | 'day'
      selectedDate: todayIso(),
      editingTaskId: null,
      showTaskForm: false,
      activeTemplateId: null,
      templateSubject: '',
      templateStartDate: todayIso(),
      templateDraftItems: [],
      // Collections state
      activeCollectionView: 'all-saved', // 'all-saved' | 'studied' | 'history' | collectionId
      docSearch: '',
      docSort: 'recent',
      showNewCollectionForm: false,
      newColColor: 'blue',
      newColIcon: 'folder',
      renamingColId: null,
      confirmDeleteColId: null,
      assignDocKey: null,
      // Backup state
      importPreview: null,
      importRawText: '',
      importMode: 'merge',
      importError: '',
      importSuccess: '',
      confirmClearOpen: false,
      // Focus mount tracking
      focusMounted: false
    };

    const VALID_TABS = new Set(['overview', 'planner', 'collections', 'focus', 'progress', 'backup']);
    if (!VALID_TABS.has(ui.activeTab)) ui.activeTab = 'overview';

    // Support URL hash deep-linking (e.g., #ke-hoach, #bo-suu-tap, #tap-trung, #tien-do, #sao-luu, #lich-su)
    if (typeof global.location !== 'undefined' && global.location.hash) {
      const h = global.location.hash.toLowerCase();
      if (h === '#ke-hoach' || h === '#planner') ui.activeTab = 'planner';
      else if (h === '#bo-suu-tap' || h === '#collections' || h === '#da-luu') ui.activeTab = 'collections';
      else if (h === '#lich-su' || h === '#history') { ui.activeTab = 'collections'; ui.activeCollectionView = 'history'; }
      else if (h === '#tap-trung' || h === '#focus') ui.activeTab = 'focus';
      else if (h === '#tien-do' || h === '#progress') ui.activeTab = 'progress';
      else if (h === '#sao-luu' || h === '#backup') ui.activeTab = 'backup';
    }

    let refreshQueued = false;
    let destroyed = false;

    function notifyToast(msg) {
      if (typeof H.toast === 'function') H.toast(msg);
    }

    function getBookmarksSafe() {
      return global.HDTLibrary && typeof global.HDTLibrary.getBookmarks === 'function'
        ? global.HDTLibrary.getBookmarks()
        : [];
    }

    function getHistorySafe() {
      return global.HDTLibrary && typeof global.HDTLibrary.getHistory === 'function'
        ? global.HDTLibrary.getHistory()
        : [];
    }

    function subjectOptionsHtml(selectedVal, includeAll) {
      const subjects = Array.isArray(H.SUBJECTS) ? H.SUBJECTS.map(s => s.name) : [];
      const allList = [...subjects, 'Tổng hợp'];
      let html = includeAll ? `<option value="all"${selectedVal === 'all' ? ' selected' : ''}>Tất cả môn</option>` : '';
      allList.forEach(name => {
        const sel = name === selectedVal ? ' selected' : '';
        html += `<option value="${esc(name)}"${sel}>${esc(name)}</option>`;
      });
      return html;
    }

    function priorityLabel(p) {
      if (p === 'high') return 'Ưu tiên cao';
      if (p === 'low') return 'Nhẹ nhàng';
      return 'Bình thường';
    }

    function renderDocAvailabilityBadge() {
      return `<span class="ws-badge ws-badge-warn" title="Tài liệu đã bị gỡ hoặc thay đổi khỏi danh mục hiện tại">${WS_ICONS.alert}<span>Không còn khả dụng trên kho hiện tại</span></span>`;
    }

    function renderTaskLinkBadge(task) {
      if (!task.docId) return '';
      const live = resolveLiveDoc(liveIndex, task.docId);
      if (live) {
        return `<a class="ws-task-doc-link" href="${esc(H.detailUrlFor(live))}">${WS_ICONS.book}<span>${esc(live.title)}</span></a>`;
      }
      if (catalogReady) {
        return `<span class="ws-task-doc-missing">${WS_ICONS.alert}<span>${esc(task.docTitle || 'Tài liệu đính kèm')} · Không còn khả dụng trên kho hiện tại</span></span>`;
      }
      return `<span class="ws-task-doc-snap">${WS_ICONS.book}<span>${esc(task.docTitle || task.docId)}</span></span>`;
    }

    // -----------------------------------------------------------------------
    // Tab 1: Overview
    // -----------------------------------------------------------------------
    function renderOverviewTab() {
      const summary = getProgressSummary();
      const today = todayIso();
      const allPending = getTasks({ status: 'pending' });
      const todayList = getTasks({ date: today });
      const overdueList = allPending.filter(t => t.dueDate < today);
      const quickList = [...overdueList, ...todayList].slice(0, 8);
      const suggestions = getAssistantSuggestions(liveDocs);

      return `
        <div class="ws-panel" role="tabpanel" aria-label="Tổng quan">
          <div class="ws-privacy-banner" role="note">
            <span class="ws-privacy-ico" aria-hidden="true">${WS_ICONS.info}</span>
            <div class="ws-privacy-copy">
              <strong>Lưu trữ riêng tư trên trình duyệt:</strong>
              Dữ liệu học tập lưu cục bộ trên thiết bị này, không tự đồng bộ giữa các thiết bị. Bạn có thể xuất tệp sao lưu JSON bất cứ lúc nào.
            </div>
            <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-goto="backup">Sao lưu →</button>
          </div>

          <div class="ws-kpi-grid">
            <div class="ws-kpi-card">
              <div class="ws-kpi-label">Nhiệm vụ hôm nay</div>
              <div class="ws-kpi-value">${esc(summary.todayTasksDone)}<span class="ws-kpi-denom">/${esc(summary.todayTasksTotal)}</span></div>
              <div class="ws-kpi-sub">${summary.overdueTasks > 0
                ? `<span class="ws-text-warn">${esc(summary.overdueTasks)} việc quá hạn</span>`
                : (summary.todayTasksTotal === 0 ? 'Chưa có việc hôm nay' : (summary.todayTasksPending === 0 ? 'Đã xong hết hôm nay!' : `Còn ${esc(summary.todayTasksPending)} việc cần làm`))
              }</div>
            </div>

            <div class="ws-kpi-card">
              <div class="ws-kpi-label">Hoàn thành tuần này</div>
              <div class="ws-kpi-value">${esc(summary.completedTasksThisWeek)}<span class="ws-kpi-denom">/${esc(summary.goals.weeklyTasks)}</span></div>
              <div class="ws-mini-bar" aria-hidden="true"><span style="width:${esc(summary.taskGoalPercent)}%"></span></div>
              <div class="ws-kpi-sub">Mục tiêu ${esc(summary.goals.weeklyTasks)} nhiệm vụ/tuần</div>
            </div>

            <div class="ws-kpi-card">
              <div class="ws-kpi-label">Tài liệu đã học xong</div>
              <div class="ws-kpi-value">${esc(summary.studiedDocsCount)}</div>
              <div class="ws-kpi-sub">Tự đánh dấu · ${esc(summary.savedDocsCount)} tài liệu đã lưu</div>
            </div>

            <div class="ws-kpi-card">
              <div class="ws-kpi-label">Phút tập trung tuần này</div>
              <div class="ws-kpi-value">${esc(summary.focusMinutesThisWeek)}<span class="ws-kpi-unit">p</span></div>
              <div class="ws-mini-bar is-emerald" aria-hidden="true"><span style="width:${esc(summary.minutesGoalPercent)}%"></span></div>
              <div class="ws-kpi-sub">Mục tiêu ${esc(summary.goals.weeklyMinutes)} phút/tuần</div>
            </div>
          </div>

          <div class="ws-overview-grid">
            <section class="ws-card">
              <div class="ws-card-head">
                <div>
                  <h2 class="ws-card-title">Nhiệm vụ hôm nay</h2>
                  <p class="ws-card-sub">${esc(weekdayFull(today))}, ${esc(formatViDate(today))}</p>
                </div>
                <button class="ws-link-btn" type="button" data-ws-goto="planner">Kế hoạch đầy đủ →</button>
              </div>

              <form class="ws-quick-add" data-ws-quick-add>
                <label class="sr-only" for="wsQuickTitle">Thêm nhanh nhiệm vụ hôm nay</label>
                <input id="wsQuickTitle" class="ws-input" name="title" type="text" maxlength="160" placeholder="Thêm nhanh nhiệm vụ hôm nay (VD: Làm 15 câu tích phân)..." required />
                <label class="sr-only" for="wsQuickSub">Chọn môn học</label>
                <select id="wsQuickSub" class="ws-select" name="subject">${subjectOptionsHtml('Toán', false)}</select>
                <button class="ws-btn ws-btn-primary" type="submit">${WS_ICONS.plus}<span>Thêm</span></button>
              </form>

              ${quickList.length ? `
                <ul class="ws-task-list">
                  ${quickList.map(t => {
                    const isOver = !t.done && t.dueDate < today;
                    return `
                      <li class="ws-task-item${t.done ? ' is-done' : ''}${isOver ? ' is-overdue' : ''}">
                        <button class="ws-check-btn${t.done ? ' is-checked' : ''}" type="button" data-ws-toggle-task="${esc(t.id)}" aria-pressed="${t.done ? 'true' : 'false'}" aria-label="${t.done ? 'Bỏ hoàn thành' : 'Đánh dấu hoàn thành'} ${esc(t.title)}">
                          ${t.done ? WS_ICONS.check : ''}
                        </button>
                        <div class="ws-task-main">
                          <div class="ws-task-title-row">
                            <span class="ws-task-title">${esc(t.title)}</span>
                            ${isOver ? `<span class="ws-badge ws-badge-danger">Quá hạn ${esc(formatViShortDate(t.dueDate))}</span>` : ''}
                          </div>
                          <div class="ws-task-meta">
                            <span class="ws-pill">${esc(t.subject)}</span>
                            <span class="ws-meta-txt">${esc(t.durationMin)} phút</span>
                            <span class="ws-prio ws-prio-${esc(t.priority)}">${esc(priorityLabel(t.priority))}</span>
                          </div>
                          ${renderTaskLinkBadge(t)}
                        </div>
                        <button class="ws-icon-btn" type="button" data-ws-goto="focus" title="Học với đồng hồ Tập trung" aria-label="Mở tab Tập trung">${WS_ICONS.focus}</button>
                      </li>`;
                  }).join('')}
                </ul>
              ` : `
                <div class="ws-empty-inline">
                  <p>Hôm nay bạn chưa có nhiệm vụ nào. Hãy thêm nhanh 1 mục tiêu nhỏ ở trên hoặc chọn từ 5 mẫu kế hoạch tham khảo.</p>
                  <button class="ws-btn ws-btn-secondary ws-btn-sm" type="button" data-ws-goto="planner">Xem mẫu kế hoạch</button>
                </div>
              `}
            </section>

            <div class="ws-overview-side">
              <section class="ws-card ws-assistant-card">
                <div class="ws-card-head">
                  <div>
                    <h2 class="ws-card-title">${WS_ICONS.spark}<span>Gợi ý học tiếp</span></h2>
                    <p class="ws-card-sub">Tổng hợp trực tiếp từ kế hoạch và tài liệu đã lưu của bạn</p>
                  </div>
                </div>
                <div class="ws-suggestion-list">
                  ${suggestions.map(s => `
                    <article class="ws-suggestion-item">
                      <span class="ws-badge ws-badge-brand">${esc(s.badge)}</span>
                      <h3 class="ws-suggestion-title">${esc(s.title)}</h3>
                      <p class="ws-suggestion-desc">${esc(s.desc)}</p>
                      <div class="ws-suggestion-foot">
                        ${s.actionType === 'link' && s.docUrl
                          ? `<a class="ws-btn ws-btn-secondary ws-btn-sm" href="${esc(s.docUrl)}">${esc(s.actionLabel)} →</a>`
                          : `<button class="ws-btn ws-btn-secondary ws-btn-sm" type="button" data-ws-goto="${esc(s.targetTab || 'planner')}">${esc(s.actionLabel)} →</button>`
                        }
                      </div>
                    </article>
                  `).join('')}
                </div>
              </section>

              <div class="ws-exam-cta-slot" data-hdt-exam-cta data-context="workspace"></div>
            </div>
          </div>
        </div>`;
    }

    // -----------------------------------------------------------------------
    // Tab 2: Study Planner 2.0 + Lightweight Study Calendar
    // -----------------------------------------------------------------------
    function renderCalendarSection(allTasks) {
      const today = todayIso();
      const selDate = ui.selectedDate;
      const tasksByDate = Object.create(null);
      allTasks.forEach(t => {
        if (!tasksByDate[t.dueDate]) tasksByDate[t.dueDate] = [];
        tasksByDate[t.dueDate].push(t);
      });

      const weekStart = startOfWeekIso(selDate);
      const weekDays = [];
      for (let i = 0; i < 7; i++) {
        weekDays.push(addDaysIso(weekStart, i));
      }

      const rangeTitle = ui.calendarMode === 'week'
        ? `Tuần ${formatViShortDate(weekDays[0])} – ${formatViDate(weekDays[6])}`
        : `${weekdayFull(selDate)}, ${formatViDate(selDate)}`;

      const selTasks = (tasksByDate[selDate] || []).slice().sort((a, b) => Number(a.done) - Number(b.done));
      const selMinutes = selTasks.reduce((acc, t) => acc + (t.durationMin || 0), 0);

      return `
        <section class="ws-card ws-calendar-card">
          <div class="ws-cal-head">
            <div>
              <h2 class="ws-card-title">Lịch học cá nhân</h2>
              <p class="ws-card-sub">${esc(rangeTitle)}</p>
            </div>
            <div class="ws-cal-controls">
              <div class="ws-seg-group" role="group" aria-label="Chế độ xem lịch">
                <button class="ws-seg-btn${ui.calendarMode === 'week' ? ' is-active' : ''}" type="button" data-ws-cal-mode="week">Tuần</button>
                <button class="ws-seg-btn${ui.calendarMode === 'day' ? ' is-active' : ''}" type="button" data-ws-cal-mode="day">Ngày</button>
              </div>
              <div class="ws-cal-nav">
                <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-cal-nav="-1" aria-label="Khoảng trước">←</button>
                <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-cal-nav="0">Hôm nay</button>
                <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-cal-nav="1" aria-label="Khoảng sau">→</button>
              </div>
            </div>
          </div>

          ${ui.calendarMode === 'week' ? `
            <div class="ws-cal-week-grid" role="list" aria-label="Các ngày trong tuần">
              ${weekDays.map(d => {
                const dayTasks = tasksByDate[d] || [];
                const doneCount = dayTasks.filter(t => t.done).length;
                const isToday = d === today;
                const isSel = d === selDate;
                return `
                  <button class="ws-cal-day${isSel ? ' is-selected' : ''}${isToday ? ' is-today' : ''}" type="button" data-ws-cal-select="${esc(d)}" aria-pressed="${isSel ? 'true' : 'false'}">
                    <span class="ws-cal-wd">${esc(weekdayShort(d))}</span>
                    <span class="ws-cal-num">${esc(d.slice(8, 10))}</span>
                    <span class="ws-cal-count">${dayTasks.length ? `${esc(doneCount)}/${esc(dayTasks.length)}` : '—'}</span>
                  </button>`;
              }).join('')}
            </div>
          ` : ''}

          <div class="ws-cal-selected">
            <div class="ws-cal-selected-head">
              <strong>${esc(weekdayFull(selDate))}, ${esc(formatViDate(selDate))}</strong>
              <span class="ws-meta-txt">${esc(selTasks.length)} nhiệm vụ${selMinutes ? ` · ${esc(selMinutes)} phút` : ''}</span>
              <button class="ws-link-btn" type="button" data-ws-open-add-for="${esc(selDate)}">+ Thêm cho ngày này</button>
            </div>
            ${selTasks.length ? `
              <ul class="ws-cal-task-list">
                ${selTasks.map(t => `
                  <li class="ws-cal-task-row${t.done ? ' is-done' : ''}">
                    <button class="ws-check-btn ws-check-sm${t.done ? ' is-checked' : ''}" type="button" data-ws-toggle-task="${esc(t.id)}" aria-pressed="${t.done ? 'true' : 'false'}" aria-label="Đánh dấu ${esc(t.title)}">
                      ${t.done ? WS_ICONS.check : ''}
                    </button>
                    <span class="ws-cal-task-title">${esc(t.title)}</span>
                    <span class="ws-pill">${esc(t.subject)}</span>
                    <span class="ws-meta-txt">${esc(t.durationMin)}p</span>
                  </li>
                `).join('')}
              </ul>
            ` : `<p class="ws-cal-empty">Chưa có nhiệm vụ nào cho ngày này.</p>`}
          </div>
        </section>`;
    }

    function renderTaskFormSection(allTasks) {
      const editing = ui.editingTaskId ? allTasks.find(t => t.id === ui.editingTaskId) : null;
      const bookmarks = getBookmarksSafe();
      const docChoices = bookmarks.map(bm => {
        const live = resolveLiveDoc(liveIndex, bm);
        const doc = live || bm;
        return {
          id: stableDocId(doc),
          title: doc.title,
          available: !catalogReady || Boolean(live)
        };
      }).filter(x => x.id);

      const titleVal = editing ? editing.title : '';
      const subVal = editing ? editing.subject : 'Toán';
      const dueVal = editing ? editing.dueDate : ui.selectedDate;
      const durVal = editing ? editing.durationMin : 30;
      const prioVal = editing ? editing.priority : 'normal';
      const docVal = editing ? editing.docId : '';

      return `
        <section class="ws-card ws-form-card">
          <div class="ws-card-head">
            <div>
              <h2 class="ws-card-title">${editing ? 'Chỉnh sửa nhiệm vụ' : 'Thêm nhiệm vụ mới'}</h2>
              <p class="ws-card-sub">Chia nhỏ mục tiêu theo ngày để dễ hoàn thành hơn</p>
            </div>
            ${editing ? `<button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-cancel-edit>Hủy sửa</button>` : ''}
          </div>
          <form class="ws-task-form" data-ws-task-form>
            <input type="hidden" name="taskId" value="${esc(editing ? editing.id : '')}" />
            <div class="ws-field ws-field-wide">
              <label for="wsTaskTitle">Tên nhiệm vụ *</label>
              <input id="wsTaskTitle" class="ws-input" name="title" type="text" maxlength="160" required placeholder="VD: Ôn chuyên đề hàm số & làm 10 câu trắc nghiệm" value="${esc(titleVal)}" />
            </div>
            <div class="ws-field">
              <label for="wsTaskSubject">Môn học</label>
              <select id="wsTaskSubject" class="ws-select" name="subject">${subjectOptionsHtml(subVal, false)}</select>
            </div>
            <div class="ws-field">
              <label for="wsTaskDue">Ngày thực hiện</label>
              <input id="wsTaskDue" class="ws-input" name="dueDate" type="date" value="${esc(dueVal)}" required />
            </div>
            <div class="ws-field">
              <label for="wsTaskDuration">Thời lượng (phút)</label>
              <input id="wsTaskDuration" class="ws-input" name="durationMin" type="number" min="5" max="300" step="5" value="${esc(durVal)}" />
            </div>
            <div class="ws-field">
              <label for="wsTaskPriority">Mức ưu tiên</label>
              <select id="wsTaskPriority" class="ws-select" name="priority">
                <option value="high"${prioVal === 'high' ? ' selected' : ''}>Ưu tiên cao</option>
                <option value="normal"${prioVal === 'normal' ? ' selected' : ''}>Bình thường</option>
                <option value="low"${prioVal === 'low' ? ' selected' : ''}>Nhẹ nhàng</option>
              </select>
            </div>
            <div class="ws-field ws-field-wide">
              <label for="wsTaskDoc">Gắn tài liệu đã lưu (tùy chọn)</label>
              <select id="wsTaskDoc" class="ws-select" name="docId">
                <option value="">— Không đính kèm tài liệu —</option>
                ${docChoices.map(d => `<option value="${esc(d.id)}"${d.id === docVal ? ' selected' : ''}>${esc(d.title)}${d.available ? '' : ' (Không còn trên kho)'}</option>`).join('')}
              </select>
            </div>
            <div class="ws-form-actions">
              <button class="ws-btn ws-btn-primary" type="submit">${editing ? 'Lưu thay đổi' : 'Thêm vào kế hoạch'}</button>
              ${editing ? `<button class="ws-btn ws-btn-secondary" type="button" data-ws-cancel-edit>Hủy</button>` : ''}
            </div>
          </form>
        </section>`;
    }

    function renderTemplatesSection() {
      const templates = getPlanTemplates(ui.templateStartDate || todayIso());
      const activeTpl = ui.activeTemplateId ? templates.find(t => t.id === ui.activeTemplateId) : null;

      return `
        <section class="ws-card ws-templates-card">
          <div class="ws-card-head">
            <div>
              <h2 class="ws-card-title">Mẫu kế hoạch tham khảo</h2>
              <p class="ws-card-sub">Chọn mẫu để xem trước và tự chỉnh sửa tên, môn học, ngày học trước khi áp dụng</p>
            </div>
          </div>
          <div class="ws-template-grid">
            ${templates.map(tpl => `
              <button class="ws-template-btn${ui.activeTemplateId === tpl.id ? ' is-active' : ''}" type="button" data-ws-open-template="${esc(tpl.id)}">
                <span class="ws-badge ws-badge-brand">${esc(tpl.badge)}</span>
                <strong>${esc(tpl.name)}</strong>
                <span>${esc(tpl.desc)}</span>
              </button>
            `).join('')}
          </div>

          ${activeTpl ? `
            <div class="ws-template-preview">
              <div class="ws-tpl-preview-head">
                <div>
                  <h3>Xem trước &amp; chỉnh sửa: ${esc(activeTpl.name)}</h3>
                  <p>${esc(activeTpl.note)}</p>
                </div>
                <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-close-template>Đóng</button>
              </div>
              <div class="ws-tpl-globals">
                <div class="ws-field">
                  <label for="wsTplSubject">Áp dụng môn học</label>
                  <select id="wsTplSubject" class="ws-select" data-ws-tpl-subject>${subjectOptionsHtml(ui.templateSubject || activeTpl.defaultSubject, false)}</select>
                </div>
                <div class="ws-field">
                  <label for="wsTplStart">Ngày bắt đầu</label>
                  <input id="wsTplStart" class="ws-input" type="date" value="${esc(ui.templateStartDate)}" data-ws-tpl-start />
                </div>
              </div>
              <div class="ws-tpl-items">
                ${ui.templateDraftItems.map((item, idx) => `
                  <div class="ws-tpl-row">
                    <input type="checkbox" class="ws-tpl-check" data-ws-tpl-idx="${esc(idx)}" data-ws-tpl-field="selected"${item.selected ? ' checked' : ''} aria-label="Chọn mục ${esc(idx + 1)}" />
                    <input type="text" class="ws-input ws-tpl-title" maxlength="160" value="${esc(item.title)}" data-ws-tpl-idx="${esc(idx)}" data-ws-tpl-field="title" aria-label="Tên nhiệm vụ mẫu ${esc(idx + 1)}" />
                    <input type="date" class="ws-input ws-tpl-date" value="${esc(item.dueDate)}" data-ws-tpl-idx="${esc(idx)}" data-ws-tpl-field="dueDate" aria-label="Ngày học mẫu ${esc(idx + 1)}" />
                    <input type="number" class="ws-input ws-tpl-dur" min="5" max="300" step="5" value="${esc(item.durationMin)}" data-ws-tpl-idx="${esc(idx)}" data-ws-tpl-field="durationMin" aria-label="Thời lượng phút ${esc(idx + 1)}" />
                  </div>
                `).join('')}
              </div>
              <div class="ws-form-actions">
                <button class="ws-btn ws-btn-primary" type="button" data-ws-apply-template>Áp dụng ${esc(ui.templateDraftItems.filter(x => x.selected).length)} nhiệm vụ vào kế hoạch</button>
                <button class="ws-btn ws-btn-secondary" type="button" data-ws-close-template>Hủy</button>
              </div>
            </div>
          ` : ''}
        </section>`;
    }

    function renderPlannerTab() {
      const today = todayIso();
      const allTasks = getTasks();
      const counts = {
        today: allTasks.filter(t => !t.done && t.dueDate === today).length,
        upcoming: allTasks.filter(t => !t.done && t.dueDate > today).length,
        overdue: allTasks.filter(t => !t.done && t.dueDate < today).length,
        done: allTasks.filter(t => t.done).length,
        all: allTasks.length
      };
      const filtered = getTasks({
        status: ui.taskFilter === 'all' ? undefined : ui.taskFilter,
        subject: ui.taskSubjectFilter
      });

      const filterPills = [
        { id: 'today', label: 'Hôm nay' },
        { id: 'upcoming', label: 'Sắp tới' },
        { id: 'overdue', label: 'Quá hạn' },
        { id: 'done', label: 'Đã xong' },
        { id: 'all', label: 'Tất cả' }
      ];

      return `
        <div class="ws-panel" role="tabpanel" aria-label="Kế hoạch và Lịch">
          ${renderCalendarSection(allTasks)}
          ${renderTaskFormSection(allTasks)}
          ${renderTemplatesSection()}

          <section class="ws-card">
            <div class="ws-card-head ws-wrap-head">
              <div>
                <h2 class="ws-card-title">Danh sách nhiệm vụ</h2>
                <p class="ws-card-sub">Tối đa ${esc(MAX_TASKS)} nhiệm vụ lưu cục bộ (${esc(allTasks.length)}/${esc(MAX_TASKS)})</p>
              </div>
              <div class="ws-filter-controls">
                <label class="sr-only" for="wsTaskSubFilter">Lọc theo môn học</label>
                <select id="wsTaskSubFilter" class="ws-select ws-select-sm" data-ws-task-sub-filter>
                  ${subjectOptionsHtml(ui.taskSubjectFilter, true)}
                </select>
              </div>
            </div>

            <div class="ws-chip-row" role="group" aria-label="Lọc trạng thái nhiệm vụ">
              ${filterPills.map(fp => `
                <button class="ws-chip${ui.taskFilter === fp.id ? ' is-active' : ''}${fp.id === 'overdue' && counts.overdue > 0 ? ' is-warn' : ''}" type="button" data-ws-task-filter="${esc(fp.id)}">
                  <span>${esc(fp.label)}</span>
                  <span class="ws-chip-count">${esc(counts[fp.id])}</span>
                </button>
              `).join('')}
            </div>

            ${filtered.length ? `
              <ul class="ws-task-list">
                ${filtered.map(t => {
                  const isOver = !t.done && t.dueDate < today;
                  return `
                    <li class="ws-task-item${t.done ? ' is-done' : ''}${isOver ? ' is-overdue' : ''}">
                      <button class="ws-check-btn${t.done ? ' is-checked' : ''}" type="button" data-ws-toggle-task="${esc(t.id)}" aria-pressed="${t.done ? 'true' : 'false'}" aria-label="${t.done ? 'Bỏ hoàn thành' : 'Đánh dấu hoàn thành'} ${esc(t.title)}">
                        ${t.done ? WS_ICONS.check : ''}
                      </button>
                      <div class="ws-task-main">
                        <div class="ws-task-title-row">
                          <span class="ws-task-title">${esc(t.title)}</span>
                          ${isOver ? `<span class="ws-badge ws-badge-danger">Quá hạn</span>` : ''}
                          ${t.done ? `<span class="ws-badge ws-badge-ok">Đã xong</span>` : ''}
                        </div>
                        <div class="ws-task-meta">
                          <span class="ws-pill">${esc(t.subject)}</span>
                          <span class="ws-meta-txt">${esc(formatViDate(t.dueDate))}</span>
                          <span class="ws-meta-txt">${esc(t.durationMin)} phút</span>
                          <span class="ws-prio ws-prio-${esc(t.priority)}">${esc(priorityLabel(t.priority))}</span>
                        </div>
                        ${renderTaskLinkBadge(t)}
                      </div>
                      <div class="ws-task-actions">
                        <button class="ws-icon-btn" type="button" data-ws-edit-task="${esc(t.id)}" title="Chỉnh sửa nhiệm vụ" aria-label="Chỉnh sửa ${esc(t.title)}">${WS_ICONS.edit}</button>
                        <button class="ws-icon-btn is-danger" type="button" data-ws-delete-task="${esc(t.id)}" title="Xóa nhiệm vụ" aria-label="Xóa ${esc(t.title)}">${WS_ICONS.trash}</button>
                      </div>
                    </li>`;
                }).join('')}
              </ul>
            ` : `
              <div class="ws-empty-inline">
                <p>Không có nhiệm vụ nào phù hợp bộ lọc hiện tại.</p>
              </div>
            `}
          </section>
        </div>`;
    }

    // -----------------------------------------------------------------------
    // Tab 3: Personal Collections 2.0 + Existing Saved & History
    // -----------------------------------------------------------------------
    function buildDocRecordFromRef(ref, extra) {
      const live = resolveLiveDoc(liveIndex, ref);
      const bmObj = typeof ref === 'object' && ref ? ref : null;
      const canonicalId = live ? stableDocId(live) : (bmObj ? stableDocId(bmObj) : String(ref || ''));
      const slug = (live && live.slug) || (bmObj && bmObj.slug) || '';
      const title = (live && live.title) || (bmObj && bmObj.title) || `Tài liệu (${canonicalId})`;
      const subject = (live && live.subject) || (bmObj && bmObj.subject) || 'Tài liệu';
      const grade = (live && live.grade) || (bmObj && bmObj.grade) || '';
      const type = (live && live.type) || (bmObj && bmObj.type) || 'Tài liệu';
      const file = (live && (live.file || live.formatLabel)) || (bmObj && bmObj.file) || 'PDF';
      const available = !catalogReady || Boolean(live);
      const url = live ? H.detailUrlFor(live) : '';

      return {
        canonicalId,
        slug,
        title,
        subject,
        grade,
        type,
        file,
        available,
        live,
        url,
        savedAt: bmObj?.savedAt || extra?.savedAt || 0,
        viewedAt: bmObj?.viewedAt || extra?.viewedAt || 0
      };
    }

    function renderCollectionsTab() {
      const st = getState();
      const bookmarks = getBookmarksSafe();
      const history = getHistorySafe();
      const collections = st.collections;

      // Index bookmarks by canonical ID & slug for fast metadata lookup when viewing custom collections / studiedIds
      const bmLookup = new Map();
      bookmarks.forEach(bm => {
        const sid = stableDocId(bm);
        if (sid) bmLookup.set(sid, bm);
        if (bm.slug) bmLookup.set(bm.slug, bm);
        const live = resolveLiveDoc(liveIndex, bm);
        if (live) bmLookup.set(stableDocId(live), bm);
      });
      const histLookup = new Map();
      history.forEach(h => {
        const sid = stableDocId(h);
        if (sid) histLookup.set(sid, h);
        if (h.slug) histLookup.set(h.slug, h);
      });

      // Validate active view still exists
      if (
        ui.activeCollectionView !== 'all-saved' &&
        ui.activeCollectionView !== 'studied' &&
        ui.activeCollectionView !== 'history' &&
        !collections.some(c => c.id === ui.activeCollectionView)
      ) {
        ui.activeCollectionView = 'all-saved';
      }

      const activeCol = collections.find(c => c.id === ui.activeCollectionView) || null;
      let items = [];

      if (ui.activeCollectionView === 'all-saved') {
        items = bookmarks.map(bm => buildDocRecordFromRef(bm));
      } else if (ui.activeCollectionView === 'history') {
        items = history.map(h => buildDocRecordFromRef(h));
      } else if (ui.activeCollectionView === 'studied') {
        items = st.studiedIds.map(id => {
          const ref = resolveLiveDoc(liveIndex, id) || bmLookup.get(id) || histLookup.get(id) || id;
          return buildDocRecordFromRef(ref);
        });
      } else if (activeCol) {
        items = activeCol.docIds.map(id => {
          const ref = resolveLiveDoc(liveIndex, id) || bmLookup.get(id) || histLookup.get(id) || id;
          return buildDocRecordFromRef(ref);
        });
      }

      // Search & sort
      const qNorm = H.normalizeText(ui.docSearch || '');
      if (qNorm) {
        items = items.filter(it =>
          H.normalizeText(`${it.title} ${it.subject} ${it.type} ${it.grade}`).includes(qNorm)
        );
      }

      if (ui.docSort === 'title') {
        items.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
      } else if (ui.docSort === 'subject') {
        items.sort((a, b) => a.subject.localeCompare(b.subject, 'vi') || a.title.localeCompare(b.title, 'vi'));
      } else {
        items.sort((a, b) => (b.savedAt || b.viewedAt || 0) - (a.savedAt || a.viewedAt || 0));
      }

      const viewTitle = ui.activeCollectionView === 'all-saved'
        ? 'Tất cả tài liệu đã lưu'
        : ui.activeCollectionView === 'studied'
          ? 'Đã đánh dấu học xong'
          : ui.activeCollectionView === 'history'
            ? 'Đã xem gần đây'
            : (activeCol ? activeCol.name : 'Bộ sưu tập');

      return `
        <div class="ws-panel" role="tabpanel" aria-label="Bộ sưu tập và Đã lưu">
          <div class="ws-collections-layout">
            <aside class="ws-col-sidebar">
              <div class="ws-col-group-label">Thư viện cá nhân</div>
              <div class="ws-col-nav" role="tablist" aria-label="Chọn danh mục tài liệu">
                <button class="ws-col-item${ui.activeCollectionView === 'all-saved' ? ' is-active' : ''}" type="button" data-ws-col-view="all-saved">
                  <span class="ws-col-ico">${WS_ICONS.bookmark}</span>
                  <span class="ws-col-name">Tất cả đã lưu</span>
                  <span class="ws-col-count">${esc(bookmarks.length)}</span>
                </button>
                <button class="ws-col-item${ui.activeCollectionView === 'studied' ? ' is-active' : ''}" type="button" data-ws-col-view="studied">
                  <span class="ws-col-ico is-ok">${WS_ICONS.check}</span>
                  <span class="ws-col-name">Đã đánh dấu học xong</span>
                  <span class="ws-col-count">${esc(st.studiedIds.length)}</span>
                </button>
                <button class="ws-col-item${ui.activeCollectionView === 'history' ? ' is-active' : ''}" type="button" data-ws-col-view="history">
                  <span class="ws-col-ico">${WS_ICONS.clock}</span>
                  <span class="ws-col-name">Đã xem gần đây</span>
                  <span class="ws-col-count">${esc(history.length)}</span>
                </button>
              </div>

              <div class="ws-col-group-head">
                <span class="ws-col-group-label">Bộ sưu tập (${esc(collections.length)}/${esc(MAX_COLLECTIONS)})</span>
                <button class="ws-link-btn" type="button" data-ws-toggle-new-col>${ui.showNewCollectionForm ? 'Đóng' : '+ Tạo mới'}</button>
              </div>

              ${ui.showNewCollectionForm ? `
                <form class="ws-new-col-form" data-ws-new-col-form>
                  <label class="sr-only" for="wsNewColName">Tên bộ sưu tập mới</label>
                  <input id="wsNewColName" class="ws-input" name="name" type="text" maxlength="60" placeholder="VD: Ôn thi giữa kỳ Toán" required />
                  <div class="ws-swatch-row" role="group" aria-label="Chọn màu bộ sưu tập">
                    ${COLLECTION_COLORS.map(c => `
                      <button class="ws-swatch ws-swatch-${esc(c.id)}${ui.newColColor === c.id ? ' is-active' : ''}" type="button" data-ws-col-color="${esc(c.id)}" title="${esc(c.label)}" aria-label="Màu ${esc(c.label)}" aria-pressed="${ui.newColColor === c.id ? 'true' : 'false'}"></button>
                    `).join('')}
                  </div>
                  <div class="ws-icon-picker" role="group" aria-label="Chọn biểu tượng bộ sưu tập">
                    ${COLLECTION_ICON_LIST.map(ic => `
                      <button class="ws-ico-pick${ui.newColIcon === ic.id ? ' is-active' : ''}" type="button" data-ws-col-icon="${esc(ic.id)}" title="${esc(ic.label)}" aria-label="${esc(ic.label)}" aria-pressed="${ui.newColIcon === ic.id ? 'true' : 'false'}">
                        ${WS_ICONS[ic.id] || WS_ICONS.folder}
                      </button>
                    `).join('')}
                  </div>
                  <button class="ws-btn ws-btn-primary ws-btn-sm ws-full" type="submit">Tạo bộ sưu tập</button>
                </form>
              ` : ''}

              <div class="ws-col-nav">
                ${collections.length ? collections.map(col => `
                  <button class="ws-col-item${ui.activeCollectionView === col.id ? ' is-active' : ''}" type="button" data-ws-col-view="${esc(col.id)}">
                    <span class="ws-col-dot ws-dot-${esc(col.color)}" aria-hidden="true"></span>
                    <span class="ws-col-ico">${WS_ICONS[col.icon] || WS_ICONS.folder}</span>
                    <span class="ws-col-name">${esc(col.name)}</span>
                    <span class="ws-col-count">${esc(col.docIds.length)}</span>
                  </button>
                `).join('') : `
                  <p class="ws-col-hint">Tạo bộ sưu tập riêng để gom đề thi, công thức hoặc tài liệu theo từng giai đoạn ôn tập.</p>
                `}
              </div>
            </aside>

            <div class="ws-col-main">
              <div class="ws-card">
                <div class="ws-col-toolbar">
                  <div>
                    <h2 class="ws-card-title">${esc(viewTitle)}</h2>
                    <p class="ws-card-sub">${ui.activeCollectionView === 'studied'
                      ? 'Chỉ gồm tài liệu bạn chủ động bấm "Đã học xong" — không tự động đánh dấu khi xem PDF.'
                      : `${esc(items.length)} tài liệu`
                    }</p>
                  </div>
                  <div class="ws-col-actions">
                    ${activeCol ? `
                      <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-start-rename="${esc(activeCol.id)}">${WS_ICONS.edit}<span>Đổi tên</span></button>
                      <button class="ws-btn ws-btn-ghost ws-btn-sm is-danger-text" type="button" data-ws-ask-delete-col="${esc(activeCol.id)}">${WS_ICONS.trash}<span>Xóa</span></button>
                    ` : ''}
                    ${ui.activeCollectionView === 'history' && history.length ? `
                      <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-clear-history>Xóa lịch sử xem</button>
                    ` : ''}
                  </div>
                </div>

                ${activeCol && ui.renamingColId === activeCol.id ? `
                  <form class="ws-inline-confirm" data-ws-rename-col-form="${esc(activeCol.id)}">
                    <label class="sr-only" for="wsRenameColInput">Tên mới cho bộ sưu tập</label>
                    <input id="wsRenameColInput" class="ws-input" name="name" type="text" maxlength="60" value="${esc(activeCol.name)}" required />
                    <button class="ws-btn ws-btn-primary ws-btn-sm" type="submit">Lưu tên</button>
                    <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-cancel-rename>Hủy</button>
                  </form>
                ` : ''}

                ${activeCol && ui.confirmDeleteColId === activeCol.id ? `
                  <div class="ws-inline-confirm is-danger" role="alert">
                    <span>Xóa bộ sưu tập <strong>"${esc(activeCol.name)}"</strong>? Tài liệu gốc trong danh sách Đã lưu vẫn được giữ nguyên.</span>
                    <div class="ws-confirm-btns">
                      <button class="ws-btn ws-btn-danger ws-btn-sm" type="button" data-ws-confirm-delete-col="${esc(activeCol.id)}">Xác nhận xóa</button>
                      <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-cancel-delete-col>Hủy</button>
                    </div>
                  </div>
                ` : ''}

                <div class="ws-search-bar">
                  <div class="ws-search-input-wrap">
                    <span class="ws-search-ico" aria-hidden="true">${WS_ICONS.search}</span>
                    <label class="sr-only" for="wsDocSearch">Tìm trong danh sách tài liệu</label>
                    <input id="wsDocSearch" class="ws-input ws-search-input" type="search" value="${esc(ui.docSearch)}" placeholder="Tìm theo tên tài liệu, môn học, lớp..." data-ws-doc-search />
                  </div>
                  <label class="sr-only" for="wsDocSort">Sắp xếp tài liệu</label>
                  <select id="wsDocSort" class="ws-select ws-select-sm" data-ws-doc-sort>
                    <option value="recent"${ui.docSort === 'recent' ? ' selected' : ''}>Gần đây nhất</option>
                    <option value="title"${ui.docSort === 'title' ? ' selected' : ''}>Tên A → Z</option>
                    <option value="subject"${ui.docSort === 'subject' ? ' selected' : ''}>Theo môn học</option>
                  </select>
                </div>

                ${items.length ? `
                  <div class="ws-doc-grid">
                    ${items.map(item => {
                      const studied = isStudiedDoc(item.live || { id: item.canonicalId, slug: item.slug });
                      const inCols = collections.filter(c => c.docIds.includes(item.canonicalId));
                      const isAssignOpen = ui.assignDocKey === item.canonicalId;
                      const otherCols = activeCol ? collections.filter(c => c.id !== activeCol.id) : [];
                      const isSaved = Boolean(item.slug && global.HDTLibrary && global.HDTLibrary.isBookmarked(item.slug));

                      return `
                        <article class="ws-doc-card${studied ? ' is-studied' : ''}${item.available ? '' : ' is-missing'}">
                          <div class="ws-doc-head">
                            <span class="ws-pill">${esc(item.subject)}${item.grade ? ` · Lớp ${esc(item.grade)}` : ''}</span>
                            ${item.available
                              ? `<span class="ws-meta-txt">${esc(item.file)}</span>`
                              : renderDocAvailabilityBadge()
                            }
                          </div>

                          <h3 class="ws-doc-title">
                            ${item.available && item.url
                              ? `<a href="${esc(item.url)}">${esc(item.title)}</a>`
                              : `<span>${esc(item.title)}</span>`
                            }
                          </h3>

                          <div class="ws-doc-tags">
                            <span class="ws-meta-chip">${esc(item.type)}</span>
                            ${item.viewedAt && ui.activeCollectionView === 'history' && global.HDTLibrary
                              ? `<span class="ws-meta-chip">${esc(global.HDTLibrary.formatRelativeTime(item.viewedAt))}</span>`
                              : ''
                            }
                            ${inCols.map(c => `<span class="ws-col-tag"><span class="ws-col-dot ws-dot-${esc(c.color)}"></span>${esc(c.name)}</span>`).join('')}
                          </div>

                          <div class="ws-doc-controls">
                            <button class="ws-studied-btn${studied ? ' is-studied' : ''}" type="button" data-ws-toggle-studied="${esc(item.canonicalId)}" data-ws-doc-slug="${esc(item.slug)}" aria-pressed="${studied ? 'true' : 'false'}">
                              ${WS_ICONS.check}
                              <span>${studied ? 'Đã học xong' : 'Đánh dấu đã học'}</span>
                            </button>

                            <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-toggle-assign="${esc(item.canonicalId)}" aria-expanded="${isAssignOpen ? 'true' : 'false'}">
                              ${WS_ICONS.folder}
                              <span>Bộ sưu tập${inCols.length ? ` (${esc(inCols.length)})` : ''}</span>
                            </button>
                          </div>

                          ${isAssignOpen ? `
                            <div class="ws-assign-box">
                              <div class="ws-assign-title">Gán vào nhiều bộ sưu tập:</div>
                              ${collections.length ? `
                                <div class="ws-assign-list">
                                  ${collections.map(c => {
                                    const checked = c.docIds.includes(item.canonicalId);
                                    return `
                                      <label class="ws-assign-opt">
                                        <input type="checkbox" data-ws-assign-col="${esc(c.id)}" data-ws-assign-doc="${esc(item.canonicalId)}"${checked ? ' checked' : ''} />
                                        <span class="ws-col-dot ws-dot-${esc(c.color)}"></span>
                                        <span>${esc(c.name)}</span>
                                      </label>`;
                                  }).join('')}
                                </div>
                              ` : `<p class="ws-col-hint">Bạn chưa tạo bộ sưu tập nào. Bấm "+ Tạo mới" ở cột bên trái.</p>`}
                              ${activeCol && otherCols.length ? `
                                <div class="ws-move-row">
                                  <select class="ws-select ws-select-sm" data-ws-move-target="${esc(item.canonicalId)}" aria-label="Chuyển sang bộ sưu tập khác">
                                    ${otherCols.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
                                  </select>
                                  <button class="ws-btn ws-btn-secondary ws-btn-sm" type="button" data-ws-move-doc="${esc(item.canonicalId)}" data-ws-move-from="${esc(activeCol.id)}">Chuyển sang</button>
                                </div>
                              ` : ''}
                            </div>
                          ` : ''}

                          <div class="ws-doc-foot">
                            ${item.available && item.url
                              ? `<a class="ws-link-btn" href="${esc(item.url)}">Xem tài liệu →</a>`
                              : `<a class="ws-link-btn" href="danh-muc.html?q=${encodeURIComponent(item.title.slice(0, 32))}">Tìm bản thay thế →</a>`
                            }
                            <div class="ws-doc-foot-right">
                              ${activeCol ? `
                                <button class="ws-text-btn" type="button" data-ws-remove-from-col="${esc(activeCol.id)}" data-ws-doc-id="${esc(item.canonicalId)}">Gỡ khỏi BST</button>
                              ` : ''}
                              ${ui.activeCollectionView === 'history' && item.slug ? `
                                ${!isSaved ? `<button class="ws-text-btn" type="button" data-ws-save-from-history="${esc(item.slug)}">Lưu</button>` : ''}
                                <button class="ws-text-btn is-danger-text" type="button" data-ws-remove-history="${esc(item.slug)}">Ẩn</button>
                              ` : ''}
                              ${ui.activeCollectionView === 'all-saved' && item.slug ? `
                                <button class="ws-text-btn is-danger-text" type="button" data-ws-remove-bookmark="${esc(item.slug)}">Bỏ lưu</button>
                              ` : ''}
                            </div>
                          </div>
                        </article>`;
                    }).join('')}
                  </div>
                ` : `
                  <div class="ws-empty-inline">
                    <p>${qNorm
                      ? 'Không tìm thấy tài liệu nào khớp từ khóa tìm kiếm.'
                      : (ui.activeCollectionView === 'all-saved'
                        ? 'Bạn chưa lưu tài liệu nào. Hãy bấm biểu tượng lưu trên thẻ tài liệu ở Kho tài liệu.'
                        : ui.activeCollectionView === 'studied'
                          ? 'Chưa có tài liệu nào được đánh dấu học xong. Hãy mở danh sách Đã lưu và tự đánh dấu khi bạn hoàn thành.'
                          : ui.activeCollectionView === 'history'
                            ? 'Chưa có lịch sử xem gần đây trên trình duyệt này.'
                            : 'Bộ sưu tập này chưa có tài liệu. Chọn "Tất cả đã lưu" và bấm "Bộ sưu tập" trên tài liệu bất kỳ để thêm vào đây.')
                    }</p>
                    <a class="ws-btn ws-btn-primary ws-btn-sm" href="danh-muc.html">Khám phá Kho tài liệu →</a>
                  </div>
                `}
              </div>
            </div>
          </div>
        </div>`;
    }

    // -----------------------------------------------------------------------
    // Tab 4: Focus Mount
    // -----------------------------------------------------------------------
    function renderFocusTab() {
      return `
        <div class="ws-panel" role="tabpanel" aria-label="Tập trung">
          <div class="ws-card ws-focus-shell">
            <div class="ws-card-head">
              <div>
                <h2 class="ws-card-title">Chế độ tập trung</h2>
                <p class="ws-card-sub">Bấm giờ học theo phiên, tự ghi nhận thời gian thực tế vào Tiến độ tuần</p>
              </div>
            </div>
            <div id="wsFocusMount" class="ws-focus-mount"></div>
          </div>
        </div>`;
    }

    // -----------------------------------------------------------------------
    // Tab 5: Healthy Study Progress
    // -----------------------------------------------------------------------
    function renderProgressTab() {
      const s = getProgressSummary();
      const maxTasks = Math.max(1, ...s.weeklyDays.map(d => d.tasksDone));
      const maxMins = Math.max(15, ...s.weeklyDays.map(d => d.focusMinutes));

      return `
        <div class="ws-panel" role="tabpanel" aria-label="Tiến độ học tập">
          <div class="ws-streak-banner">
            <div class="ws-streak-num">
              <strong>${esc(s.streakDays)}</strong>
              <span>ngày đều</span>
            </div>
            <div class="ws-streak-copy">
              <h2>Nhịp học thực tế của bạn</h2>
              <p>${esc(s.streakMessage)}</p>
            </div>
          </div>

          <div class="ws-kpi-grid">
            <div class="ws-kpi-card">
              <div class="ws-kpi-label">Nhiệm vụ đã hoàn thành</div>
              <div class="ws-kpi-value">${esc(s.completedTasksTotal)}</div>
              <div class="ws-kpi-sub">${esc(s.completedTasksThisWeek)} việc trong 7 ngày qua</div>
            </div>
            <div class="ws-kpi-card">
              <div class="ws-kpi-label">Tài liệu đã đánh dấu học xong</div>
              <div class="ws-kpi-value">${esc(s.studiedDocsCount)}</div>
              <div class="ws-kpi-sub">Đánh dấu thủ công · ${esc(s.savedDocsCount)} đã lưu</div>
            </div>
            <div class="ws-kpi-card">
              <div class="ws-kpi-label">Phút tập trung tuần này</div>
              <div class="ws-kpi-value">${esc(s.focusMinutesThisWeek)}<span class="ws-kpi-unit">p</span></div>
              <div class="ws-kpi-sub">Tổng tích lũy: ${esc(s.focusMinutesTotal)} phút</div>
            </div>
            <div class="ws-kpi-card">
              <div class="ws-kpi-label">Bộ sưu tập cá nhân</div>
              <div class="ws-kpi-value">${esc(s.collectionsCount)}</div>
              <div class="ws-kpi-sub">Tổ chức học liệu theo mục tiêu</div>
            </div>
          </div>

          <div class="ws-progress-grid">
            <section class="ws-card">
              <div class="ws-card-head">
                <div>
                  <h2 class="ws-card-title">Hoạt động 7 ngày gần nhất</h2>
                  <p class="ws-card-sub">Thống kê thực tế từ nhiệm vụ hoàn thành &amp; phiên tập trung</p>
                </div>
              </div>

              <div class="ws-chart-legend">
                <span><i class="ws-leg-dot is-brand"></i>Nhiệm vụ xong</span>
                <span><i class="ws-leg-dot is-emerald"></i>Phút tập trung</span>
              </div>

              <div class="ws-bar-chart" role="img" aria-label="Biểu đồ nhiệm vụ hoàn thành và phút tập trung 7 ngày gần nhất">
                ${s.weeklyDays.map(d => {
                  const taskH = d.tasksDone > 0 ? Math.max(10, Math.round((d.tasksDone / maxTasks) * 100)) : 4;
                  const minH = d.focusMinutes > 0 ? Math.max(10, Math.round((d.focusMinutes / maxMins) * 100)) : 4;
                  return `
                    <div class="ws-bar-col${d.isToday ? ' is-today' : ''}">
                      <div class="ws-bar-pair">
                        <div class="ws-bar-track" title="${esc(d.label)}: ${esc(d.tasksDone)} nhiệm vụ xong">
                          <span class="ws-bar-fill is-brand${d.tasksDone === 0 ? ' is-zero' : ''}" style="height:${esc(taskH)}%"></span>
                        </div>
                        <div class="ws-bar-track" title="${esc(d.label)}: ${esc(d.focusMinutes)} phút tập trung">
                          <span class="ws-bar-fill is-emerald${d.focusMinutes === 0 ? ' is-zero' : ''}" style="height:${esc(minH)}%"></span>
                        </div>
                      </div>
                      <div class="ws-bar-vals">
                        <span>${esc(d.tasksDone)}</span>·<span>${esc(d.focusMinutes)}p</span>
                      </div>
                      <div class="ws-bar-label">${esc(d.shortLabel)}</div>
                    </div>`;
                }).join('')}
              </div>
            </section>

            <section class="ws-card">
              <div class="ws-card-head">
                <div>
                  <h2 class="ws-card-title">Mục tiêu tuần này</h2>
                  <p class="ws-card-sub">Điều chỉnh vừa sức — học đều quan trọng hơn học dồn</p>
                </div>
              </div>

              <div class="ws-goal-meter">
                <div class="ws-goal-row">
                  <span>Nhiệm vụ hoàn thành</span>
                  <strong>${esc(s.completedTasksThisWeek)} / ${esc(s.goals.weeklyTasks)} (${esc(s.taskGoalPercent)}%)</strong>
                </div>
                <div class="ws-progress-bar"><span style="width:${esc(s.taskGoalPercent)}%"></span></div>
              </div>

              <div class="ws-goal-meter">
                <div class="ws-goal-row">
                  <span>Thời gian tập trung</span>
                  <strong>${esc(s.focusMinutesThisWeek)} / ${esc(s.goals.weeklyMinutes)} phút (${esc(s.minutesGoalPercent)}%)</strong>
                </div>
                <div class="ws-progress-bar is-emerald"><span style="width:${esc(s.minutesGoalPercent)}%"></span></div>
              </div>

              <form class="ws-goal-form" data-ws-goal-form>
                <div class="ws-field">
                  <label for="wsGoalTasks">Mục tiêu nhiệm vụ / tuần</label>
                  <input id="wsGoalTasks" class="ws-input" name="weeklyTasks" type="number" min="1" max="50" value="${esc(s.goals.weeklyTasks)}" />
                </div>
                <div class="ws-field">
                  <label for="wsGoalMinutes">Mục tiêu phút tập trung / tuần</label>
                  <input id="wsGoalMinutes" class="ws-input" name="weeklyMinutes" type="number" min="30" max="1800" step="15" value="${esc(s.goals.weeklyMinutes)}" />
                </div>
                <button class="ws-btn ws-btn-secondary ws-btn-sm" type="submit">Cập nhật mục tiêu</button>
              </form>
            </section>
          </div>

          <section class="ws-card">
            <div class="ws-card-head">
              <div>
                <h2 class="ws-card-title">Tiến độ theo môn học</h2>
                <p class="ws-card-sub">Tổng hợp từ nhiệm vụ &amp; tài liệu đã lưu của riêng bạn</p>
              </div>
            </div>
            ${s.bySubject.length ? `
              <div class="ws-subject-grid">
                ${s.bySubject.map(row => {
                  const pct = row.tasksTotal > 0 ? Math.round((row.tasksDone / row.tasksTotal) * 100) : 0;
                  return `
                    <div class="ws-subject-card tone-${esc(row.tone)}">
                      <div class="ws-subject-top">
                        <strong>${esc(row.subject)}</strong>
                        <span class="ws-meta-txt">${esc(row.tasksDone)}/${esc(row.tasksTotal)} nhiệm vụ</span>
                      </div>
                      <div class="ws-progress-bar"><span style="width:${esc(pct)}%"></span></div>
                      <div class="ws-subject-foot">
                        <span>Đã lưu: ${esc(row.savedCount)}</span>
                        <span>Đã học xong: ${esc(row.studiedCount)}</span>
                      </div>
                    </div>`;
                }).join('')}
              </div>
            ` : `
              <div class="ws-empty-inline">
                <p>Chưa có dữ liệu theo môn. Hãy thêm nhiệm vụ ở Kế hoạch hoặc lưu tài liệu để theo dõi tiến độ từng môn.</p>
              </div>
            `}
          </section>
        </div>`;
    }

    // -----------------------------------------------------------------------
    // Tab 6: Backup & Restore + PWA Install Slot
    // -----------------------------------------------------------------------
    function renderBackupTab() {
      const st = getState();
      const bmCount = getBookmarksSafe().length;

      return `
        <div class="ws-panel" role="tabpanel" aria-label="Sao lưu và Khôi phục">
          <div class="ws-backup-grid">
            <section class="ws-card">
              <div class="ws-card-head">
                <div>
                  <h2 class="ws-card-title">Xuất tệp sao lưu (.json)</h2>
                  <p class="ws-card-sub">Lưu dự phòng kế hoạch, bộ sưu tập, đánh dấu học xong, tài liệu đã lưu &amp; tùy chọn học tập</p>
                </div>
              </div>
              <ul class="ws-backup-stats">
                <li><span>Bộ sưu tập cá nhân</span><strong>${esc(st.collections.length)}</strong></li>
                <li><span>Nhiệm vụ học tập</span><strong>${esc(st.tasks.length)}</strong></li>
                <li><span>Tài liệu đã đánh dấu học xong</span><strong>${esc(st.studiedIds.length)}</strong></li>
                <li><span>Tài liệu đã lưu (Bookmark)</span><strong>${esc(bmCount)}</strong></li>
              </ul>
              <p class="ws-backup-note">Tệp xuất chỉ chứa dữ liệu học tập dạng văn bản nhẹ — tuyệt đối không chứa mật khẩu, token hay nội dung file PDF. Dữ liệu trình duyệt không tự đồng bộ giữa hai địa chỉ tên miền hoặc thiết bị: hãy xuất tệp JSON từ địa chỉ cũ rồi nhập lại tại <strong>tailieu.hdt.io.vn</strong>.</p>
              <button class="ws-btn ws-btn-primary" type="button" data-ws-export-json>
                ${WS_ICONS.download}
                <span>Tải tệp sao lưu JSON</span>
              </button>
            </section>

            <section class="ws-card">
              <div class="ws-card-head">
                <div>
                  <h2 class="ws-card-title">Khôi phục từ tệp sao lưu</h2>
                  <p class="ws-card-sub">Kiểm tra cấu trúc an toàn trước khi nhập · Tối đa 256 KB</p>
                </div>
              </div>

              <label class="ws-file-drop" for="wsImportFile">
                ${WS_ICONS.upload}
                <span>Chọn tệp <strong>.json</strong> từ máy của bạn</span>
                <small>Hệ thống luôn hiển thị xem trước trước khi ghi dữ liệu</small>
                <input id="wsImportFile" class="sr-only" type="file" accept=".json,application/json" data-ws-import-file />
              </label>

              ${ui.importError ? `
                <div class="ws-alert is-danger" role="alert">
                  ${WS_ICONS.alert}
                  <span>${esc(ui.importError)}</span>
                </div>
              ` : ''}

              ${ui.importSuccess ? `
                <div class="ws-alert is-ok" role="status">
                  ${WS_ICONS.check}
                  <span>${esc(ui.importSuccess)}</span>
                </div>
              ` : ''}

              ${ui.importPreview ? `
                <div class="ws-import-preview">
                  <h3>Xem trước dữ liệu nhập</h3>
                  ${ui.importPreview.summary.exportedAt ? `<p class="ws-meta-txt">Xuất lúc: ${esc(new Date(ui.importPreview.summary.exportedAt).toLocaleString('vi-VN'))}</p>` : ''}
                  <ul class="ws-backup-stats">
                    <li><span>Bộ sưu tập</span><strong>${esc(ui.importPreview.summary.collections)}</strong></li>
                    <li><span>Nhiệm vụ</span><strong>${esc(ui.importPreview.summary.tasks)}</strong></li>
                    <li><span>Đã học xong</span><strong>${esc(ui.importPreview.summary.studiedIds)}</strong></li>
                    <li><span>Tài liệu đã lưu</span><strong>${esc(ui.importPreview.summary.bookmarks)}</strong></li>
                  </ul>
                  ${ui.importPreview.warnings && ui.importPreview.warnings.length ? `
                    <div class="ws-alert is-warn">
                      ${WS_ICONS.info}
                      <span>${esc(ui.importPreview.warnings.join(' '))}</span>
                    </div>
                  ` : ''}

                  <div class="ws-import-modes" role="radiogroup" aria-label="Chế độ khôi phục">
                    <label class="ws-radio-card${ui.importMode === 'merge' ? ' is-active' : ''}">
                      <input type="radio" name="wsImportMode" value="merge" data-ws-import-mode="merge"${ui.importMode === 'merge' ? ' checked' : ''} />
                      <span>
                        <strong>Hợp nhất (Merge)</strong>
                        <small>Giữ dữ liệu hiện có, gộp thêm mục mới và tự loại trùng ID.</small>
                      </span>
                    </label>
                    <label class="ws-radio-card${ui.importMode === 'replace' ? ' is-active' : ''}">
                      <input type="radio" name="wsImportMode" value="replace" data-ws-import-mode="replace"${ui.importMode === 'replace' ? ' checked' : ''} />
                      <span>
                        <strong>Thay thế (Replace)</strong>
                        <small>Thay toàn bộ dữ liệu hiện tại bằng nội dung trong tệp sao lưu.</small>
                      </span>
                    </label>
                  </div>

                  <div class="ws-form-actions">
                    <button class="ws-btn ws-btn-primary" type="button" data-ws-confirm-import>Xác nhận khôi phục</button>
                    <button class="ws-btn ws-btn-secondary" type="button" data-ws-cancel-import>Hủy</button>
                  </div>
                </div>
              ` : ''}
            </section>
          </div>

          <section class="ws-card ws-danger-card">
            <div class="ws-card-head">
              <div>
                <h2 class="ws-card-title">Xóa dữ liệu học tập cục bộ</h2>
                <p class="ws-card-sub">Đặt lại không gian học tập trên trình duyệt hiện tại (không ảnh hưởng thiết bị khác)</p>
              </div>
              ${!ui.confirmClearOpen ? `
                <button class="ws-btn ws-btn-danger ws-btn-sm" type="button" data-ws-open-clear>Xóa toàn bộ dữ liệu</button>
              ` : ''}
            </div>
            ${ui.confirmClearOpen ? `
              <div class="ws-inline-confirm is-danger" role="alert">
                <div>
                  <strong>Xác nhận xóa dữ liệu cục bộ?</strong>
                  <p>Hành động này sẽ xóa kế hoạch, bộ sưu tập và danh sách đã đánh dấu học xong. Hãy tải bản sao lưu trước nếu cần giữ lại.</p>
                  <label class="ws-check-inline">
                    <input type="checkbox" id="wsClearIncludeLib" />
                    <span>Xóa luôn cả tài liệu đã lưu (Bookmark) và lịch sử xem</span>
                  </label>
                </div>
                <div class="ws-confirm-btns">
                  <button class="ws-btn ws-btn-danger ws-btn-sm" type="button" data-ws-confirm-clear>Xóa vĩnh viễn trên máy này</button>
                  <button class="ws-btn ws-btn-ghost ws-btn-sm" type="button" data-ws-cancel-clear>Hủy</button>
                </div>
              </div>
            ` : ''}
          </section>

          <div id="wsPwaInstallMount" class="ws-pwa-mount"></div>
        </div>`;
    }

    // -----------------------------------------------------------------------
    // Full Shell Render & Sub-module Mount Hooks
    // -----------------------------------------------------------------------
    function render() {
      if (destroyed || !rootEl) return;

      // Preserve focus widget DOM if already mounted & user stays on focus tab
      let savedFocusNode = null;
      if (ui.activeTab === 'focus' && ui.focusMounted) {
        const existingFocus = rootEl.querySelector('#wsFocusMount');
        if (existingFocus && existingFocus.childNodes.length > 0) {
          savedFocusNode = existingFocus;
        }
      }

      const pendingCount = getTasks({ status: 'pending' }).length;
      const savedCount = getBookmarksSafe().length;
      const storageOk = isStorageAvailable();

      const tabs = [
        { id: 'overview', label: 'Tổng quan', icon: WS_ICONS.overview, count: null },
        { id: 'planner', label: 'Kế hoạch & Lịch', icon: WS_ICONS.planner, count: pendingCount || null },
        { id: 'collections', label: 'Bộ sưu tập & Đã lưu', icon: WS_ICONS.collections, count: savedCount || null },
        { id: 'focus', label: 'Tập trung', icon: WS_ICONS.focus, count: null },
        { id: 'progress', label: 'Tiến độ', icon: WS_ICONS.progress, count: null },
        { id: 'backup', label: 'Sao lưu & Khôi phục', icon: WS_ICONS.backup, count: null }
      ];

      let bodyHtml = '';
      if (ui.activeTab === 'overview') bodyHtml = renderOverviewTab();
      else if (ui.activeTab === 'planner') bodyHtml = renderPlannerTab();
      else if (ui.activeTab === 'collections') bodyHtml = renderCollectionsTab();
      else if (ui.activeTab === 'focus') bodyHtml = renderFocusTab();
      else if (ui.activeTab === 'progress') bodyHtml = renderProgressTab();
      else if (ui.activeTab === 'backup') bodyHtml = renderBackupTab();

      rootEl.innerHTML = `
        <div class="hdt-ws">
          ${!storageOk ? `
            <div class="ws-alert is-warn ws-storage-warn" role="alert">
              ${WS_ICONS.alert}
              <span>Trình duyệt đang chặn hoặc giới hạn localStorage (chế độ riêng tư/bộ nhớ đầy). Thay đổi của bạn vẫn hoạt động tạm thời trong phiên mở trang này.</span>
            </div>
          ` : ''}

          <div class="ws-tabs-wrap">
            <div class="ws-tabs" role="tablist" aria-label="Khu vực Góc học tập của tôi">
              ${tabs.map(tb => `
                <button class="ws-tab${ui.activeTab === tb.id ? ' is-active' : ''}" type="button" role="tab" aria-selected="${ui.activeTab === tb.id ? 'true' : 'false'}" data-ws-tab="${esc(tb.id)}">
                  <span class="ws-tab-ico" aria-hidden="true">${tb.icon}</span>
                  <span>${esc(tb.label)}</span>
                  ${tb.count !== null ? `<span class="ws-tab-badge">${esc(tb.count)}</span>` : ''}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="ws-body">
            ${bodyHtml}
          </div>
        </div>`;

      // Post-render integration mounts
      if (ui.activeTab === 'overview') {
        mountExamCtaSlot();
      } else if (ui.activeTab === 'focus') {
        const focusMount = rootEl.querySelector('#wsFocusMount');
        if (focusMount) {
          if (savedFocusNode) {
            focusMount.replaceWith(savedFocusNode);
          } else {
            mountFocusWidget(focusMount);
          }
        }
      } else if (ui.activeTab === 'backup') {
        const pwaMount = rootEl.querySelector('#wsPwaInstallMount');
        if (pwaMount && global.HDTPwa && typeof global.HDTPwa.renderInstallCard === 'function') {
          try { global.HDTPwa.renderInstallCard(pwaMount); } catch (e) {}
        }
      }
    }

    function mountExamCtaSlot() {
      const slot = rootEl.querySelector('[data-hdt-exam-cta]');
      if (!slot || !global.HDTEcosystem) return;
      try {
        if (typeof global.HDTEcosystem.mountExamCtas === 'function') {
          global.HDTEcosystem.mountExamCtas(rootEl);
        } else if (typeof global.HDTEcosystem.renderExamCta === 'function') {
          global.HDTEcosystem.renderExamCta(slot, { context: 'workspace' });
        } else if (typeof global.HDTEcosystem.mountAll === 'function') {
          global.HDTEcosystem.mountAll(rootEl);
        } else if (typeof global.HDTEcosystem.init === 'function') {
          global.HDTEcosystem.init(rootEl);
        }
      } catch (e) {}
    }

    function mountFocusWidget(mountEl) {
      if (!mountEl) return;
      if (global.HDTFocus && typeof global.HDTFocus.mount === 'function') {
        try {
          global.HDTFocus.mount(mountEl, {
            tasks: getTasks(),
            subjects: H.SUBJECTS,
            onSessionLogged: () => {
              // Refresh KPI / progress cleanly without resetting active timer
              notifyWorkspaceChange();
            }
          });
          ui.focusMounted = true;
          return;
        } catch (e) {}
      }
      ui.focusMounted = false;
      mountEl.innerHTML = `
        <div class="ws-empty-inline">
          <p>Mô-đun đồng hồ Tập trung (HDT Focus) hiện chưa sẵn sàng trên trang này.</p>
        </div>`;
    }

    function scheduleRefresh() {
      if (destroyed || refreshQueued) return;
      refreshQueued = true;
      const run = () => {
        refreshQueued = false;
        if (!destroyed) render();
      };
      if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(run);
      } else {
        setTimeout(run, 0);
      }
    }

    function openTemplatePreview(tplId) {
      const templates = getPlanTemplates(ui.templateStartDate || todayIso());
      const tpl = templates.find(t => t.id === tplId);
      if (!tpl) return;
      ui.activeTemplateId = tpl.id;
      ui.templateSubject = tpl.defaultSubject;
      ui.templateStartDate = todayIso();
      ui.templateDraftItems = tpl.items.map(it => ({ ...it, selected: true }));
      render();
    }

    function triggerDownloadBackup() {
      const json = exportBackupJson();
      const filename = `hdt-study-backup-${todayIso()}.json`;
      try {
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        notifyToast('Đã tải tệp sao lưu học tập (.json)');
      } catch (e) {
        notifyToast('Không thể tải tệp sao lưu trên trình duyệt này.');
      }
    }

    // -----------------------------------------------------------------------
    // Delegated Event Handlers
    // -----------------------------------------------------------------------
    function onClick(e) {
      const target = e.target && e.target.closest ? e.target : null;
      if (!target) return;

      // Tab switch
      const tabBtn = target.closest('[data-ws-tab]');
      if (tabBtn) {
        const next = tabBtn.getAttribute('data-ws-tab');
        if (VALID_TABS.has(next) && next !== ui.activeTab) {
          if (ui.activeTab === 'focus') ui.focusMounted = false;
          ui.activeTab = next;
          render();
        }
        return;
      }

      // Go-to tab shortcut
      const gotoBtn = target.closest('[data-ws-goto]');
      if (gotoBtn) {
        const next = gotoBtn.getAttribute('data-ws-goto');
        if (VALID_TABS.has(next)) {
          if (ui.activeTab === 'focus' && next !== 'focus') ui.focusMounted = false;
          ui.activeTab = next;
          render();
        }
        return;
      }

      // Toggle task completion
      const toggleTaskBtn = target.closest('[data-ws-toggle-task]');
      if (toggleTaskBtn) {
        const tid = toggleTaskBtn.getAttribute('data-ws-toggle-task');
        const updated = toggleTask(tid);
        if (updated) {
          notifyToast(updated.done ? 'Đã hoàn thành nhiệm vụ!' : 'Đã mở lại nhiệm vụ');
        }
        return;
      }

      // Edit task
      const editTaskBtn = target.closest('[data-ws-edit-task]');
      if (editTaskBtn) {
        ui.editingTaskId = editTaskBtn.getAttribute('data-ws-edit-task');
        render();
        const titleInput = rootEl.querySelector('#wsTaskTitle');
        if (titleInput) titleInput.focus();
        return;
      }

      if (target.closest('[data-ws-cancel-edit]')) {
        ui.editingTaskId = null;
        render();
        return;
      }

      // Delete task
      const delTaskBtn = target.closest('[data-ws-delete-task]');
      if (delTaskBtn) {
        const tid = delTaskBtn.getAttribute('data-ws-delete-task');
        if (ui.editingTaskId === tid) ui.editingTaskId = null;
        if (deleteTask(tid)) notifyToast('Đã xóa nhiệm vụ');
        return;
      }

      // Task filter pills
      const filterBtn = target.closest('[data-ws-task-filter]');
      if (filterBtn) {
        ui.taskFilter = filterBtn.getAttribute('data-ws-task-filter') || 'today';
        render();
        return;
      }

      // Calendar controls
      const calModeBtn = target.closest('[data-ws-cal-mode]');
      if (calModeBtn) {
        ui.calendarMode = calModeBtn.getAttribute('data-ws-cal-mode') === 'day' ? 'day' : 'week';
        render();
        return;
      }

      const calNavBtn = target.closest('[data-ws-cal-nav]');
      if (calNavBtn) {
        const dir = Number(calNavBtn.getAttribute('data-ws-cal-nav'));
        if (dir === 0) {
          ui.selectedDate = todayIso();
        } else {
          const step = ui.calendarMode === 'week' ? 7 * dir : dir;
          ui.selectedDate = addDaysIso(ui.selectedDate, step);
        }
        render();
        return;
      }

      const calSelBtn = target.closest('[data-ws-cal-select]');
      if (calSelBtn) {
        const d = calSelBtn.getAttribute('data-ws-cal-select');
        if (isValidIsoDate(d)) {
          ui.selectedDate = d;
          render();
        }
        return;
      }

      const addForBtn = target.closest('[data-ws-open-add-for]');
      if (addForBtn) {
        const d = addForBtn.getAttribute('data-ws-open-add-for');
        if (isValidIsoDate(d)) ui.selectedDate = d;
        ui.editingTaskId = null;
        render();
        const titleInput = rootEl.querySelector('#wsTaskTitle');
        if (titleInput) titleInput.focus();
        return;
      }

      // Templates
      const openTplBtn = target.closest('[data-ws-open-template]');
      if (openTplBtn) {
        openTemplatePreview(openTplBtn.getAttribute('data-ws-open-template'));
        return;
      }

      if (target.closest('[data-ws-close-template]')) {
        ui.activeTemplateId = null;
        ui.templateDraftItems = [];
        render();
        return;
      }

      if (target.closest('[data-ws-apply-template]')) {
        const chosen = ui.templateDraftItems.filter(it => it.selected && sanitizeText(it.title, 160));
        if (!chosen.length) {
          notifyToast('Vui lòng chọn ít nhất 1 nhiệm vụ để áp dụng.');
          return;
        }
        let added = 0;
        chosen.forEach(it => {
          const created = addTask({
            title: it.title,
            subject: ui.templateSubject || 'Tổng hợp',
            dueDate: isValidIsoDate(it.dueDate) ? it.dueDate : todayIso(),
            durationMin: it.durationMin,
            priority: it.priority || 'normal'
          });
          if (created) added++;
        });
        ui.activeTemplateId = null;
        ui.templateDraftItems = [];
        ui.taskFilter = 'all';
        render();
        notifyToast(`Đã thêm ${added} nhiệm vụ từ mẫu kế hoạch!`);
        return;
      }

      // Collections sidebar & CRUD
      const colViewBtn = target.closest('[data-ws-col-view]');
      if (colViewBtn) {
        ui.activeCollectionView = colViewBtn.getAttribute('data-ws-col-view') || 'all-saved';
        ui.renamingColId = null;
        ui.confirmDeleteColId = null;
        ui.assignDocKey = null;
        render();
        return;
      }

      if (target.closest('[data-ws-toggle-new-col]')) {
        ui.showNewCollectionForm = !ui.showNewCollectionForm;
        render();
        if (ui.showNewCollectionForm) {
          const inp = rootEl.querySelector('#wsNewColName');
          if (inp) inp.focus();
        }
        return;
      }

      const colorBtn = target.closest('[data-ws-col-color]');
      if (colorBtn) {
        const c = colorBtn.getAttribute('data-ws-col-color');
        if (VALID_COLORS.has(c)) {
          ui.newColColor = c;
          render();
        }
        return;
      }

      const iconBtn = target.closest('[data-ws-col-icon]');
      if (iconBtn) {
        const ic = iconBtn.getAttribute('data-ws-col-icon');
        if (VALID_ICONS.has(ic)) {
          ui.newColIcon = ic;
          render();
        }
        return;
      }

      const startRenameBtn = target.closest('[data-ws-start-rename]');
      if (startRenameBtn) {
        ui.renamingColId = startRenameBtn.getAttribute('data-ws-start-rename');
        ui.confirmDeleteColId = null;
        render();
        const inp = rootEl.querySelector('#wsRenameColInput');
        if (inp) inp.focus();
        return;
      }

      if (target.closest('[data-ws-cancel-rename]')) {
        ui.renamingColId = null;
        render();
        return;
      }

      const askDelColBtn = target.closest('[data-ws-ask-delete-col]');
      if (askDelColBtn) {
        ui.confirmDeleteColId = askDelColBtn.getAttribute('data-ws-ask-delete-col');
        ui.renamingColId = null;
        render();
        return;
      }

      if (target.closest('[data-ws-cancel-delete-col]')) {
        ui.confirmDeleteColId = null;
        render();
        return;
      }

      const confirmDelColBtn = target.closest('[data-ws-confirm-delete-col]');
      if (confirmDelColBtn) {
        const cid = confirmDelColBtn.getAttribute('data-ws-confirm-delete-col');
        if (deleteCollection(cid)) {
          ui.confirmDeleteColId = null;
          ui.activeCollectionView = 'all-saved';
          render();
          notifyToast('Đã xóa bộ sưu tập');
        }
        return;
      }

      // Explicit manual "Đã học xong" toggle
      const studiedBtn = target.closest('[data-ws-toggle-studied]');
      if (studiedBtn) {
        const did = studiedBtn.getAttribute('data-ws-toggle-studied');
        const slug = studiedBtn.getAttribute('data-ws-doc-slug') || '';
        const nowStudied = toggleStudiedDoc({ id: did, slug });
        notifyToast(nowStudied ? 'Đã đánh dấu học xong ✓' : 'Đã bỏ đánh dấu học xong');
        return;
      }

      // Toggle assign popover
      const assignBtn = target.closest('[data-ws-toggle-assign]');
      if (assignBtn) {
        const key = assignBtn.getAttribute('data-ws-toggle-assign');
        ui.assignDocKey = ui.assignDocKey === key ? null : key;
        render();
        return;
      }

      // Move doc between collections
      const moveBtn = target.closest('[data-ws-move-doc]');
      if (moveBtn) {
        const did = moveBtn.getAttribute('data-ws-move-doc');
        const fromId = moveBtn.getAttribute('data-ws-move-from');
        const sel = rootEl.querySelector(`[data-ws-move-target="${CSS.escape ? CSS.escape(did) : did}"]`);
        const toId = sel ? sel.value : '';
        if (moveDocBetweenCollections(fromId, toId, did)) {
          ui.assignDocKey = null;
          notifyToast('Đã chuyển tài liệu sang bộ sưu tập mới');
        }
        return;
      }

      // Remove from collection
      const rmColBtn = target.closest('[data-ws-remove-from-col]');
      if (rmColBtn) {
        const cid = rmColBtn.getAttribute('data-ws-remove-from-col');
        const did = rmColBtn.getAttribute('data-ws-doc-id');
        removeDocFromCollection(cid, did);
        notifyToast('Đã gỡ khỏi bộ sưu tập');
        return;
      }

      // Remove bookmark / history
      const rmBmBtn = target.closest('[data-ws-remove-bookmark]');
      if (rmBmBtn && global.HDTLibrary) {
        global.HDTLibrary.removeBookmark(rmBmBtn.getAttribute('data-ws-remove-bookmark'));
        notifyToast('Đã bỏ lưu tài liệu');
        return;
      }

      const rmHistBtn = target.closest('[data-ws-remove-history]');
      if (rmHistBtn && global.HDTLibrary) {
        global.HDTLibrary.removeHistoryItem(rmHistBtn.getAttribute('data-ws-remove-history'));
        return;
      }

      const saveHistBtn = target.closest('[data-ws-save-from-history]');
      if (saveHistBtn && global.HDTLibrary) {
        const slug = saveHistBtn.getAttribute('data-ws-save-from-history');
        const hItem = getHistorySafe().find(x => x.slug === slug);
        if (hItem) {
          global.HDTLibrary.toggleBookmark(hItem);
          notifyToast('Đã lưu vào Tài liệu của tôi');
        }
        return;
      }

      if (target.closest('[data-ws-clear-history]') && global.HDTLibrary) {
        global.HDTLibrary.clearHistory();
        notifyToast('Đã xóa lịch sử xem gần đây');
        return;
      }

      // Backup & Restore buttons
      if (target.closest('[data-ws-export-json]')) {
        triggerDownloadBackup();
        return;
      }

      if (target.closest('[data-ws-confirm-import]')) {
        if (!ui.importRawText) return;
        const res = importBackup(ui.importRawText, { mode: ui.importMode });
        if (res.ok) {
          ui.importPreview = null;
          ui.importRawText = '';
          ui.importError = '';
          ui.importSuccess = ui.importMode === 'replace'
            ? `Đã khôi phục (thay thế): ${res.counts.collections} bộ sưu tập, ${res.counts.tasks} nhiệm vụ, ${res.counts.studiedIds} đã học xong.`
            : `Đã hợp nhất dữ liệu thành công: hiện có ${res.counts.collections} bộ sưu tập, ${res.counts.tasks} nhiệm vụ, ${res.counts.studiedIds} đã học xong.`;
          render();
          notifyToast('Khôi phục dữ liệu học tập thành công!');
        } else {
          ui.importError = (res.errors && res.errors[0]) || 'Không thể khôi phục tệp sao lưu.';
          render();
        }
        return;
      }

      if (target.closest('[data-ws-cancel-import]')) {
        ui.importPreview = null;
        ui.importRawText = '';
        ui.importError = '';
        render();
        return;
      }

      if (target.closest('[data-ws-open-clear]')) {
        ui.confirmClearOpen = true;
        render();
        return;
      }

      if (target.closest('[data-ws-cancel-clear]')) {
        ui.confirmClearOpen = false;
        render();
        return;
      }

      if (target.closest('[data-ws-confirm-clear]')) {
        const incLib = Boolean(rootEl.querySelector('#wsClearIncludeLib')?.checked);
        clearWorkspaceData({ includeLibrary: incLib });
        ui.confirmClearOpen = false;
        ui.importPreview = null;
        ui.importSuccess = '';
        render();
        notifyToast('Đã xóa dữ liệu học tập cục bộ trên trình duyệt này');
      }
    }

    function onSubmit(e) {
      const form = e.target;
      if (!form || !form.matches) return;

      // Overview quick-add task
      if (form.matches('[data-ws-quick-add]')) {
        e.preventDefault();
        const fd = new FormData(form);
        const title = sanitizeText(fd.get('title'), 160);
        const subject = normalizeTaskSubject(fd.get('subject'));
        if (!title) return;
        const created = addTask({ title, subject, dueDate: todayIso(), durationMin: 30, priority: 'normal' });
        if (created) {
          notifyToast('Đã thêm nhiệm vụ hôm nay');
        } else {
          notifyToast(`Đã đạt giới hạn tối đa ${MAX_TASKS} nhiệm vụ.`);
        }
        return;
      }

      // Full Planner add/edit task
      if (form.matches('[data-ws-task-form]')) {
        e.preventDefault();
        const fd = new FormData(form);
        const taskId = String(fd.get('taskId') || '').trim();
        const title = sanitizeText(fd.get('title'), 160);
        if (!title) return;
        const docId = sanitizeId(fd.get('docId'), 120);
        let docTitle = '';
        if (docId) {
          const live = resolveLiveDoc(liveIndex, docId);
          const bm = getBookmarksSafe().find(b => stableDocId(b) === docId || b.slug === docId);
          docTitle = (live && live.title) || (bm && bm.title) || '';
        }
        const payload = {
          title,
          subject: normalizeTaskSubject(fd.get('subject')),
          dueDate: isValidIsoDate(fd.get('dueDate')) ? String(fd.get('dueDate')) : todayIso(),
          durationMin: clampInt(fd.get('durationMin'), 5, 300, 30),
          priority: String(fd.get('priority') || 'normal'),
          docId,
          docTitle
        };
        if (taskId) {
          updateTask(taskId, payload);
          ui.editingTaskId = null;
          notifyToast('Đã cập nhật nhiệm vụ');
        } else {
          const created = addTask(payload);
          if (created) {
            ui.selectedDate = created.dueDate;
            notifyToast('Đã thêm nhiệm vụ vào kế hoạch');
          } else {
            notifyToast(`Đã đạt giới hạn tối đa ${MAX_TASKS} nhiệm vụ.`);
          }
        }
        return;
      }

      // New collection
      if (form.matches('[data-ws-new-col-form]')) {
        e.preventDefault();
        const fd = new FormData(form);
        const name = sanitizeText(fd.get('name'), 60);
        if (!name) return;
        const created = createCollection({ name, color: ui.newColColor, icon: ui.newColIcon });
        if (created) {
          ui.showNewCollectionForm = false;
          ui.activeCollectionView = created.id;
          render();
          notifyToast(`Đã tạo bộ sưu tập "${created.name}"`);
        } else {
          notifyToast(`Đã đạt giới hạn tối đa ${MAX_COLLECTIONS} bộ sưu tập.`);
        }
        return;
      }

      // Rename collection
      if (form.matches('[data-ws-rename-col-form]')) {
        e.preventDefault();
        const cid = form.getAttribute('data-ws-rename-col-form');
        const fd = new FormData(form);
        const name = sanitizeText(fd.get('name'), 60);
        if (!name) return;
        renameCollection(cid, name);
        ui.renamingColId = null;
        render();
        notifyToast('Đã đổi tên bộ sưu tập');
        return;
      }

      // Update weekly goals
      if (form.matches('[data-ws-goal-form]')) {
        e.preventDefault();
        const fd = new FormData(form);
        updateGoals({
          weeklyTasks: fd.get('weeklyTasks'),
          weeklyMinutes: fd.get('weeklyMinutes')
        });
        notifyToast('Đã cập nhật mục tiêu tuần');
      }
    }

    function onChange(e) {
      const el = e.target;
      if (!el || !el.matches) return;

      if (el.matches('[data-ws-task-sub-filter]')) {
        ui.taskSubjectFilter = el.value || 'all';
        render();
        return;
      }

      if (el.matches('[data-ws-doc-sort]')) {
        ui.docSort = el.value || 'recent';
        render();
        return;
      }

      if (el.matches('[data-ws-assign-col]')) {
        const colId = el.getAttribute('data-ws-assign-col');
        const docId = el.getAttribute('data-ws-assign-doc');
        if (el.checked) {
          addDocToCollection(colId, docId);
        } else {
          removeDocFromCollection(colId, docId);
        }
        return;
      }

      // Template preview edits
      if (el.matches('[data-ws-tpl-subject]')) {
        ui.templateSubject = el.value || 'Tổng hợp';
        return;
      }

      if (el.matches('[data-ws-tpl-start]')) {
        if (isValidIsoDate(el.value) && ui.activeTemplateId) {
          ui.templateStartDate = el.value;
          const templates = getPlanTemplates(ui.templateStartDate);
          const tpl = templates.find(t => t.id === ui.activeTemplateId);
          if (tpl) {
            ui.templateDraftItems = tpl.items.map((it, idx) => ({
              ...it,
              title: ui.templateDraftItems[idx]?.title || it.title,
              durationMin: ui.templateDraftItems[idx]?.durationMin || it.durationMin,
              selected: ui.templateDraftItems[idx] ? ui.templateDraftItems[idx].selected : true
            }));
          }
          render();
        }
        return;
      }

      if (el.matches('[data-ws-tpl-idx]')) {
        const idx = Number(el.getAttribute('data-ws-tpl-idx'));
        const field = el.getAttribute('data-ws-tpl-field');
        const item = ui.templateDraftItems[idx];
        if (!item) return;
        if (field === 'selected') {
          item.selected = Boolean(el.checked);
          render();
        } else if (field === 'dueDate' && isValidIsoDate(el.value)) {
          item.dueDate = el.value;
        } else if (field === 'durationMin') {
          item.durationMin = clampInt(el.value, 5, 300, 30);
        }
        return;
      }

      // Import mode radio
      if (el.matches('[data-ws-import-mode]')) {
        ui.importMode = el.getAttribute('data-ws-import-mode') === 'replace' ? 'replace' : 'merge';
        render();
        return;
      }

      // Import file picker
      if (el.matches('[data-ws-import-file]')) {
        const file = el.files && el.files[0];
        if (!file) return;
        ui.importError = '';
        ui.importSuccess = '';
        ui.importPreview = null;
        ui.importRawText = '';

        if (file.size > MAX_IMPORT_BYTES) {
          ui.importError = `Tệp vượt quá giới hạn an toàn 256 KB (${Math.ceil(file.size / 1024)} KB). Dữ liệu cũ vẫn giữ nguyên.`;
          render();
          return;
        }

        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || '');
          const check = validateBackupJson(text);
          if (!check.valid) {
            ui.importError = (check.errors && check.errors[0]) || 'Tệp sao lưu không hợp lệ.';
            ui.importPreview = null;
            ui.importRawText = '';
          } else {
            ui.importError = '';
            ui.importPreview = check;
            ui.importRawText = text;
          }
          render();
        };
        reader.onerror = () => {
          ui.importError = 'Không thể đọc tệp từ thiết bị.';
          render();
        };
        reader.readAsText(file, 'utf-8');
      }
    }

    function onInput(e) {
      const el = e.target;
      if (!el || !el.matches) return;

      if (el.matches('[data-ws-doc-search]')) {
        ui.docSearch = el.value || '';
        const caret = el.selectionStart;
        render();
        const nextInp = rootEl.querySelector('[data-ws-doc-search]');
        if (nextInp) {
          nextInp.focus();
          try { nextInp.setSelectionRange(caret, caret); } catch (err) {}
        }
        return;
      }

      if (el.matches('[data-ws-tpl-idx][data-ws-tpl-field="title"]')) {
        const idx = Number(el.getAttribute('data-ws-tpl-idx'));
        if (ui.templateDraftItems[idx]) {
          ui.templateDraftItems[idx].title = sanitizeText(el.value, 160);
        }
      }
    }

    function onKeyDown(e) {
      const tabBtn = e.target && e.target.closest ? e.target.closest('[data-ws-tab]') : null;
      if (!tabBtn) return;
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const tabBtns = [...rootEl.querySelectorAll('[data-ws-tab]')];
      const idx = tabBtns.indexOf(tabBtn);
      if (idx === -1) return;
      e.preventDefault();
      const nextIdx = e.key === 'ArrowRight'
        ? (idx + 1) % tabBtns.length
        : (idx - 1 + tabBtns.length) % tabBtns.length;
      const nextTab = tabBtns[nextIdx].getAttribute('data-ws-tab');
      if (VALID_TABS.has(nextTab)) {
        if (ui.activeTab === 'focus' && nextTab !== 'focus') ui.focusMounted = false;
        ui.activeTab = nextTab;
        render();
        const focused = rootEl.querySelector(`[data-ws-tab="${nextTab}"]`);
        if (focused) focused.focus();
      }
    }

    rootEl.addEventListener('click', onClick);
    rootEl.addEventListener('submit', onSubmit);
    rootEl.addEventListener('change', onChange);
    rootEl.addEventListener('input', onInput);
    rootEl.addEventListener('keydown', onKeyDown);

    const instance = {
      scheduleRefresh,
      refresh: () => render(),
      setTab: (tabId) => {
        if (VALID_TABS.has(tabId)) {
          if (ui.activeTab === 'focus' && tabId !== 'focus') ui.focusMounted = false;
          ui.activeTab = tabId;
          render();
        }
      },
      setDocs: (nextDocs) => {
        liveDocs = Array.isArray(nextDocs) ? nextDocs : [];
        liveIndex = buildLiveDocIndex(liveDocs);
        catalogReady = liveDocs.length > 0;
        render();
      },
      destroy: () => {
        destroyed = true;
        mountedInstances.delete(instance);
        rootEl.removeEventListener('click', onClick);
        rootEl.removeEventListener('submit', onSubmit);
        rootEl.removeEventListener('change', onChange);
        rootEl.removeEventListener('input', onInput);
        rootEl.removeEventListener('keydown', onKeyDown);
      }
    };

    mountedInstances.add(instance);
    render();
    return instance;
  }

  // =========================================================================
  // Export Public API
  // =========================================================================
  const HDTWorkspace = {
    SCHEMA_VERSION,
    STORAGE_KEY,
    MAX_IMPORT_BYTES,
    isStorageAvailable,
    getState,
    getTasks,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
    getCollections,
    createCollection,
    renameCollection,
    deleteCollection,
    addDocToCollection,
    removeDocFromCollection,
    moveDocBetweenCollections,
    toggleStudiedDoc,
    isStudiedDoc,
    updateGoals,
    getProgressSummary,
    getAssistantSuggestions,
    getPlanTemplates,
    exportBackupData,
    exportBackupJson,
    validateBackupJson,
    importBackup,
    clearWorkspaceData,
    mount
  };

  global.HDTWorkspace = HDTWorkspace;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HDTWorkspace;
  }
})(typeof window !== 'undefined' ? window : globalThis);
