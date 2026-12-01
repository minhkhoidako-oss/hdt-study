/* ==========================================================================
   HDT Study V2.0 — HDT Focus (Pomodoro & Distraction-Free Focus Mode)
   - Versioned localStorage schema ('hdt_focus_v1'), max 300 sessions.
   - Real timestamp countdown (endAt - nowMs, startedAt) accurate across tab
     backgrounding, throttling, page reload, and sleep/resume.
   - Anti-corruption: sleep past endAt caps logged time strictly at plannedSec;
     reset/abandon NEVER logs false time; Finish Early logs ONLY if >= 60s
     and capped at plannedSec.
   - NEVER requests Notification permission automatically.
   - Isomorphic: exports window.HDTFocus AND module.exports for Node tests.
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'hdt_focus_v1';
  const SCHEMA_VERSION = 1;
  const MAX_SESSIONS = 300;
  const MIN_LOGGABLE_SEC = 60;
  const SLEEP_GRACE_MS = 15 * 60 * 1000;
  const MIN_CUSTOM_MIN = 5;
  const MAX_CUSTOM_MIN = 90;

  const MODES = {
    focus: { id: 'focus', label: 'Tập trung', shortLabel: 'Tập trung (25p)', defaultMinutes: 25, isStudy: true },
    short: { id: 'short', label: 'Nghỉ ngắn', shortLabel: 'Nghỉ ngắn (5p)', defaultMinutes: 5, isStudy: false },
    long: { id: 'long', label: 'Nghỉ dài', shortLabel: 'Nghỉ dài (15p)', defaultMinutes: 15, isStudy: false },
    custom: { id: 'custom', label: 'Tùy chỉnh', shortLabel: 'Tùy chỉnh', defaultMinutes: 45, isStudy: true }
  };

  const DEFAULT_SUBJECTS = [
    'Toán',
    'Ngữ Văn',
    'Tiếng Anh',
    'Vật Lý',
    'Hóa Học',
    'Sinh Học',
    'Địa Lý',
    'Lịch Sử',
    'GDKT&PL',
    'Tin Học',
    'Công Nghệ'
  ];

  const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const VALID_MODE_IDS = new Set(['focus', 'short', 'long', 'custom']);

  function cleanStr(val, maxLen) {
    return String(val ?? '')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim()
      .slice(0, maxLen || 120);
  }

  function escapeHtml(val) {
    return String(val ?? '').replace(/[&<>"']/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m] || m;
    });
  }

  function clampCustomMinutes(val) {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n)) return MODES.custom.defaultMinutes;
    return Math.max(MIN_CUSTOM_MIN, Math.min(MAX_CUSTOM_MIN, n));
  }

  function getModePlannedSec(mode, customMinutes) {
    const m = VALID_MODE_IDS.has(mode) ? mode : 'focus';
    if (m === 'custom') return clampCustomMinutes(customMinutes) * 60;
    return MODES[m].defaultMinutes * 60;
  }

  function isStudyMode(mode) {
    return mode === 'focus' || mode === 'custom';
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatClock(totalSec) {
    const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return pad2(mins) + ':' + pad2(rem);
  }

  function toLocalDateKey(ms) {
    const d = new Date(Number.isFinite(ms) ? ms : Date.now());
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function formatTimeShort(ms) {
    const d = new Date(Number.isFinite(ms) ? ms : Date.now());
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' · ' + pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1);
  }

  function emptyStore() {
    return {
      version: SCHEMA_VERSION,
      settings: {
        mode: 'focus',
        customMinutes: MODES.custom.defaultMinutes,
        subject: DEFAULT_SUBJECTS[0],
        taskId: '',
        taskTitle: '',
        soundEnabled: false
      },
      active: null,
      sessions: []
    };
  }

  function sanitizeActive(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const status = raw.status === 'running' || raw.status === 'paused' ? raw.status : null;
    if (!status) return null;

    const mode = VALID_MODE_IDS.has(raw.mode) ? raw.mode : 'focus';
    const plannedSecRaw = Math.floor(Number(raw.plannedSec));
    const plannedSec = Number.isFinite(plannedSecRaw) && plannedSecRaw >= 60 && plannedSecRaw <= MAX_CUSTOM_MIN * 60
      ? plannedSecRaw
      : getModePlannedSec(mode, MODES.custom.defaultMinutes);

    const startedAt = Number(raw.startedAt);
    if (!Number.isFinite(startedAt) || startedAt <= 0) return null;

    const endAt = status === 'running' ? Number(raw.endAt) : null;
    if (status === 'running' && (!Number.isFinite(endAt) || endAt <= 0)) return null;

    const remRaw = Math.floor(Number(raw.remainingSec));
    const remainingSec = Number.isFinite(remRaw)
      ? Math.max(0, Math.min(plannedSec, remRaw))
      : plannedSec;

    const accRaw = Math.floor(Number(raw.accumulatedSec));
    const accumulatedSec = Number.isFinite(accRaw)
      ? Math.max(0, Math.min(plannedSec, accRaw))
      : Math.max(0, plannedSec - remainingSec);

    return {
      status: status,
      mode: mode,
      plannedSec: plannedSec,
      startedAt: startedAt,
      endAt: status === 'running' ? endAt : null,
      remainingSec: remainingSec,
      accumulatedSec: accumulatedSec,
      pausedAt: status === 'paused' && Number.isFinite(Number(raw.pausedAt)) ? Number(raw.pausedAt) : null,
      subject: cleanStr(raw.subject || DEFAULT_SUBJECTS[0], 60) || DEFAULT_SUBJECTS[0],
      taskId: cleanStr(raw.taskId || '', 80),
      taskTitle: cleanStr(raw.taskTitle || '', 140)
    };
  }

  function sanitizeSession(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const mode = VALID_MODE_IDS.has(raw.mode) ? raw.mode : 'focus';
    const plannedSecRaw = Math.floor(Number(raw.plannedSec));
    const plannedSec = Number.isFinite(plannedSecRaw) && plannedSecRaw >= 60 && plannedSecRaw <= MAX_CUSTOM_MIN * 60
      ? plannedSecRaw
      : getModePlannedSec(mode, MODES.custom.defaultMinutes);

    const durSecRaw = Math.floor(Number(raw.durationSec));
    if (!Number.isFinite(durSecRaw) || durSecRaw < MIN_LOGGABLE_SEC) return null;

    // Anti-corruption: logged duration is ALWAYS capped at plannedSec
    const durationSec = Math.min(plannedSec, durSecRaw);
    const maxMin = Math.max(1, Math.floor(plannedSec / 60));
    const durationMinutes = Math.max(1, Math.min(maxMin, Math.floor(durationSec / 60)));

    const endedAt = Number(raw.endedAt);
    const startedAt = Number(raw.startedAt);
    const safeEndedAt = Number.isFinite(endedAt) && endedAt > 0 ? endedAt : Date.now();
    const safeStartedAt = Number.isFinite(startedAt) && startedAt > 0 ? startedAt : Math.max(1, safeEndedAt - durationSec * 1000);

    return {
      id: cleanStr(raw.id || ('f_' + safeEndedAt.toString(36) + '_' + Math.random().toString(36).slice(2, 6)), 64),
      mode: mode,
      subject: cleanStr(raw.subject || DEFAULT_SUBJECTS[0], 60) || DEFAULT_SUBJECTS[0],
      taskId: cleanStr(raw.taskId || '', 80),
      taskTitle: cleanStr(raw.taskTitle || '', 140),
      plannedSec: plannedSec,
      durationSec: durationSec,
      durationMinutes: durationMinutes,
      startedAt: safeStartedAt,
      endedAt: safeEndedAt,
      completed: Boolean(raw.completed),
      dateKey: /^\d{4}-\d{2}-\d{2}$/.test(String(raw.dateKey || '')) ? String(raw.dateKey) : toLocalDateKey(safeEndedAt)
    };
  }

  function sanitizeStore(parsed) {
    const out = emptyStore();
    if (!parsed || typeof parsed !== 'object') return out;

    if (parsed.settings && typeof parsed.settings === 'object') {
      const s = parsed.settings;
      out.settings.mode = VALID_MODE_IDS.has(s.mode) ? s.mode : 'focus';
      out.settings.customMinutes = clampCustomMinutes(s.customMinutes);
      out.settings.subject = cleanStr(s.subject || DEFAULT_SUBJECTS[0], 60) || DEFAULT_SUBJECTS[0];
      out.settings.taskId = cleanStr(s.taskId || '', 80);
      out.settings.taskTitle = cleanStr(s.taskTitle || '', 140);
      out.settings.soundEnabled = Boolean(s.soundEnabled);
    }

    out.active = sanitizeActive(parsed.active);

    if (Array.isArray(parsed.sessions)) {
      const seen = new Set();
      const cleaned = [];
      for (let i = 0; i < parsed.sessions.length; i++) {
        const item = sanitizeSession(parsed.sessions[i]);
        if (item && !seen.has(item.id)) {
          seen.add(item.id);
          cleaned.push(item);
        }
      }
      cleaned.sort(function (a, b) { return b.endedAt - a.endedAt; });
      out.sessions = cleaned.slice(0, MAX_SESSIONS);
    }

    return out;
  }

  function resolveDefaultStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch (e) {}
    return null;
  }

  function playGentleChime() {
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const notes = [523.25, 659.25]; // C5 -> E5 gentle chime
      notes.forEach(function (freq, idx) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.18);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.18 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.18 + 0.48);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.18);
        osc.stop(now + idx * 0.18 + 0.52);
      });

      setTimeout(function () {
        try { ctx.close(); } catch (e) {}
      }, 1200);
      return true;
    } catch (e) {
      return false;
    }
  }

  function createEngine(options) {
    const opts = options || {};
    let storageRef = 'storage' in opts ? opts.storage : resolveDefaultStorage();
    let nowFn = typeof opts.now === 'function' ? opts.now : function () { return Date.now(); };
    let storageAvailable = true;
    let memoryStore = emptyStore();
    const listeners = new Set();

    if (typeof opts.onChange === 'function') listeners.add(opts.onChange);

    function currentNow(explicitNow) {
      return Number.isFinite(explicitNow) ? explicitNow : nowFn();
    }

    function readStore() {
      if (!storageRef) {
        storageAvailable = false;
        return memoryStore;
      }
      try {
        const raw = storageRef.getItem(STORAGE_KEY);
        storageAvailable = true;
        if (!raw) return memoryStore;
        const parsed = JSON.parse(raw);
        memoryStore = sanitizeStore(parsed);
        return memoryStore;
      } catch (err) {
        // Distinguish corrupt JSON vs blocked storage
        try {
          const probe = '__hdt_focus_probe__';
          storageRef.setItem(probe, '1');
          storageRef.removeItem(probe);
          storageAvailable = true;
          memoryStore = emptyStore();
          storageRef.setItem(STORAGE_KEY, JSON.stringify(memoryStore));
        } catch (e) {
          storageAvailable = false;
        }
        return memoryStore;
      }
    }

    function writeStore(nextStore) {
      memoryStore = sanitizeStore(nextStore);
      if (storageRef) {
        try {
          storageRef.setItem(STORAGE_KEY, JSON.stringify(memoryStore));
          storageAvailable = true;
        } catch (e) {
          storageAvailable = false;
        }
      } else {
        storageAvailable = false;
      }
      emit();
      return memoryStore;
    }

    function emit() {
      const snap = getState();
      listeners.forEach(function (fn) {
        try { fn(snap); } catch (e) {}
      });
    }

    function recordSession(store, active, durationSec, endedAt, completed) {
      if (!isStudyMode(active.mode)) return null;
      const cappedSec = Math.min(active.plannedSec, Math.floor(Number(durationSec) || 0));
      if (cappedSec < MIN_LOGGABLE_SEC) return null;

      const maxMin = Math.max(1, Math.floor(active.plannedSec / 60));
      const durationMinutes = Math.max(1, Math.min(maxMin, Math.floor(cappedSec / 60)));

      const session = {
        id: 'f_' + endedAt.toString(36) + '_' + Math.random().toString(36).slice(2, 7),
        mode: active.mode,
        subject: active.subject,
        taskId: active.taskId || '',
        taskTitle: active.taskTitle || '',
        plannedSec: active.plannedSec,
        durationSec: cappedSec,
        durationMinutes: durationMinutes,
        startedAt: active.startedAt,
        endedAt: endedAt,
        completed: Boolean(completed),
        dateKey: toLocalDateKey(endedAt)
      };

      store.sessions.unshift(session);
      if (store.sessions.length > MAX_SESSIONS) {
        store.sessions = store.sessions.slice(0, MAX_SESSIONS);
      }

      if (typeof opts.onSessionLogged === 'function') {
        try { opts.onSessionLogged(session); } catch (e) {}
      }
      return session;
    }

    function computeRemaining(active, nowMs) {
      if (!active) return 0;
      if (active.status === 'paused') {
        return Math.max(0, Math.min(active.plannedSec, active.remainingSec));
      }
      const rawRem = Math.ceil((active.endAt - nowMs) / 1000);
      return Math.max(0, Math.min(active.plannedSec, rawRem));
    }

    function getState(nowMs) {
      const ts = currentNow(nowMs);
      const store = readStore();
      const plannedSec = store.active
        ? store.active.plannedSec
        : getModePlannedSec(store.settings.mode, store.settings.customMinutes);
      const remainingSec = store.active ? computeRemaining(store.active, ts) : plannedSec;
      const elapsedSec = store.active ? Math.max(0, Math.min(plannedSec, plannedSec - remainingSec)) : 0;

      return {
        version: SCHEMA_VERSION,
        status: store.active ? store.active.status : 'idle',
        mode: store.active ? store.active.mode : store.settings.mode,
        customMinutes: store.settings.customMinutes,
        subject: store.active ? store.active.subject : store.settings.subject,
        taskId: store.active ? store.active.taskId : store.settings.taskId,
        taskTitle: store.active ? store.active.taskTitle : store.settings.taskTitle,
        soundEnabled: store.settings.soundEnabled,
        plannedSec: plannedSec,
        remainingSec: remainingSec,
        elapsedSec: elapsedSec,
        active: store.active ? Object.assign({}, store.active) : null,
        sessionCount: store.sessions.length,
        storageAvailable: storageAvailable
      };
    }

    function setMode(mode, customMinutes) {
      const store = readStore();
      const validMode = VALID_MODE_IDS.has(mode) ? mode : 'focus';
      store.settings.mode = validMode;
      if (customMinutes !== undefined && customMinutes !== null) {
        store.settings.customMinutes = clampCustomMinutes(customMinutes);
      }
      // Switching mode resets any active timer WITHOUT logging false time
      store.active = null;
      writeStore(store);
      return getState();
    }

    function setSubject(subject) {
      const store = readStore();
      const clean = cleanStr(subject, 60);
      if (!clean) return getState();
      store.settings.subject = clean;
      if (store.active) {
        store.active.subject = clean;
      }
      writeStore(store);
      return getState();
    }

    function setTask(taskId, taskTitle) {
      const store = readStore();
      const cleanId = cleanStr(taskId || '', 80);
      const cleanTitle = cleanStr(taskTitle || '', 140);
      store.settings.taskId = cleanId;
      store.settings.taskTitle = cleanId ? cleanTitle : '';
      if (store.active) {
        store.active.taskId = cleanId;
        store.active.taskTitle = cleanId ? cleanTitle : '';
      }
      writeStore(store);
      return getState();
    }

    function setSoundEnabled(enabled) {
      const store = readStore();
      store.settings.soundEnabled = Boolean(enabled);
      writeStore(store);
      return getState();
    }

    function start(startOpts, nowMs) {
      const ts = currentNow(nowMs);
      const store = readStore();
      const cfg = startOpts || {};

      if (cfg.mode && VALID_MODE_IDS.has(cfg.mode)) {
        store.settings.mode = cfg.mode;
      }
      if (cfg.customMinutes !== undefined && cfg.customMinutes !== null) {
        store.settings.customMinutes = clampCustomMinutes(cfg.customMinutes);
      }
      if (cfg.subject) {
        store.settings.subject = cleanStr(cfg.subject, 60) || store.settings.subject;
      }
      if ('taskId' in cfg) {
        store.settings.taskId = cleanStr(cfg.taskId || '', 80);
        store.settings.taskTitle = store.settings.taskId ? cleanStr(cfg.taskTitle || '', 140) : '';
      }

      const mode = store.settings.mode;
      const plannedSec = getModePlannedSec(mode, store.settings.customMinutes);

      store.active = {
        status: 'running',
        mode: mode,
        plannedSec: plannedSec,
        startedAt: ts,
        endAt: ts + plannedSec * 1000,
        remainingSec: plannedSec,
        accumulatedSec: 0,
        pausedAt: null,
        subject: store.settings.subject,
        taskId: store.settings.taskId,
        taskTitle: store.settings.taskTitle
      };

      writeStore(store);
      return getState(ts);
    }

    function tick(nowMs) {
      const ts = currentNow(nowMs);
      const store = readStore();
      const active = store.active;

      if (!active || active.status !== 'running') {
        const snap = getState(ts);
        return {
          status: snap.status,
          remainingSec: snap.remainingSec,
          plannedSec: snap.plannedSec,
          elapsedSec: snap.elapsedSec,
          completed: false,
          isBreak: !isStudyMode(snap.mode),
          wasSleepCapped: false,
          loggedSession: null
        };
      }

      const remainingSec = computeRemaining(active, ts);

      if (remainingSec > 0) {
        active.remainingSec = remainingSec;
        return {
          status: 'running',
          remainingSec: remainingSec,
          plannedSec: active.plannedSec,
          elapsedSec: Math.max(0, Math.min(active.plannedSec, active.plannedSec - remainingSec)),
          completed: false,
          isBreak: !isStudyMode(active.mode),
          wasSleepCapped: false,
          loggedSession: null
        };
      }

      // Timer reached 0: complete session cleanly
      // ANTI-CORRUPTION: Even if computer slept way past endAt (e.g. +8 hours),
      // strictly cap logged duration to active.plannedSec and attribute completion to active.endAt!
      const wasSleepCapped = ts > active.endAt + SLEEP_GRACE_MS;
      const completionTs = active.endAt;
      const isBreak = !isStudyMode(active.mode);
      const loggedSession = recordSession(store, active, active.plannedSec, completionTs, true);

      store.active = null;
      writeStore(store);

      if (store.settings.soundEnabled && !wasSleepCapped) {
        playGentleChime();
      }

      return {
        status: 'completed',
        remainingSec: 0,
        plannedSec: active.plannedSec,
        elapsedSec: active.plannedSec,
        completed: true,
        isBreak: isBreak,
        wasSleepCapped: wasSleepCapped,
        loggedSession: loggedSession
      };
    }

    function pause(nowMs) {
      const ts = currentNow(nowMs);
      const store = readStore();
      const active = store.active;
      if (!active || active.status !== 'running') return getState(ts);

      const remainingSec = computeRemaining(active, ts);
      if (remainingSec <= 0) {
        tick(ts);
        return getState(ts);
      }

      active.status = 'paused';
      active.remainingSec = remainingSec;
      active.accumulatedSec = Math.max(0, Math.min(active.plannedSec, active.plannedSec - remainingSec));
      active.pausedAt = ts;
      active.endAt = null;

      writeStore(store);
      return getState(ts);
    }

    function resume(nowMs) {
      const ts = currentNow(nowMs);
      const store = readStore();
      const active = store.active;
      if (!active || active.status !== 'paused') return getState(ts);

      const rem = Math.max(1, Math.min(active.plannedSec, active.remainingSec));
      active.status = 'running';
      active.remainingSec = rem;
      active.pausedAt = null;
      active.endAt = ts + rem * 1000;

      writeStore(store);
      return getState(ts);
    }

    function reset() {
      const store = readStore();
      // Abandon/reset NEVER logs false time
      store.active = null;
      writeStore(store);
      return getState();
    }

    function finishEarly(nowMs) {
      const ts = currentNow(nowMs);
      const store = readStore();
      const active = store.active;
      if (!active) {
        return { logged: false, reason: 'no_active_session', elapsedSec: 0, session: null };
      }

      const remainingSec = computeRemaining(active, ts);
      const elapsedSec = Math.max(0, Math.min(active.plannedSec, active.plannedSec - remainingSec));
      const wasSleepCapped = active.status === 'running' && active.endAt && ts > active.endAt + SLEEP_GRACE_MS;
      const effectiveEnd = active.status === 'running' && active.endAt && ts > active.endAt ? active.endAt : ts;

      if (!isStudyMode(active.mode)) {
        store.active = null;
        writeStore(store);
        return { logged: false, reason: 'break_mode', elapsedSec: elapsedSec, session: null };
      }

      if (elapsedSec < MIN_LOGGABLE_SEC) {
        store.active = null;
        writeStore(store);
        return { logged: false, reason: 'too_short', elapsedSec: elapsedSec, session: null };
      }

      const isFull = elapsedSec >= active.plannedSec;
      const session = recordSession(store, active, elapsedSec, effectiveEnd, isFull);
      store.active = null;
      writeStore(store);

      return {
        logged: Boolean(session),
        reason: session ? (wasSleepCapped ? 'capped_complete' : 'logged') : 'too_short',
        elapsedSec: elapsedSec,
        wasSleepCapped: Boolean(wasSleepCapped),
        session: session
      };
    }

    function getSessions() {
      const store = readStore();
      return store.sessions.map(function (s) { return Object.assign({}, s); });
    }

    function clearSessions() {
      const store = readStore();
      store.sessions = [];
      writeStore(store);
      return [];
    }

    function getStats(nowMs) {
      const ts = currentNow(nowMs);
      const sessions = getSessions();
      const minutesByDay = Object.create(null);

      let totalMinutes = 0;
      for (let i = 0; i < sessions.length; i++) {
        const s = sessions[i];
        const mins = Math.max(0, Number(s.durationMinutes) || 0);
        totalMinutes += mins;
        const key = s.dateKey || toLocalDateKey(s.endedAt);
        minutesByDay[key] = (minutesByDay[key] || 0) + mins;
      }

      const anchor = new Date(ts);
      anchor.setHours(12, 0, 0, 0); // noon avoids DST edge issues

      const todayKey = toLocalDateKey(anchor.getTime());
      const todayMinutes = minutesByDay[todayKey] || 0;

      const weekByDay = [];
      let weekMinutes = 0;
      for (let offset = 6; offset >= 0; offset--) {
        const d = new Date(anchor.getTime() - offset * 86400000);
        const key = toLocalDateKey(d.getTime());
        const mins = minutesByDay[key] || 0;
        weekMinutes += mins;
        weekByDay.push({
          date: key,
          label: DAY_LABELS[d.getDay()],
          minutes: mins
        });
      }

      // Compute consecutive streak days (starting today if studied today, else yesterday)
      let streakDays = 0;
      const yesterdayKey = toLocalDateKey(anchor.getTime() - 86400000);
      let cursorOffset = todayMinutes > 0 ? 0 : (minutesByDay[yesterdayKey] > 0 ? 1 : -1);
      if (cursorOffset >= 0) {
        while (streakDays < 3650) {
          const checkKey = toLocalDateKey(anchor.getTime() - cursorOffset * 86400000);
          if ((minutesByDay[checkKey] || 0) > 0) {
            streakDays++;
            cursorOffset++;
          } else {
            break;
          }
        }
      }

      return {
        totalMinutes: totalMinutes,
        todayMinutes: todayMinutes,
        weekMinutes: weekMinutes,
        sessionCount: sessions.length,
        streakDays: streakDays,
        weekByDay: weekByDay
      };
    }

    function configure(cfg) {
      if (!cfg) return;
      if ('storage' in cfg) {
        storageRef = cfg.storage;
        memoryStore = emptyStore();
        readStore();
      }
      if (typeof cfg.now === 'function') {
        nowFn = cfg.now;
      }
      if (typeof cfg.onSessionLogged === 'function') {
        opts.onSessionLogged = cfg.onSessionLogged;
      }
    }

    function reloadFromStorage() {
      readStore();
      emit();
      return getState();
    }

    // Hydrate initially without throwing
    readStore();

    return {
      STORAGE_KEY: STORAGE_KEY,
      SCHEMA_VERSION: SCHEMA_VERSION,
      configure: configure,
      getState: getState,
      setMode: setMode,
      setSubject: setSubject,
      setTask: setTask,
      setSoundEnabled: setSoundEnabled,
      start: start,
      pause: pause,
      resume: resume,
      reset: reset,
      tick: tick,
      finishEarly: finishEarly,
      getSessions: getSessions,
      getStats: getStats,
      clearSessions: clearSessions,
      reloadFromStorage: reloadFromStorage,
      isStorageAvailable: function () { return storageAvailable; },
      subscribe: function (fn) {
        if (typeof fn === 'function') listeners.add(fn);
        return function () { listeners.delete(fn); };
      }
    };
  }

  function normalizeTasks(rawTasks) {
    if (!Array.isArray(rawTasks)) return [];
    const out = [];
    for (let i = 0; i < rawTasks.length; i++) {
      const t = rawTasks[i];
      if (!t) continue;
      if (typeof t === 'string') {
        const title = cleanStr(t, 120);
        if (title) out.push({ id: 'task_' + i, title: title, subject: '', done: false });
      } else if (typeof t === 'object') {
        const id = cleanStr(t.id || ('task_' + i), 80);
        const title = cleanStr(t.title || t.name || t.label || '', 120);
        if (id && title) {
          out.push({
            id: id,
            title: title,
            subject: cleanStr(t.subject || '', 60),
            done: Boolean(t.done || t.completed)
          });
        }
      }
    }
    return out;
  }

  function mount(containerEl, opts) {
    if (!containerEl || typeof document === 'undefined') return null;

    let mountOpts = Object.assign({}, opts || {});
    let subjects = Array.isArray(mountOpts.subjects) && mountOpts.subjects.length
      ? mountOpts.subjects.map(function (s) { return cleanStr(typeof s === 'string' ? s : s && s.name, 60); }).filter(Boolean)
      : DEFAULT_SUBJECTS.slice();
    let tasks = normalizeTasks(mountOpts.tasks);

    const engine = mountOpts.engine || createEngine({
      storage: 'storage' in mountOpts ? mountOpts.storage : resolveDefaultStorage(),
      now: mountOpts.now,
      onSessionLogged: mountOpts.onSessionLogged
    });

    let focusMode = false;
    let feedbackMsg = '';
    let feedbackTone = 'info';
    let clearArmed = false;
    let clearArmTimer = null;
    let tickInterval = null;
    const baseTitle = document.title;

    const RING_R = 104;
    const RING_C = 2 * Math.PI * RING_R;

    containerEl.innerHTML =
      '<div class="hdt-focus-app" data-mode="focus">' +
        '<div class="hdt-focus-header">' +
          '<div class="hdt-focus-title-group">' +
            '<h2 class="hdt-focus-title">HDT Focus — Pomodoro</h2>' +
            '<span class="hdt-focus-status-pill" data-el="statusPill">' +
              '<span class="hdt-focus-dot" aria-hidden="true"></span>' +
              '<span data-el="statusText">Sẵn sàng</span>' +
            '</span>' +
          '</div>' +
          '<div class="hdt-focus-tools">' +
            '<button class="hdt-focus-tool-btn" type="button" data-action="toggleSound" aria-pressed="false" title="Bật/tắt âm báo nhẹ khi hết giờ">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path data-el="soundWaves" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>' +
              '<span data-el="soundLabel">Âm báo: Tắt</span>' +
            '</button>' +
            '<button class="hdt-focus-tool-btn" type="button" data-action="toggleFocusMode" aria-pressed="false">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>' +
              '<span data-el="focusModeLabel">Chế độ Tập trung</span>' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="hdt-focus-storage-warn" data-el="storageWarn" hidden role="note">' +
          'Trình duyệt đang chặn lưu cục bộ (localStorage). Đồng hồ vẫn hoạt động trong phiên hiện tại nhưng lịch sử sẽ không lưu sau khi đóng trang.' +
        '</div>' +

        '<div class="hdt-focus-grid">' +
          '<section class="hdt-focus-card hdt-focus-timer-card" aria-label="Đồng hồ Pomodoro">' +
            '<div class="hdt-focus-modes" role="tablist" aria-label="Chế độ Pomodoro">' +
              '<button class="hdt-focus-mode-btn" type="button" role="tab" data-mode-btn="focus">Tập trung (25p)</button>' +
              '<button class="hdt-focus-mode-btn" type="button" role="tab" data-mode-btn="short">Nghỉ ngắn (5p)</button>' +
              '<button class="hdt-focus-mode-btn" type="button" role="tab" data-mode-btn="long">Nghỉ dài (15p)</button>' +
              '<button class="hdt-focus-mode-btn" type="button" role="tab" data-mode-btn="custom">Tùy chỉnh</button>' +
            '</div>' +

            '<div class="hdt-focus-custom-row" data-el="customRow" hidden>' +
              '<label class="hdt-focus-custom-label">' +
                '<span>Thời lượng (5–90 phút):</span>' +
                '<input class="hdt-focus-custom-input" type="number" min="5" max="90" step="1" data-el="customInput" aria-label="Số phút tùy chỉnh" />' +
              '</label>' +
              '<div class="hdt-focus-custom-presets">' +
                '<button class="hdt-focus-chip" type="button" data-preset="15">15p</button>' +
                '<button class="hdt-focus-chip" type="button" data-preset="30">30p</button>' +
                '<button class="hdt-focus-chip" type="button" data-preset="45">45p</button>' +
                '<button class="hdt-focus-chip" type="button" data-preset="60">60p</button>' +
              '</div>' +
            '</div>' +

            '<div class="hdt-focus-stage">' +
              '<div class="hdt-focus-ring-wrap">' +
                '<svg class="hdt-focus-ring-svg" viewBox="0 0 236 236" aria-hidden="true">' +
                  '<circle class="hdt-focus-ring-track" cx="118" cy="118" r="' + RING_R + '"></circle>' +
                  '<circle class="hdt-focus-ring-progress" data-el="ringProgress" cx="118" cy="118" r="' + RING_R + '" stroke-dasharray="' + RING_C.toFixed(2) + '" stroke-dashoffset="0"></circle>' +
                '</svg>' +
                '<div class="hdt-focus-clock-inner">' +
                  '<span class="hdt-focus-mode-caption" data-el="modeCaption">Tập trung</span>' +
                  '<div class="hdt-focus-clock" data-el="clockDisplay" aria-live="off">25:00</div>' +
                  '<span class="hdt-focus-active-tag" data-el="activeTag">Toán</span>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="hdt-focus-selectors" data-el="selectorsWrap">' +
              '<div class="hdt-focus-field">' +
                '<label for="hdtFocusSubjectSelect">Môn học</label>' +
                '<select class="hdt-focus-select" id="hdtFocusSubjectSelect" data-el="subjectSelect"></select>' +
              '</div>' +
              '<div class="hdt-focus-field" data-el="taskField">' +
                '<label for="hdtFocusTaskSelect">Mục tiêu / Nhiệm vụ (tùy chọn)</label>' +
                '<select class="hdt-focus-select" id="hdtFocusTaskSelect" data-el="taskSelect"></select>' +
              '</div>' +
            '</div>' +

            '<div class="hdt-focus-controls" data-el="controlsWrap"></div>' +
            '<div class="hdt-focus-feedback" data-el="feedback" role="status" aria-live="polite" hidden></div>' +
            '<div class="hdt-focus-esc-hint">Nhấn phím <strong>Esc</strong> hoặc nút <strong>Thoát tập trung</strong> để quay lại giao diện đầy đủ.</div>' +
          '</section>' +

          '<aside class="hdt-focus-card hdt-focus-stats-card" aria-label="Thống kê và lịch sử phiên học">' +
            '<div class="hdt-focus-stats-grid">' +
              '<div class="hdt-focus-kpi"><span class="hdt-focus-kpi-label">Hôm nay</span><span class="hdt-focus-kpi-val" data-el="kpiToday">0 phút</span></div>' +
              '<div class="hdt-focus-kpi"><span class="hdt-focus-kpi-label">7 ngày qua</span><span class="hdt-focus-kpi-val" data-el="kpiWeek">0 phút</span></div>' +
              '<div class="hdt-focus-kpi"><span class="hdt-focus-kpi-label">Tổng số phiên</span><span class="hdt-focus-kpi-val" data-el="kpiCount">0</span></div>' +
              '<div class="hdt-focus-kpi"><span class="hdt-focus-kpi-label">Chuỗi liên tiếp</span><span class="hdt-focus-kpi-val" data-el="kpiStreak">0 ngày</span></div>' +
            '</div>' +

            '<div class="hdt-focus-section-head">' +
              '<h3 class="hdt-focus-section-title">Biểu đồ 7 ngày gần nhất</h3>' +
            '</div>' +
            '<div class="hdt-focus-chart" data-el="weekChart" aria-label="Phút tập trung 7 ngày gần nhất"></div>' +

            '<div class="hdt-focus-section-head">' +
              '<h3 class="hdt-focus-section-title">Phiên tập trung gần đây</h3>' +
              '<button class="hdt-focus-btn-danger-link" type="button" data-action="clearSessions" hidden>Xóa lịch sử</button>' +
            '</div>' +
            '<div data-el="historyWrap"></div>' +
          '</aside>' +
        '</div>' +
      '</div>';

    const root = containerEl.querySelector('.hdt-focus-app');
    const els = {
      statusPill: root.querySelector('[data-el="statusPill"]'),
      statusText: root.querySelector('[data-el="statusText"]'),
      soundBtn: root.querySelector('[data-action="toggleSound"]'),
      soundLabel: root.querySelector('[data-el="soundLabel"]'),
      focusModeBtn: root.querySelector('[data-action="toggleFocusMode"]'),
      focusModeLabel: root.querySelector('[data-el="focusModeLabel"]'),
      storageWarn: root.querySelector('[data-el="storageWarn"]'),
      modeBtns: Array.prototype.slice.call(root.querySelectorAll('[data-mode-btn]')),
      customRow: root.querySelector('[data-el="customRow"]'),
      customInput: root.querySelector('[data-el="customInput"]'),
      presetBtns: Array.prototype.slice.call(root.querySelectorAll('[data-preset]')),
      ringProgress: root.querySelector('[data-el="ringProgress"]'),
      modeCaption: root.querySelector('[data-el="modeCaption"]'),
      clockDisplay: root.querySelector('[data-el="clockDisplay"]'),
      activeTag: root.querySelector('[data-el="activeTag"]'),
      selectorsWrap: root.querySelector('[data-el="selectorsWrap"]'),
      subjectSelect: root.querySelector('[data-el="subjectSelect"]'),
      taskField: root.querySelector('[data-el="taskField"]'),
      taskSelect: root.querySelector('[data-el="taskSelect"]'),
      controlsWrap: root.querySelector('[data-el="controlsWrap"]'),
      feedback: root.querySelector('[data-el="feedback"]'),
      kpiToday: root.querySelector('[data-el="kpiToday"]'),
      kpiWeek: root.querySelector('[data-el="kpiWeek"]'),
      kpiCount: root.querySelector('[data-el="kpiCount"]'),
      kpiStreak: root.querySelector('[data-el="kpiStreak"]'),
      weekChart: root.querySelector('[data-el="weekChart"]'),
      clearBtn: root.querySelector('[data-action="clearSessions"]'),
      historyWrap: root.querySelector('[data-el="historyWrap"]')
    };

    function showFeedback(msg, tone) {
      feedbackMsg = msg || '';
      feedbackTone = tone || 'info';
      renderFeedback();
    }

    function renderFeedback() {
      if (!feedbackMsg) {
        els.feedback.hidden = true;
        els.feedback.textContent = '';
        return;
      }
      els.feedback.hidden = false;
      els.feedback.className = 'hdt-focus-feedback is-' + feedbackTone;
      els.feedback.textContent = feedbackMsg;
    }

    function populateSelectors(state) {
      const subjectList = subjects.slice();
      if (state.subject && subjectList.indexOf(state.subject) === -1) {
        subjectList.unshift(state.subject);
      }
      els.subjectSelect.innerHTML = subjectList
        .map(function (sub) {
          return '<option value="' + escapeHtml(sub) + '">' + escapeHtml(sub) + '</option>';
        })
        .join('');
      els.subjectSelect.value = state.subject || subjectList[0];

      if (tasks.length > 0) {
        els.taskField.hidden = false;
        els.selectorsWrap.classList.remove('is-single');
        const optionsHtml = ['<option value="">— Không gắn nhiệm vụ —</option>'];
        for (let i = 0; i < tasks.length; i++) {
          const t = tasks[i];
          const label = t.subject ? (t.title + ' (' + t.subject + ')') : t.title;
          optionsHtml.push('<option value="' + escapeHtml(t.id) + '">' + escapeHtml(label) + '</option>');
        }
        els.taskSelect.innerHTML = optionsHtml.join('');
        els.taskSelect.value = state.taskId || '';
      } else {
        els.taskField.hidden = true;
        els.selectorsWrap.classList.add('is-single');
      }
    }

    function updateDocumentTitle(state) {
      if (state.status === 'running') {
        const prefix = formatClock(state.remainingSec);
        const label = isStudyMode(state.mode) ? state.subject : MODES[state.mode].label;
        document.title = prefix + ' · ' + label + ' | HDT Focus';
      } else {
        document.title = baseTitle;
      }
    }

    function renderClockAndRing(state) {
      els.clockDisplay.textContent = formatClock(state.remainingSec);
      els.modeCaption.textContent = MODES[state.mode] ? MODES[state.mode].label : 'Tập trung';
      els.activeTag.textContent = isStudyMode(state.mode)
        ? (state.taskTitle ? state.subject + ' · ' + state.taskTitle : state.subject)
        : 'Thư giãn ngắn';

      const ratio = state.plannedSec > 0 ? Math.max(0, Math.min(1, state.elapsedSec / state.plannedSec)) : 0;
      els.ringProgress.setAttribute('stroke-dashoffset', (RING_C * ratio).toFixed(2));
      updateDocumentTitle(state);
    }

    function renderControls(state) {
      let html = '';
      if (state.status === 'idle') {
        html =
          '<button class="hdt-focus-btn hdt-focus-btn-primary" type="button" data-action="start">Bắt đầu</button>';
      } else if (state.status === 'running') {
        html =
          '<button class="hdt-focus-btn hdt-focus-btn-primary" type="button" data-action="pause">Tạm dừng</button>' +
          (isStudyMode(state.mode)
            ? '<button class="hdt-focus-btn hdt-focus-btn-secondary" type="button" data-action="finishEarly">Kết thúc sớm &amp; lưu</button>'
            : '') +
          '<button class="hdt-focus-btn hdt-focus-btn-ghost" type="button" data-action="reset">Đặt lại</button>';
      } else {
        html =
          '<button class="hdt-focus-btn hdt-focus-btn-primary" type="button" data-action="resume">Tiếp tục</button>' +
          (isStudyMode(state.mode)
            ? '<button class="hdt-focus-btn hdt-focus-btn-secondary" type="button" data-action="finishEarly">Kết thúc sớm &amp; lưu</button>'
            : '') +
          '<button class="hdt-focus-btn hdt-focus-btn-ghost" type="button" data-action="reset">Đặt lại</button>';
      }
      els.controlsWrap.innerHTML = html;
    }

    function renderStatsAndHistory() {
      const stats = engine.getStats();
      const sessions = engine.getSessions();

      els.kpiToday.textContent = stats.todayMinutes + ' phút';
      els.kpiWeek.textContent = stats.weekMinutes + ' phút';
      els.kpiCount.textContent = String(stats.sessionCount);
      els.kpiStreak.textContent = stats.streakDays + ' ngày';

      const maxMins = Math.max(25, stats.weekByDay.reduce(function (m, d) { return Math.max(m, d.minutes); }, 0));
      const todayKey = stats.weekByDay.length ? stats.weekByDay[stats.weekByDay.length - 1].date : '';

      els.weekChart.innerHTML = stats.weekByDay
        .map(function (day) {
          const pct = day.minutes > 0 ? Math.max(8, Math.round((day.minutes / maxMins) * 100)) : 0;
          const isToday = day.date === todayKey;
          return (
            '<div class="hdt-focus-bar-col' + (isToday ? ' is-today' : '') + '" title="' + escapeHtml(day.date + ': ' + day.minutes + ' phút') + '">' +
              '<span class="hdt-focus-bar-min">' + (day.minutes > 0 ? day.minutes : '') + '</span>' +
              '<div class="hdt-focus-bar-track">' +
                '<div class="hdt-focus-bar-fill" style="height:' + pct + '%"></div>' +
              '</div>' +
              '<span class="hdt-focus-bar-label">' + escapeHtml(day.label) + '</span>' +
            '</div>'
          );
        })
        .join('');

      els.clearBtn.hidden = sessions.length === 0;
      els.clearBtn.classList.toggle('is-confirm', clearArmed);
      els.clearBtn.textContent = clearArmed ? 'Nhấn lại để xác nhận xóa' : 'Xóa lịch sử';

      if (sessions.length === 0) {
        els.historyWrap.innerHTML =
          '<div class="hdt-focus-empty">Chưa có phiên tập trung nào được ghi nhận. Hoàn thành ít nhất 1 phút tập trung để lưu vào lịch sử.</div>';
        return;
      }

      const recent = sessions.slice(0, 8);
      els.historyWrap.innerHTML =
        '<ul class="hdt-focus-history">' +
          recent.map(function (s) {
            const metaParts = [formatTimeShort(s.endedAt)];
            if (s.taskTitle) metaParts.unshift(s.taskTitle);
            if (!s.completed) metaParts.push('Kết thúc sớm');
            return (
              '<li class="hdt-focus-history-item">' +
                '<div class="hdt-focus-history-main">' +
                  '<span class="hdt-focus-history-subject">' + escapeHtml(s.subject) + '</span>' +
                  '<span class="hdt-focus-history-meta">' + escapeHtml(metaParts.join(' · ')) + '</span>' +
                '</div>' +
                '<span class="hdt-focus-history-dur">+' + s.durationMinutes + 'p</span>' +
              '</li>'
            );
          }).join('') +
        '</ul>';
    }

    function renderAll() {
      const state = engine.getState();
      root.dataset.mode = state.mode;
      els.storageWarn.hidden = state.storageAvailable;

      // Status pill
      const isBreak = !isStudyMode(state.mode);
      els.statusPill.className = 'hdt-focus-status-pill' + (
        state.status === 'running'
          ? (isBreak ? ' is-break' : ' is-running')
          : state.status === 'paused' ? ' is-paused' : ''
      );
      els.statusText.textContent =
        state.status === 'running'
          ? (isBreak ? 'Đang nghỉ' : 'Đang tập trung')
          : state.status === 'paused' ? 'Đang tạm dừng' : 'Sẵn sàng';

      // Sound toggle
      els.soundBtn.setAttribute('aria-pressed', state.soundEnabled ? 'true' : 'false');
      els.soundLabel.textContent = state.soundEnabled ? 'Âm báo: Bật' : 'Âm báo: Tắt';

      // Focus mode toggle
      root.classList.toggle('is-focus-mode', focusMode);
      els.focusModeBtn.setAttribute('aria-pressed', focusMode ? 'true' : 'false');
      els.focusModeLabel.textContent = focusMode ? 'Thoát tập trung (Esc)' : 'Chế độ Tập trung';
      if (document.body) {
        document.body.classList.toggle('hdt-focus-locked', focusMode);
      }

      // Modes
      els.modeBtns.forEach(function (btn) {
        const active = btn.dataset.modeBtn === state.mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      els.customRow.hidden = state.mode !== 'custom' || state.status !== 'idle';
      els.customInput.value = String(state.customMinutes);
      els.presetBtns.forEach(function (btn) {
        btn.classList.toggle('is-active', Number(btn.dataset.preset) === state.customMinutes);
      });

      populateSelectors(state);
      renderClockAndRing(state);
      renderControls(state);
      renderFeedback();
      renderStatsAndHistory();
    }

    function handleTick() {
      const res = engine.tick();
      if (res.completed) {
        if (res.isBreak) {
          showFeedback('Đã hết giờ nghỉ — sẵn sàng bắt đầu phiên tập trung mới!', 'info');
        } else if (res.loggedSession) {
          const note = res.wasSleepCapped
            ? 'Hoàn thành phiên ' + res.loggedSession.durationMinutes + ' phút (' + res.loggedSession.subject + ') — đã giới hạn đúng thời lượng dự kiến sau khi máy tạm nghỉ.'
            : 'Xuất sắc! Đã ghi nhận ' + res.loggedSession.durationMinutes + ' phút tập trung môn ' + res.loggedSession.subject + '.';
          showFeedback(note, 'success');
        }
        renderAll();
      } else {
        const state = engine.getState();
        renderClockAndRing(state);
      }
    }

    function setFocusMode(enabled) {
      focusMode = Boolean(enabled);
      renderAll();
      if (!focusMode && els.focusModeBtn) {
        try { els.focusModeBtn.focus(); } catch (e) {}
      }
    }

    function onClick(e) {
      const modeBtn = e.target.closest('[data-mode-btn]');
      if (modeBtn) {
        showFeedback('');
        engine.setMode(modeBtn.dataset.modeBtn);
        renderAll();
        return;
      }

      const presetBtn = e.target.closest('[data-preset]');
      if (presetBtn) {
        engine.setMode('custom', Number(presetBtn.dataset.preset));
        renderAll();
        return;
      }

      const actionBtn = e.target.closest('[data-action]');
      if (!actionBtn) return;
      const action = actionBtn.dataset.action;

      if (action === 'start') {
        showFeedback('');
        engine.start();
        renderAll();
      } else if (action === 'pause') {
        engine.pause();
        renderAll();
      } else if (action === 'resume') {
        engine.resume();
        renderAll();
      } else if (action === 'reset') {
        engine.reset();
        showFeedback('Đã đặt lại đồng hồ (không ghi nhận thời gian chưa hoàn thành).', 'info');
        renderAll();
      } else if (action === 'finishEarly') {
        const res = engine.finishEarly();
        if (res.logged && res.session) {
          showFeedback(
            'Đã lưu ' + res.session.durationMinutes + ' phút tập trung môn ' + res.session.subject + '.',
            'success'
          );
        } else if (res.reason === 'too_short') {
          showFeedback('Phiên dưới 1 phút không được ghi nhận để giữ thống kê chính xác.', 'info');
        }
        renderAll();
      } else if (action === 'toggleSound') {
        const st = engine.getState();
        const next = !st.soundEnabled;
        engine.setSoundEnabled(next);
        if (next) playGentleChime();
        renderAll();
      } else if (action === 'toggleFocusMode') {
        setFocusMode(!focusMode);
      } else if (action === 'clearSessions') {
        if (!clearArmed) {
          clearArmed = true;
          clearArmTimer = setTimeout(function () {
            clearArmed = false;
            renderStatsAndHistory();
          }, 4000);
          renderStatsAndHistory();
        } else {
          clearArmed = false;
          if (clearArmTimer) clearTimeout(clearArmTimer);
          engine.clearSessions();
          showFeedback('Đã xóa lịch sử các phiên tập trung.', 'info');
          renderAll();
        }
      }
    }

    function onChange(e) {
      if (e.target === els.subjectSelect) {
        engine.setSubject(els.subjectSelect.value);
        renderAll();
      } else if (e.target === els.taskSelect) {
        const taskId = els.taskSelect.value;
        const found = tasks.find(function (t) { return t.id === taskId; });
        engine.setTask(taskId, found ? found.title : '');
        if (found && found.subject && subjects.indexOf(found.subject) !== -1) {
          engine.setSubject(found.subject);
        }
        renderAll();
      } else if (e.target === els.customInput) {
        engine.setMode('custom', clampCustomMinutes(els.customInput.value));
        renderAll();
      }
    }

    function onKeyDown(e) {
      if (e.key === 'Escape' && focusMode) {
        e.preventDefault();
        setFocusMode(false);
      }
    }

    function onVisibilityChange() {
      if (!document.hidden) {
        handleTick();
      }
    }

    function onStorage(e) {
      if (e && e.key === STORAGE_KEY) {
        engine.reloadFromStorage();
        renderAll();
      }
    }

    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', onStorage);
    }

    // Immediate tick on mount to resolve any timer that finished while page was closed/reloaded
    handleTick();
    renderAll();

    tickInterval = setInterval(function () {
      const st = engine.getState();
      if (st.status === 'running') {
        handleTick();
      }
    }, 500);

    return {
      getEngine: function () { return engine; },
      refresh: function (newOpts) {
        if (newOpts) {
          mountOpts = Object.assign(mountOpts, newOpts);
          if (Array.isArray(newOpts.subjects) && newOpts.subjects.length) {
            subjects = newOpts.subjects.map(function (s) { return cleanStr(typeof s === 'string' ? s : s && s.name, 60); }).filter(Boolean);
          }
          if ('tasks' in newOpts) {
            tasks = normalizeTasks(newOpts.tasks);
          }
        }
        renderAll();
      },
      destroy: function () {
        if (tickInterval) clearInterval(tickInterval);
        if (clearArmTimer) clearTimeout(clearArmTimer);
        root.removeEventListener('click', onClick);
        root.removeEventListener('change', onChange);
        document.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (typeof window !== 'undefined') {
          window.removeEventListener('storage', onStorage);
        }
        if (document.body) {
          document.body.classList.remove('hdt-focus-locked');
        }
        document.title = baseTitle;
      }
    };
  }

  const defaultEngine = createEngine();

  const HDTFocus = {
    STORAGE_KEY: STORAGE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    MAX_SESSIONS: MAX_SESSIONS,
    MIN_LOGGABLE_SEC: MIN_LOGGABLE_SEC,
    SLEEP_GRACE_MS: SLEEP_GRACE_MS,
    MODES: MODES,
    DEFAULT_SUBJECTS: DEFAULT_SUBJECTS.slice(),
    formatClock: formatClock,
    toLocalDateKey: toLocalDateKey,
    createEngine: createEngine,
    mount: mount,

    // Singleton facade (accepts storageOverride via configure({ storage, now }))
    configure: defaultEngine.configure,
    getState: defaultEngine.getState,
    setMode: defaultEngine.setMode,
    setSubject: defaultEngine.setSubject,
    setTask: defaultEngine.setTask,
    setSoundEnabled: defaultEngine.setSoundEnabled,
    start: defaultEngine.start,
    pause: defaultEngine.pause,
    resume: defaultEngine.resume,
    reset: defaultEngine.reset,
    tick: defaultEngine.tick,
    finishEarly: defaultEngine.finishEarly,
    getSessions: defaultEngine.getSessions,
    getStats: defaultEngine.getStats,
    clearSessions: defaultEngine.clearSessions,
    isStorageAvailable: defaultEngine.isStorageAvailable,
    subscribe: defaultEngine.subscribe
  };

  if (typeof window !== 'undefined') {
    global.HDTFocus = HDTFocus;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HDTFocus;
  }
})(typeof window !== 'undefined' ? window : globalThis);
