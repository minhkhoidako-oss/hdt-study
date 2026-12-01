/* HDT Study V2.0 — Smart Library & Content Intelligence Engine (Upgrade 06.1)
 * 100% client-side, deterministic, privacy-first, zero external AI API, zero duplicate fetches.
 * Reuses window.HDT (hdt-core.js) & window.HDTLibrary (hdt-library.js) directly.
 *
 * Modules:
 *  - Versioned localStorage preferences & What's New snapshot (stable doc.id based, graceful fallback)
 *  - Weighted Recommendation Engine (Vietnamese diacritic-insensitive + synonyms + diversity + honest reasons)
 *  - Smart Collections Builder (real metadata only, reuses /hoc-lieu/<slug> canonical hubs)
 *  - 5-Stage Reference Learning Path Engine (free access, zero fabricated PDF contents)
 */
(function (global) {
  'use strict';

  const H = global.HDT || (typeof require === 'function' ? require('./hdt-core.js') : null);
  if (!H) return;

  const STORAGE_KEY = 'hdt_smart_v1';
  const SCHEMA_VERSION = 1;
  const MAX_SNAPSHOT_IDS = 6000;
  const MIN_COLLECTION_DOCS = 3;

  // Domain-specific Vietnamese academic synonym groups (normalized, diacritic-free)
  const SYNONYM_GROUPS = [
    ['ham so', 'bbt', 'bang bien thien', 'cuc tri', 'tiem can', 'khao sat ham so'],
    ['tich phan', 'nguyen ham', 'ung dung tich phan'],
    ['oxyz', 'vecto', 'vector', 'hinh hoc khong gian', 'toa do khong gian'],
    ['xac suat', 'thong ke', 'to hop', 'chinh hop'],
    ['dao dong', 'song co', 'dien xoay chieu', 'vat ly hat nhan'],
    ['este', 'lipit', 'huu co', 'vo co', 'hoa huu co', 'hoa vo co'],
    ['doc hieu', 'ngu phap', 'tu vung', 'reading', 'grammar', 'vocabulary'],
    ['nghi luan', 'van hoc', 'tac pham', 'lam van'],
    ['di truyen', 'gen', 'tien hoa', 'sinh thai'],
    ['v act', 'vact', 'dgnl hcm', 'dhqg hcm'],
    ['hsa', 'dgnl hn', 'dhqg hn'],
    ['tsa', 'dgtd', 'tu duy bach khoa']
  ];

  const VI_STOPWORDS = new Set([
    'tai', 'lieu', 'on', 'thi', 'lop', 'mon', 'va', 'cua', 'cho', 'trong', 'cac', 'nhung',
    'tu', 'den', 'voi', 'theo', 'phan', 'chuong', 'bai', 'tap', 'de', 'nam', 'moi', 'pdf',
    'hdt', 'study', 'thpt', 'tong', 'hop', 'kien', 'thuc', 'chuyen', 'co', 'dap', 'an', 'mien', 'phi'
  ]);

  // =========================================================================
  // Safe Storage Adapter (Graceful degradation when blocked / full / corrupt)
  // =========================================================================
  let memState = null;
  let storageAvailable = true;

  function defaultState() {
    return {
      v: SCHEMA_VERSION,
      prefs: {
        enabled: true,
        grade: '',
        subjects: [],
        exam: '',
        type: ''
      },
      whatsNew: {
        initialized: false,
        seenIds: [],
        idTitleMap: {},
        dismissedIds: [],
        lastSyncTs: 0
      }
    };
  }

  function sanitizePrefs(raw) {
    const p = raw && typeof raw === 'object' ? raw : {};
    const validGrades = new Set(['', '10', '11', '12', '6', '7', '8', '9']);
    const grade = validGrades.has(String(p.grade || '')) ? String(p.grade || '') : '';
    const exam = p.exam ? (H.normalizeExamCode(p.exam) || '') : '';
    const type = typeof p.type === 'string' ? p.type.trim().slice(0, 40) : '';
    const subjects = Array.isArray(p.subjects)
      ? [...new Set(p.subjects.map(s => H.normalizeSubject(s)).filter(Boolean))].slice(0, 12)
      : [];
    return {
      enabled: p.enabled !== false,
      grade,
      subjects,
      exam,
      type
    };
  }

  function sanitizeWhatsNew(raw) {
    const w = raw && typeof raw === 'object' ? raw : {};
    const seenIds = Array.isArray(w.seenIds)
      ? [...new Set(w.seenIds.map(x => String(x || '').trim()).filter(Boolean))].slice(0, MAX_SNAPSHOT_IDS)
      : [];
    const dismissedIds = Array.isArray(w.dismissedIds)
      ? [...new Set(w.dismissedIds.map(x => String(x || '').trim()).filter(Boolean))].slice(0, 500)
      : [];
    const idTitleMap = {};
    if (w.idTitleMap && typeof w.idTitleMap === 'object') {
      const keys = Object.keys(w.idTitleMap).slice(0, MAX_SNAPSHOT_IDS);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        if (typeof w.idTitleMap[k] === 'string') idTitleMap[k] = w.idTitleMap[k].slice(0, 120);
      }
    }
    return {
      initialized: Boolean(w.initialized && seenIds.length > 0),
      seenIds,
      idTitleMap,
      dismissedIds,
      lastSyncTs: Number(w.lastSyncTs) || 0
    };
  }

  function readState(storageOverride) {
    const store = storageOverride || (typeof global.localStorage !== 'undefined' ? global.localStorage : null);
    if (!store) {
      storageAvailable = false;
      return memState || defaultState();
    }
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return memState || defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== SCHEMA_VERSION) {
        return defaultState();
      }
      const clean = {
        v: SCHEMA_VERSION,
        prefs: sanitizePrefs(parsed.prefs),
        whatsNew: sanitizeWhatsNew(parsed.whatsNew)
      };
      memState = clean;
      storageAvailable = true;
      return clean;
    } catch {
      storageAvailable = false;
      return defaultState();
    }
  }

  function writeState(nextState, storageOverride) {
    const clean = {
      v: SCHEMA_VERSION,
      prefs: sanitizePrefs(nextState.prefs),
      whatsNew: sanitizeWhatsNew(nextState.whatsNew)
    };
    memState = clean;
    const store = storageOverride || (typeof global.localStorage !== 'undefined' ? global.localStorage : null);
    if (!store) {
      storageAvailable = false;
      return false;
    }
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(clean));
      storageAvailable = true;
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }

  function isStorageAvailable() {
    return storageAvailable;
  }

  // =========================================================================
  // Preferences API
  // =========================================================================
  function getPrefs(storageOverride) {
    return { ...readState(storageOverride).prefs };
  }

  function hasCustomPrefs(prefsObj) {
    const p = prefsObj || getPrefs();
    return Boolean(p.grade || (p.subjects && p.subjects.length) || p.exam || p.type);
  }

  function setPrefs(partial, storageOverride) {
    const st = readState(storageOverride);
    st.prefs = sanitizePrefs({ ...st.prefs, ...(partial || {}) });
    writeState(st, storageOverride);
    return { ...st.prefs };
  }

  function toggleSubject(subjectName, storageOverride) {
    const norm = H.normalizeSubject(subjectName);
    if (!norm) return getPrefs(storageOverride);
    const st = readState(storageOverride);
    const cur = new Set(st.prefs.subjects || []);
    if (cur.has(norm)) cur.delete(norm);
    else cur.add(norm);
    st.prefs.subjects = [...cur];
    writeState(st, storageOverride);
    return { ...st.prefs };
  }

  function clearPrefs(storageOverride) {
    const st = readState(storageOverride);
    st.prefs = { enabled: st.prefs.enabled, grade: '', subjects: [], exam: '', type: '' };
    writeState(st, storageOverride);
    return { ...st.prefs };
  }

  function setEnabled(enabled, storageOverride) {
    const st = readState(storageOverride);
    st.prefs.enabled = Boolean(enabled);
    writeState(st, storageOverride);
    return { ...st.prefs };
  }

  function resetAllPersonalization(storageOverride) {
    const fresh = defaultState();
    fresh.prefs.enabled = true;
    writeState(fresh, storageOverride);
    return fresh;
  }

  // =========================================================================
  // What's New Engine (Stable doc.id baseline, NEVER fabricates dates!)
  // =========================================================================
  function stableIdOf(doc) {
    return String(doc?.id || doc?.driveId || doc?.slug || H.slugifyVi(doc?.title || '')).trim();
  }

  function syncWhatsNew(docs, options) {
    const list = Array.isArray(docs) ? docs : [];
    const storageOverride = options && options.storage;
    const historySlugs = new Set(
      (options && Array.isArray(options.history)
        ? options.history
        : (global.HDTLibrary ? global.HDTLibrary.getHistory() : [])
      ).map(x => String(x.slug || ''))
    );

    const st = readState(storageOverride);
    const wn = st.whatsNew;

    if (!list.length) {
      return {
        isFirstVisit: !wn.initialized,
        newDocs: [],
        renamedDocs: [],
        unviewedDocs: [],
        totalDocs: 0,
        newIdSet: new Set()
      };
    }

    // First visit: silently establish baseline — NEVER mark all 240 docs as "new"!
    if (!wn.initialized) {
      const seenIds = [];
      const idTitleMap = {};
      for (let i = 0; i < list.length && seenIds.length < MAX_SNAPSHOT_IDS; i++) {
        const d = list[i];
        const sid = stableIdOf(d);
        if (!sid) continue;
        seenIds.push(sid);
        idTitleMap[sid] = H.normalizeText(d.title).slice(0, 120);
      }
      st.whatsNew = {
        initialized: true,
        seenIds,
        idTitleMap,
        dismissedIds: [],
        lastSyncTs: Date.now()
      };
      writeState(st, storageOverride);
      const unviewed = list.filter(d => !historySlugs.has(d.slug)).slice(0, 24);
      return {
        isFirstVisit: true,
        newDocs: [],
        renamedDocs: [],
        unviewedDocs: unviewed,
        totalDocs: list.length,
        newIdSet: new Set()
      };
    }

    const seenSet = new Set(wn.seenIds);
    const dismissedSet = new Set(wn.dismissedIds);
    const newDocs = [];
    const renamedDocs = [];
    const unviewedDocs = [];
    const newIdSet = new Set();

    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      const sid = stableIdOf(d);
      if (!sid) continue;
      if (!seenSet.has(sid) && !dismissedSet.has(sid)) {
        newDocs.push(d);
        newIdSet.add(sid);
      } else if (seenSet.has(sid) && !dismissedSet.has(sid)) {
        const prevNorm = wn.idTitleMap[sid];
        const curNorm = H.normalizeText(d.title).slice(0, 120);
        if (prevNorm && curNorm && prevNorm !== curNorm) {
          renamedDocs.push(d);
        }
      }
      if (!historySlugs.has(d.slug)) {
        unviewedDocs.push(d);
      }
    }

    return {
      isFirstVisit: false,
      newDocs,
      renamedDocs,
      unviewedDocs,
      totalDocs: list.length,
      newIdSet
    };
  }

  function markAllWhatsNewSeen(docs, storageOverride) {
    const list = Array.isArray(docs) ? docs : [];
    const st = readState(storageOverride);
    const seenIds = [];
    const idTitleMap = {};
    for (let i = 0; i < list.length && seenIds.length < MAX_SNAPSHOT_IDS; i++) {
      const d = list[i];
      const sid = stableIdOf(d);
      if (!sid) continue;
      seenIds.push(sid);
      idTitleMap[sid] = H.normalizeText(d.title).slice(0, 120);
    }
    st.whatsNew = {
      initialized: true,
      seenIds,
      idTitleMap,
      dismissedIds: [],
      lastSyncTs: Date.now()
    };
    writeState(st, storageOverride);
    return true;
  }

  // =========================================================================
  // Lightweight Token Index (Memoized per doc array reference — fast to 5,000+ docs)
  // =========================================================================
  let cachedDocsRef = null;
  let cachedIndex = null;

  function expandSynonyms(normStr) {
    const extra = [];
    for (let i = 0; i < SYNONYM_GROUPS.length; i++) {
      const grp = SYNONYM_GROUPS[i];
      for (let j = 0; j < grp.length; j++) {
        if (normStr.includes(grp[j])) {
          extra.push(`syn_${i}`);
          break;
        }
      }
    }
    return extra;
  }

  function extractDocTokens(doc) {
    const norm = H.normalizeText(`${doc.title || ''} ${doc.desc || ''} ${doc.tags || ''}`);
    const words = norm.split(' ').filter(w => w.length >= 2 && !VI_STOPWORDS.has(w));
    const syns = expandSynonyms(norm);
    return new Set([...words, ...syns]);
  }

  function getDocIndex(docs) {
    if (cachedDocsRef === docs && cachedIndex) return cachedIndex;
    const map = new Map();
    for (let i = 0; i < docs.length; i++) {
      const d = docs[i];
      const sid = stableIdOf(d);
      map.set(sid, {
        sid,
        slug: d.slug || H.slugifyVi(d.title),
        normSub: H.normalizeText(d.subject),
        normType: H.normalizeText(d.type),
        grade: String(d.grade || ''),
        exams: new Set(d.examCodes || []),
        tokens: extractDocTokens(d)
      });
    }
    cachedDocsRef = docs;
    cachedIndex = map;
    return map;
  }

  // =========================================================================
  // Smart Recommendation Engine (Weighted, Deterministic, Zero AI Claims)
  // =========================================================================
  function recommend(allDocs, options) {
    const docs = Array.isArray(allDocs) ? allDocs : [];
    const opts = options || {};
    const limit = opts.limit || 6;
    const prefs = opts.prefs ? sanitizePrefs(opts.prefs) : getPrefs(opts.storage);
    const enabled = prefs.enabled !== false;
    const excludeSlugs = new Set((opts.excludeSlugs || []).filter(Boolean));
    if (opts.excludeSlug) excludeSlugs.add(opts.excludeSlug);

    const bookmarks = opts.bookmarks || (global.HDTLibrary ? global.HDTLibrary.getBookmarks() : []);
    const history = opts.history || (global.HDTLibrary ? global.HDTLibrary.getHistory() : []);
    const newIdSet = opts.newIdSet instanceof Set ? opts.newIdSet : new Set();

    if (!docs.length) {
      return { items: [], usedFallback: false, personalized: false };
    }

    const idxMap = getDocIndex(docs);
    const hasPrefs = enabled && hasCustomPrefs(prefs);
    const hasBehavior = enabled && (bookmarks.length > 0 || history.length > 0);

    // Build subject/exam/keyword affinity from saved + recent docs
    const savedSubs = new Set(bookmarks.map(b => H.normalizeText(b.subject)).filter(Boolean));
    const recentSubs = new Set(history.slice(0, 8).map(h => H.normalizeText(h.subject)).filter(Boolean));
    const behaviorExams = new Set();
    const behaviorTokens = new Set();
    [...bookmarks.slice(0, 6), ...history.slice(0, 6)].forEach(item => {
      if (item.exam) {
        const ec = H.normalizeExamCode(item.exam);
        if (ec) behaviorExams.add(ec);
      }
      H.normalizeText(item.title || '').split(' ').forEach(w => {
        if (w.length >= 3 && !VI_STOPWORDS.has(w)) behaviorTokens.add(w);
      });
    });

    const prefSubSet = new Set((prefs.subjects || []).map(s => H.normalizeText(s)));
    const prefTypeNorm = prefs.type ? H.normalizeText(prefs.type) : '';
    const prefExam = prefs.exam || '';
    const prefGrade = prefs.grade || '';

    // Check if there are enough exact-exam matches to enforce exam fidelity
    const examMatchCount = prefExam
      ? docs.filter(d => !excludeSlugs.has(d.slug) && Array.isArray(d.examCodes) && d.examCodes.includes(prefExam)).length
      : 0;

    const scored = [];
    const seenSlugs = new Set(excludeSlugs);

    for (let i = 0; i < docs.length; i++) {
      const d = docs[i];
      const slug = d.slug || H.slugifyVi(d.title);
      if (!slug || seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);

      const meta = idxMap.get(stableIdOf(d));
      let score = 0;
      const reasons = [];

      if (enabled) {
        // Explicit preferences
        if (prefSubSet.size && prefSubSet.has(meta.normSub)) {
          score += 36;
          reasons.push({ w: 36, label: 'Theo môn bạn quan tâm' });
        }
        if (prefExam) {
          if (meta.exams.has(prefExam)) {
            score += 32;
            const exLabel = H.EXAM_MAP[prefExam] ? H.EXAM_MAP[prefExam].short : prefExam.toUpperCase();
            reasons.push({ w: 32, label: `Cùng kỳ thi ${exLabel}` });
          } else if (examMatchCount >= limit) {
            // Prevent polluting specific exam learners (e.g. V-ACT/HSA) when real matches exist
            score -= 22;
          }
        }
        if (prefGrade && meta.grade === prefGrade) {
          score += 24;
          reasons.push({ w: 24, label: `Phù hợp lớp ${prefGrade}` });
        }
        if (prefTypeNorm && meta.normType === prefTypeNorm) {
          score += 14;
          reasons.push({ w: 14, label: `Dạng ${d.type}` });
        }

        // Implicit saved/viewed affinity
        if (savedSubs.has(meta.normSub) && !prefSubSet.has(meta.normSub)) {
          score += 18;
          reasons.push({ w: 18, label: 'Liên quan tài liệu đã lưu' });
        } else if (recentSubs.has(meta.normSub) && !prefSubSet.has(meta.normSub)) {
          score += 14;
          reasons.push({ w: 14, label: 'Liên quan tài liệu đã xem' });
        }

        if (!prefExam && behaviorExams.size) {
          for (const ec of behaviorExams) {
            if (meta.exams.has(ec)) {
              score += 12;
              const exLabel = H.EXAM_MAP[ec] ? H.EXAM_MAP[ec].short : ec.toUpperCase();
              reasons.push({ w: 12, label: `Cùng kỳ thi ${exLabel}` });
              break;
            }
          }
        }

        if (behaviorTokens.size) {
          let kwHits = 0;
          for (const tk of meta.tokens) {
            if (behaviorTokens.has(tk)) {
              kwHits++;
              if (kwHits >= 4) break;
            }
          }
          if (kwHits > 0) {
            const kwPts = kwHits * 4;
            score += kwPts;
            reasons.push({ w: kwPts, label: 'Chủ đề liên quan' });
          }
        }
      }

      // Freshness & honest real metadata tie-breakers (kept modest so HOT never overrides relevance)
      if (newIdSet.has(meta.sid)) {
        score += 7;
        reasons.push({ w: 7, label: 'Mới phát hiện' });
      }
      if (d.featured) {
        score += 4;
        reasons.push({ w: 4, label: 'Học liệu nổi bật' });
      }
      if (d.hot) {
        score += 3;
        if (!d.featured) reasons.push({ w: 3, label: 'Được quan tâm' });
      }
      if (d.publishedTs) {
        score += 1;
      }

      reasons.sort((a, b) => b.w - a.w);
      const topReason = reasons.length ? reasons[0].label : `Môn ${d.subject}`;

      scored.push({
        doc: d,
        score,
        matchedSignals: reasons.filter(r => r.w >= 12).length,
        reason: topReason,
        normSub: meta.normSub
      });
    }

    scored.sort((a, b) =>
      b.score - a.score ||
      Number(b.doc.featured) - Number(a.doc.featured) ||
      String(a.doc.title).localeCompare(String(b.doc.title), 'vi')
    );

    // Diversity selection: prevent monoculture when user selected multiple subjects or no subject
    const allowSubjectCap = prefSubSet.size !== 1;
    const maxPerSubject = allowSubjectCap ? Math.max(2, Math.ceil(limit / 2)) : limit;
    const picked = [];
    const subCounter = {};
    const overflow = [];
    const noSignalMatches = hasPrefs && scored.length > 0 && scored[0].matchedSignals === 0;

    for (let i = 0; i < scored.length && picked.length < limit; i++) {
      const item = scored[i];
      if (hasPrefs && item.matchedSignals === 0 && !noSignalMatches) {
        overflow.push(item);
        continue;
      }
      const c = subCounter[item.normSub] || 0;
      if (c < maxPerSubject) {
        subCounter[item.normSub] = c + 1;
        picked.push(noSignalMatches ? { ...item, reason: 'Học liệu tham khảo' } : item);
      } else {
        overflow.push(item);
      }
    }

    // Fill remainder cleanly if strict diversity or strict signals returned fewer than limit
    const usedFallback = noSignalMatches || (hasPrefs && picked.length === 0);
    for (let i = 0; i < overflow.length && picked.length < limit; i++) {
      const item = overflow[i];
      picked.push(usedFallback ? { ...item, reason: 'Học liệu tham khảo' } : item);
    }

    return {
      items: picked.map(x => ({ doc: x.doc, reason: x.reason, score: x.score })),
      usedFallback,
      personalized: hasPrefs || hasBehavior
    };
  }

  // Document-to-Document Related Recommendation (upgrades detail page with honest reasons)
  function getRelatedForDoc(allDocs, currentDoc, limit) {
    const max = limit || 6;
    if (!Array.isArray(allDocs) || !currentDoc) return [];

    const idxMap = getDocIndex(allDocs);
    const curSid = stableIdOf(currentDoc);
    const curSlug = currentDoc.slug || H.slugifyVi(currentDoc.title);
    const curMeta = idxMap.get(curSid) || {
      normSub: H.normalizeText(currentDoc.subject),
      normType: H.normalizeText(currentDoc.type),
      grade: String(currentDoc.grade || ''),
      exams: new Set(currentDoc.examCodes || []),
      tokens: extractDocTokens(currentDoc)
    };

    const seen = new Set([curSlug]);
    const candidates = [];

    for (let i = 0; i < allDocs.length; i++) {
      const d = allDocs[i];
      if (!d || !d.title) continue;
      const slug = d.slug || H.slugifyVi(d.title);
      if (!slug || seen.has(slug) || String(d.id) === String(currentDoc.id)) continue;
      seen.add(slug);

      const m = idxMap.get(stableIdOf(d));
      let score = 0;
      const reasons = [];

      if (curMeta.normSub && m.normSub === curMeta.normSub) {
        score += 40;
        reasons.push({ w: 40, label: 'Cùng môn học' });
      }
      if (curMeta.exams.size) {
        for (const ec of m.exams) {
          if (curMeta.exams.has(ec)) {
            score += 24;
            const exLabel = H.EXAM_MAP[ec] ? H.EXAM_MAP[ec].short : ec.toUpperCase();
            reasons.push({ w: 24, label: `Cùng kỳ thi ${exLabel}` });
            break;
          }
        }
      }
      if (curMeta.grade && m.grade === curMeta.grade) {
        score += 16;
        reasons.push({ w: 16, label: `Phù hợp lớp ${curMeta.grade}` });
      }
      if (curMeta.normType && m.normType === curMeta.normType) {
        score += 10;
        reasons.push({ w: 10, label: `Cùng dạng ${d.type}` });
      }

      let shared = 0;
      for (const tk of m.tokens) {
        if (curMeta.tokens.has(tk)) {
          shared++;
          if (shared >= 5) break;
        }
      }
      if (shared > 0) {
        const kwPts = shared * 5;
        score += kwPts;
        reasons.push({ w: kwPts, label: 'Chủ đề tương đồng' });
      }

      if (d.featured) score += 2;
      if (d.hot) score += 2;

      reasons.sort((a, b) => b.w - a.w);
      candidates.push({
        doc: d,
        score,
        reason: reasons.length ? reasons[0].label : 'Học liệu liên quan'
      });
    }

    candidates.sort((a, b) =>
      b.score - a.score ||
      String(a.doc.title).localeCompare(String(b.doc.title), 'vi')
    );

    return candidates.slice(0, max);
  }

  // =========================================================================
  // Smart Collections Builder (Real Metadata Only, Reuses /hoc-lieu/<slug>)
  // =========================================================================
  function buildSmartCollections(docs) {
    const list = Array.isArray(docs) ? docs : [];
    if (!list.length) return [];

    const defs = [
      {
        id: 'tong-on-toan-12',
        title: 'Tổng ôn Toán 12',
        desc: 'Chuyên đề, bài tập và đề luyện môn Toán lớp 12 bám sát chương trình thi.',
        href: '/hoc-lieu/toan-12',
        tone: 'blue',
        match: d => H.normalizeText(d.subject) === 'toan' && String(d.grade) === '12'
      },
      {
        id: 'chuyen-de-vat-ly',
        title: 'Học liệu Vật Lý THPT',
        desc: 'Tổng hợp chuyên đề, công thức và đề luyện Vật Lý lớp 10–12.',
        href: '/hoc-lieu/vat-ly',
        tone: 'cyan',
        match: d => H.normalizeText(d.subject) === 'vat ly'
      },
      {
        id: 'de-thi-thu-thpt',
        title: 'Đề thi thử THPT',
        desc: 'Bộ đề thi thử và đề luyện tập chuẩn cấu trúc để rèn tốc độ làm bài.',
        href: '/hoc-lieu/de-thi-thu',
        tone: 'indigo',
        match: d => ['de thi', 'luyen de'].includes(H.normalizeText(d.type))
      },
      {
        id: 'hoc-lieu-v-act',
        title: 'Học liệu ĐGNL V-ACT',
        desc: 'Tài liệu và đề ôn thi Đánh giá năng lực ĐHQG TP.HCM (V-ACT).',
        href: '/hoc-lieu/v-act',
        tone: 'violet',
        match: d => Array.isArray(d.examCodes) && d.examCodes.includes('v-act')
      },
      {
        id: 'tai-lieu-hsa',
        title: 'Tài liệu ĐGNL HSA',
        desc: 'Bộ tài liệu ôn tập Đánh giá năng lực ĐHQG Hà Nội (HSA).',
        href: '/hoc-lieu/hsa',
        tone: 'green',
        match: d => Array.isArray(d.examCodes) && d.examCodes.includes('hsa')
      },
      {
        id: 'tai-lieu-tsa',
        title: 'Tài liệu ĐGTD TSA',
        desc: 'Tuyển tập câu hỏi và đề luyện Đánh giá tư duy ĐH Bách Khoa Hà Nội.',
        href: '/hoc-lieu/tsa',
        tone: 'orange',
        match: d => Array.isArray(d.examCodes) && d.examCodes.includes('tsa')
      },
      {
        id: 'ngu-van-thpt',
        title: 'Ôn tập Ngữ Văn THPT',
        desc: 'Tài liệu đọc hiểu, nghị luận và tổng ôn Ngữ Văn lớp 10–12.',
        href: '/hoc-lieu/ngu-van',
        tone: 'rose',
        match: d => H.normalizeText(d.subject) === 'ngu van'
      },
      {
        id: 'tong-on-cong-thuc',
        title: 'Tổng ôn & Công thức',
        desc: 'Sổ tay công thức, tóm tắt lý thuyết và tài liệu tổng ôn nhanh trước kỳ thi.',
        href: '/hoc-lieu/tong-on',
        tone: 'amber',
        match: d => ['tong on', 'on tap', 'cong thuc'].includes(H.normalizeText(d.type))
      },
      {
        id: 'hoc-lieu-noi-bat',
        title: 'Học liệu nổi bật',
        desc: 'Các bộ tài liệu được đánh dấu nổi bật và quan tâm nhiều trong kho HDT Study.',
        href: 'danh-muc.html?bucket=featured',
        tone: 'teal',
        match: d => Boolean(d.featured || d.hot)
      }
    ];

    return defs
      .map(def => {
        const matched = list.filter(def.match);
        return {
          id: def.id,
          title: def.title,
          desc: def.desc,
          href: def.href,
          tone: def.tone,
          count: matched.length,
          previewDocs: matched.slice(0, 3)
        };
      })
      .filter(c => c.count >= MIN_COLLECTION_DOCS);
  }

  // =========================================================================
  // Learning Path Engine (5-Stage Reference Sequence — Free & Transparent)
  // =========================================================================
  const LEARNING_STAGES = Object.freeze([
    {
      id: 'theory',
      step: 1,
      title: 'Ôn lý thuyết & công thức',
      desc: 'Nắm chắc kiến thức nền, định nghĩa và bảng công thức cốt lõi.',
      filterType: 'Công thức'
    },
    {
      id: 'topic',
      step: 2,
      title: 'Học chuyên đề',
      desc: 'Đi sâu từng chuyên đề trọng tâm theo chương và dạng bài.',
      filterType: 'Chuyên đề'
    },
    {
      id: 'practice',
      step: 3,
      title: 'Luyện bài tập',
      desc: 'Thực hành bài tập vận dụng để củng cố kỹ năng giải nhanh.',
      filterType: 'Bài tập'
    },
    {
      id: 'review',
      step: 4,
      title: 'Tổng ôn',
      desc: 'Hệ thống hóa toàn bộ kiến thức trước giai đoạn tăng tốc.',
      filterType: 'Tổng ôn'
    },
    {
      id: 'exam',
      step: 5,
      title: 'Luyện đề',
      desc: 'Làm đề thi thử bấm giờ để kiểm tra năng lực thực tế.',
      filterType: 'Đề thi'
    }
  ]);

  function classifyLearningStage(doc) {
    const nt = H.normalizeText(doc.type || '');
    const titleDesc = H.normalizeText(`${doc.title || ''} ${doc.desc || ''}`);

    if (nt === 'de thi' || nt === 'luyen de' || /\b(de thi|de khao sat|de kscl|de minh hoa|de tham khao|bo de)\b/.test(titleDesc)) {
      return 'exam';
    }
    if (nt === 'tong on' || /\b(tong on|he thong hoa)\b/.test(titleDesc)) {
      return 'review';
    }
    if (nt === 'bai tap' || /\b(bai tap|trac nghiem|cau hoi)\b/.test(titleDesc)) {
      return 'practice';
    }
    if (nt === 'chuyen de' || /\b(chuyen de)\b/.test(titleDesc)) {
      return 'topic';
    }
    if (nt === 'cong thuc' || nt === 'on tap' || /\b(cong thuc|so tay|ly thuyet|tom tat)\b/.test(titleDesc)) {
      return 'theory';
    }
    return 'topic';
  }

  function buildLearningPath(docs, scope) {
    const list = Array.isArray(docs) ? docs : [];
    const sc = scope || {};
    const normSub = sc.subject ? H.normalizeText(H.normalizeSubject(sc.subject)) : '';
    const examCode = sc.exam ? H.normalizeExamCode(sc.exam) : '';
    const grade = sc.grade && sc.grade !== 'all' ? String(sc.grade) : '';

    const scopedDocs = list.filter(d => {
      if (normSub && H.normalizeText(d.subject) !== normSub) return false;
      if (examCode && !(Array.isArray(d.examCodes) && d.examCodes.includes(examCode))) return false;
      if (grade && String(d.grade) !== grade) return false;
      return true;
    });

    const buckets = Object.fromEntries(LEARNING_STAGES.map(s => [s.id, []]));
    for (let i = 0; i < scopedDocs.length; i++) {
      const d = scopedDocs[i];
      const stageId = classifyLearningStage(d);
      buckets[stageId].push(d);
    }

    const stages = LEARNING_STAGES.map(st => ({
      ...st,
      count: buckets[st.id].length,
      docs: buckets[st.id].slice(0, 6)
    }));

    const coveredStages = stages.filter(s => s.count > 0).length;

    return {
      scope: { subject: sc.subject || '', exam: examCode, grade },
      totalDocs: scopedDocs.length,
      coveredStages,
      isReference: true,
      note: coveredStages < 3
        ? 'Kho hiện có một số nhóm tài liệu cho phạm vi này. Đây là lộ trình tham khảo giúp bạn bắt đầu nhanh, không khóa bước học.'
        : 'Lộ trình tham khảo sắp xếp theo trình tự ôn tập tự nhiên — bạn có thể chọn học bất kỳ bước nào hoàn toàn miễn phí.',
      stages
    };
  }

  // =========================================================================
  // Export Public API
  // =========================================================================
  const HDTSmart = {
    SCHEMA_VERSION,
    STORAGE_KEY,
    LEARNING_STAGES,
    isStorageAvailable,
    getPrefs,
    hasCustomPrefs,
    setPrefs,
    toggleSubject,
    clearPrefs,
    setEnabled,
    resetAllPersonalization,
    syncWhatsNew,
    markAllWhatsNewSeen,
    recommend,
    getRelatedForDoc,
    buildSmartCollections,
    classifyLearningStage,
    buildLearningPath
  };

  global.HDTSmart = HDTSmart;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HDTSmart;
  }
})(typeof window !== 'undefined' ? window : globalThis);
