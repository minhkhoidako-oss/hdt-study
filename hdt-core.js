/* HDT Study V2.0 — Shared Core, Taxonomy, Smart Content Pipeline & Resilient Cache (Upgrade 04)
 * Isomorphic vanilla JS: runs in browsers (window.HDT) and Node.js CLI (module.exports).
 * Preserves 100% backward compatibility with Google Sheets CSV, existing slugs/URLs, and Drive links.
 */
(function (global) {
  'use strict';

  const CACHE_KEY = 'hdt_docs_cache_v3';
  const STALE_KEY = 'hdt_docs_stale_v3';
  const CACHE_SCHEMA_VERSION = 3;
  const CACHE_TTL_MS = 5 * 60 * 1000;
  const FETCH_TIMEOUT_MS = 10000;
  const MAX_RETRIES = 1;

  const ICONS = {
    math: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M7.5 9h9M7.5 13h9M7.5 16.5h6M11 6.5v11"/></svg>`,
    literature: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h9a3.5 3.5 0 0 1 3.5 3.5v11.5h-9A3.5 3.5 0 0 1 5 16V4.5Z"/><path d="M17.5 8v11.5h-9M9 9.5h5M9 12.5h4.5M9 15.5h5"/></svg>`,
    english: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="13.5" rx="3"/><path d="M6.5 8.5h5M14 8.5h3.5M6.5 12h11M6.5 15h7M9 20.5h6"/></svg>`,
    physics: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="8.5" ry="3.5"/><ellipse cx="12" cy="12" rx="8.5" ry="3.5" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="8.5" ry="3.5" transform="rotate(120 12 12)"/></svg>`,
    chemistry: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.5h6M10.5 3.5v5.5L6 17a3 3 0 0 0 2.5 4h7a3 3 0 0 0 2.5-4l-4.5-8V3.5"/><path d="M7.5 15.5h9"/></svg>`,
    biology: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 5.5c5.5 2 9 6 9 11 0 3.5-2 5-4.5 5s-4.5-2.5-4.5-6c0-4 .5-7 0-10Z"/><path d="M16.5 7.5C13 9 10.5 11.5 8 16M12 8l-.5 11"/></svg>`,
    geography: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5M12 3.5C9.5 6 8.5 9 8.5 12s1 6 3.5 8.5"/></svg>`,
    history: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 5.5h6.5a3 3 0 0 1 3 3v10h-6.5a3 3 0 0 1-3-3v-10Z"/><path d="M19.5 5.5H13a3 3 0 0 0-3 3v10h6.5a3 3 0 0 0 3-3v-10Z"/><path d="M7.5 9.5h3.5M7.5 12.5h3.5"/></svg>`,
    civics: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16l-8-4.5L4 9Z"/><path d="M6.5 10v7.5M10.5 10v7.5M13.5 10v7.5M17.5 10v7.5M4 19.5h16"/></svg>`,
    computer: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12.5" rx="2.5"/><path d="M8.5 20h7M12 16.5V20M7.5 8.5l2 2-2 2M12 12.5h4"/></svg>`,
    technology: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M4.6 7.8l1.9 1.1M17.5 15.1l1.9 1.1M4.6 16.2l1.9-1.1M17.5 8.9l1.9-1.1"/></svg>`,
    file: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h7.5L18.5 8v12.5h-12a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z"/><path d="M14 3.5V8h4.5M8.5 12h7M8.5 15.5h7M8.5 18.5h4.5"/></svg>`,
    exam: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="m8.5 12 2.2 2.2L15.5 9.5"/></svg>`
  };

  // Centralized Subject, Exam, Grade & Type Taxonomy (Single Source of Truth)
  const SUBJECTS = [
    { name: 'Toán', subtitle: 'Đề & chuyên đề', tone: 'blue', iconKey: 'math', levels: ['thpt', 'thcs'] },
    { name: 'Ngữ Văn', subtitle: 'Đọc hiểu & nghị luận', tone: 'rose', iconKey: 'literature', levels: ['thpt', 'thcs'] },
    { name: 'Tiếng Anh', subtitle: 'Ngữ pháp & luyện đề', tone: 'indigo', iconKey: 'english', levels: ['thpt', 'thcs'] },
    { name: 'Vật Lý', subtitle: 'Công thức & bài tập', tone: 'cyan', iconKey: 'physics', levels: ['thpt'] },
    { name: 'Hóa Học', subtitle: 'Phản ứng & chuyên đề', tone: 'orange', iconKey: 'chemistry', levels: ['thpt'] },
    { name: 'Sinh Học', subtitle: 'Lý thuyết & luyện đề', tone: 'green', iconKey: 'biology', levels: ['thpt'] },
    { name: 'Địa Lý', subtitle: 'Kỹ năng & dữ liệu', tone: 'amber', iconKey: 'geography', levels: ['thpt'] },
    { name: 'Lịch Sử', subtitle: 'Tóm tắt & câu hỏi', tone: 'violet', iconKey: 'history', levels: ['thpt'] },
    { name: 'GDKT&PL', subtitle: 'Kinh tế & pháp luật', tone: 'teal', iconKey: 'civics', levels: ['thpt'] },
    { name: 'Tin Học', subtitle: 'Thuật toán & ứng dụng', tone: 'blue', iconKey: 'computer', levels: ['thpt', 'thcs'] },
    { name: 'Công Nghệ', subtitle: 'Công nghiệp & nông nghiệp', tone: 'orange', iconKey: 'technology', levels: ['thpt', 'thcs'] }
  ];

  const EXTRA_SUBJECT_META = [
    { name: 'KHTN', subtitle: 'Khoa học tự nhiên (THCS)', tone: 'green', iconKey: 'chemistry', levels: ['thcs'] },
    { name: 'Lịch Sử & Địa Lý', subtitle: 'THCS (Lớp 6–9)', tone: 'amber', iconKey: 'geography', levels: ['thcs'] }
  ];

  const EXAMS = [
    { code: 'tn-thpt', short: 'TN', name: 'Tốt nghiệp THPT', org: 'Bộ GD&ĐT', desc: 'Toán, Ngữ Văn và 2 môn tự chọn theo chương trình GDPT mới.', tone: 'blue', officialUrl: '' },
    { code: 'v-act', short: 'V-ACT', name: 'ĐGNL ĐHQG-HCM (V-ACT)', org: 'ĐHQG TP.HCM', desc: 'Ngôn ngữ, toán học, tư duy logic và giải quyết vấn đề.', tone: 'violet', officialUrl: 'https://cetqa.vnuhcm.edu.vn/danh-gia-nang-luc/c-10/ky-thi-nam-2026-cid-8' },
    { code: 'hsa', short: 'HSA', name: 'ĐGNL ĐHQGHN (HSA)', org: 'ĐHQG Hà Nội', desc: 'Toán học & xử lý số liệu, Ngôn ngữ – Văn học và Khoa học.', tone: 'green', officialUrl: 'https://hsa.edu.vn/' },
    { code: 'tsa', short: 'TSA', name: 'ĐGTD Bách Khoa (TSA)', org: 'ĐH Bách Khoa HN', desc: 'Tư duy toán học, đọc hiểu và tư duy khoa học / giải quyết vấn đề.', tone: 'orange', officialUrl: 'https://ts.hust.edu.vn/' },
    { code: 'spt', short: 'SPT', name: 'ĐGNL SPT – ĐHSP Hà Nội', org: 'ĐH Sư phạm HN', desc: 'Kho tài liệu theo môn, chuyên đề và đề tham khảo kỳ thi SPT.', tone: 'cyan', officialUrl: 'https://khaothi.hnue.edu.vn/vi/trang-khac/ky-thi-spt' },
    { code: 'hsca', short: 'H-SCA', name: 'ĐGNL chuyên biệt H-SCA', org: 'ĐH Sư phạm TP.HCM', desc: 'Kho ôn theo 6 môn dự thi: Toán, Văn, Anh, Lý, Hóa, Sinh.', tone: 'rose', officialUrl: 'https://nk.hcmue.edu.vn/' }
  ];

  const VALID_GRADES = ['6', '7', '8', '9', '10', '11', '12'];
  const THPT_GRADES = ['10', '11', '12'];
  const DOCUMENT_TYPES = ['Chuyên đề', 'Đề thi', 'Luyện đề', 'Bài tập', 'Tổng ôn', 'Ôn tập', 'Công thức', 'Tài liệu'];

  const EXAM_MAP = Object.fromEntries(EXAMS.map(e => [e.code, e]));

  const SUBJECT_ALIASES = Object.assign(Object.create(null), {
    'toan': 'Toán', 'toan hoc': 'Toán',
    'ngu van': 'Ngữ Văn', 'van': 'Ngữ Văn', 'van hoc': 'Ngữ Văn',
    'tieng anh': 'Tiếng Anh', 'anh': 'Tiếng Anh', 'anh van': 'Tiếng Anh', 'english': 'Tiếng Anh',
    'vat ly': 'Vật Lý', 'vat li': 'Vật Lý', 'ly': 'Vật Lý', 'li': 'Vật Lý',
    'hoa hoc': 'Hóa Học', 'hoa': 'Hóa Học',
    'sinh hoc': 'Sinh Học', 'sinh': 'Sinh Học',
    'dia ly': 'Địa Lý', 'dia li': 'Địa Lý', 'dia': 'Địa Lý',
    'lich su': 'Lịch Sử', 'su': 'Lịch Sử',
    'gdkt pl': 'GDKT&PL', 'gdktpl': 'GDKT&PL', 'gdcd': 'GDKT&PL', 'kinh te phap luat': 'GDKT&PL', 'giao duc kinh te va phap luat': 'GDKT&PL',
    'tin hoc': 'Tin Học', 'tin': 'Tin Học',
    'cong nghe': 'Công Nghệ',
    'khtn': 'KHTN', 'khoa hoc tu nhien': 'KHTN',
    'lich su va dia ly': 'Lịch Sử & Địa Lý', 'lich su dia ly': 'Lịch Sử & Địa Lý',
    'vact': 'V-ACT', 'v act': 'V-ACT',
    'hsa': 'HSA', 'tsa': 'TSA', 'spt': 'SPT', 'hsca': 'H-SCA', 'h sca': 'H-SCA',
    'tong hop': 'Tổng hợp'
  });

  const TYPE_ALIASES = Object.assign(Object.create(null), {
    'chuyen de': 'Chuyên đề',
    'de thi': 'Đề thi', 'de thi thu': 'Đề thi', 'de minh hoa': 'Đề thi', 'de tham khao': 'Đề thi',
    'luyen de': 'Luyện đề', 'bo de': 'Luyện đề',
    'bai tap': 'Bài tập', 'trac nghiem': 'Bài tập',
    'tong on': 'Tổng ôn', 'tom tat': 'Tổng ôn',
    'on tap': 'Ôn tập', 'on nen': 'Ôn tập',
    'cong thuc': 'Công thức', 'so tay': 'Công thức',
    'tai lieu': 'Tài liệu'
  });

  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  const FALLBACK_RESOURCES = [
    { id: 'drv_1ppIPBjEmOcA_x2I3hnFxUhIl3DjEgjvf', grade: '12', subject: 'Toán', type: 'Chuyên đề', exam: 'tn-thpt', examCodes: ['tn-thpt'], title: 'Vectơ và hệ trục tọa độ trong không gian – Toán 12', desc: 'Tài liệu 320 trang gồm lý thuyết, ví dụ, bài tập và bộ đề ôn tập về vectơ trong không gian.', hot: true, featured: true, file: 'PDF · 3.4 MB', formatLabel: 'PDF', url: 'https://drive.google.com/file/d/1ppIPBjEmOcA_x2I3hnFxUhIl3DjEgjvf/view?usp=sharing', driveId: '1ppIPBjEmOcA_x2I3hnFxUhIl3DjEgjvf', slug: 'vecto-va-he-truc-toa-do-trong-khong-gian-toan-12', publishedAt: '', year: null },
    { id: 'drv_1irE6iY-ep7Bz4woZDMu7LYz0veAqyP2I', grade: '12', subject: 'Lịch Sử', type: 'Tổng ôn', exam: 'tn-thpt', examCodes: ['tn-thpt'], title: 'Tóm tắt kiến thức Lịch sử 12', desc: 'Bộ tóm tắt kiến thức theo chủ đề, phù hợp để hệ thống nhanh trước khi luyện đề.', hot: true, featured: true, file: 'PDF · 391 KB', formatLabel: 'PDF', url: 'https://drive.google.com/file/d/1irE6iY-ep7Bz4woZDMu7LYz0veAqyP2I/view?usp=sharing', driveId: '1irE6iY-ep7Bz4woZDMu7LYz0veAqyP2I', slug: 'tom-tat-kien-thuc-lich-su-12', publishedAt: '', year: null },
    { id: 'drv_1KKUtRhBoQC6jdJM2TxQmWa5OBUK5u4bB', grade: '12', subject: 'Sinh Học', type: 'Tổng ôn', exam: 'tn-thpt', examCodes: ['tn-thpt'], title: 'Tổng hợp toàn bộ kiến thức Sinh học 12', desc: 'Tài liệu tổng hợp kiến thức Sinh học 12, dùng để rà soát và củng cố trước kỳ thi.', hot: true, featured: true, file: 'PDF · 16 MB', formatLabel: 'PDF', url: 'https://drive.google.com/file/d/1KKUtRhBoQC6jdJM2TxQmWa5OBUK5u4bB/view?usp=sharing', driveId: '1KKUtRhBoQC6jdJM2TxQmWa5OBUK5u4bB', slug: 'tong-hop-toan-bo-kien-thuc-sinh-hoc-12', publishedAt: '', year: null }
  ];

  function cleanUnicode(v) {
    return String(v ?? '').normalize('NFC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m] || m;
    });
  }

  function safeHttpUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    if (!/^https?:\/\//i.test(raw)) return '';
    try {
      const u = new URL(raw);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    } catch (e) {}
    return '';
  }

  function normalizeText(value) {
    return String(value ?? '')
      .replace(/^\uFEFF/, '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function slugifyVi(value) {
    return String(value ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 90);
  }

  function shortHash(str) {
    // Deterministic FNV-1a 32-bit hash (row-order independent)
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36).slice(0, 7);
  }

  function truthy(v) {
    return ['true', '1', 'yes', 'y', 'co', 'hot', 'featured', 'x'].includes(normalizeText(v));
  }

  function parseCsv(text) {
    const src = String(text || '').replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;

    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      const next = src[i + 1];
      if (ch === '"') {
        if (quoted && next === '"') {
          cell += '"';
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (ch === ',' && !quoted) {
        row.push(cell);
        cell = '';
      } else if ((ch === '\n' || ch === '\r') && !quoted) {
        if (ch === '\r' && next === '\n') i++;
        row.push(cell);
        cell = '';
        if (row.some(v => String(v).trim() !== '')) rows.push(row);
        row = [];
      } else {
        cell += ch;
      }
    }
    if (cell !== '' || row.length) {
      row.push(cell);
      if (row.some(v => String(v).trim() !== '')) rows.push(row);
    }
    if (!rows.length) return [];

    const headers = rows[0].map(h => String(h).trim().toLowerCase());
    return rows.slice(1).map((r, idx) => {
      const obj = Object.create(null);
      obj.__row = idx + 2; // 1-based Google Sheets row number
      for (let i = 0; i < headers.length; i++) {
        const h = headers[i];
        if (h && !FORBIDDEN_KEYS.has(h)) {
          obj[h] = (r[i] || '').trim();
        }
      }
      return obj;
    });
  }

  function normalizeSubject(value) {
    const raw = cleanUnicode(value);
    if (!raw) return 'Tổng hợp';
    const key = normalizeText(raw);
    return SUBJECT_ALIASES[key] || raw;
  }

  function isKnownSubject(value) {
    const raw = cleanUnicode(value);
    if (!raw) return false;
    const norm = normalizeSubject(raw);
    if (SUBJECTS.some(s => s.name === norm) || EXTRA_SUBJECT_META.some(s => s.name === norm)) return true;
    return ['V-ACT', 'HSA', 'TSA', 'SPT', 'H-SCA', 'Tổng hợp'].includes(norm);
  }

  function subjectInfo(subjectName) {
    const normalized = normalizeSubject(subjectName);
    const found = SUBJECTS.find(s => s.name === normalized) || EXTRA_SUBJECT_META.find(s => s.name === normalized);
    if (found) return { ...found, icon: ICONS[found.iconKey] || ICONS.file };
    if (['V-ACT', 'HSA', 'TSA', 'SPT', 'H-SCA'].includes(normalized)) {
      const exam = EXAMS.find(e => e.short === normalized);
      return { name: normalized, subtitle: exam ? exam.org : 'Luyện thi', tone: exam ? exam.tone : 'violet', icon: ICONS.exam };
    }
    return { name: normalized || 'Tổng hợp', subtitle: 'Tài liệu THPT', tone: 'blue', icon: ICONS.file };
  }

  function normalizeExamCode(value) {
    const n = normalizeText(value);
    if (!n) return '';
    // Never cross-merge generic "dgnl" into a specific exam (V-ACT vs HSA vs SPT vs H-SCA)
    if (['tn thpt', 'tn', 'thptqg', 'tot nghiep', 'tot nghiep thpt', 'thi tot nghiep'].includes(n) || n.includes('tot nghiep thpt')) return 'tn-thpt';
    if (['v act', 'vact', 'v act 2026', 'v act 2027'].includes(n) || n.includes('v act') || n.includes('vact') || n.includes('dgnl dhqg hcm') || n.includes('dhqg hcm')) return 'v-act';
    if (n === 'hsa' || n.includes(' hsa ') || n.startsWith('hsa ') || n.endsWith(' hsa') || n.includes('dgnl dhqg hn') || n.includes('dhqg hn') || n.includes('dhqg ha noi')) return 'hsa';
    if (n === 'tsa' || n === 'dgtd' || n.includes(' tsa ') || n.startsWith('tsa ') || n.endsWith(' tsa') || n.includes('danh gia tu duy') || n.includes('bach khoa ha noi')) return 'tsa';
    if (n === 'spt' || n.includes('dgnl spt') || n.includes(' spt ') || n.includes('su pham ha noi') || n.includes('dai hoc su pham ha noi')) return 'spt';
    if (n === 'hsca' || n === 'h sca' || n.includes('hsca') || n.includes('h sca') || n.includes('dgnl chuyen biet') || n.includes('su pham tphcm') || n.includes('su pham thanh pho ho chi minh')) return 'hsca';
    return '';
  }

  function extractExamCodes(row) {
    const raw = [row.exam, row.examname, row.examtype, row.kythi, row['kỳ thi'], row['ki thi']].filter(Boolean).join(',');
    const explicit = raw.split(/[,;|/]+/).map(normalizeExamCode).filter(Boolean);
    if (explicit.length) return [...new Set(explicit)];

    const fallback = [row.subject, row.title, row.tags]
      .filter(Boolean)
      .map(normalizeExamCode)
      .filter(Boolean);
    return [...new Set(fallback)];
  }

  function normalizeGrade(rawGrade, title, examCodes) {
    const cleaned = String(rawGrade || '').trim();
    const numMatch = cleaned.match(/\b(1[0-2]|[6-9])\b/);
    if (numMatch) return numMatch[1];

    // Reliable inference from title only when explicitly written (e.g. "Toán 12", "Lớp 11")
    const titleNorm = normalizeText(title || '');
    const titleMatch = titleNorm.match(/\b(?:lop|toan|van|anh|ly|li|hoa|sinh|su|dia|tin)\s*(1[0-2]|[6-9])\b/);
    if (titleMatch) return titleMatch[1];

    // Reliable inference for university/high-school graduation exams -> grade 12
    if (Array.isArray(examCodes) && examCodes.length) return '12';
    return cleaned || '12';
  }

  function normalizeType(rawType, title) {
    const cleaned = cleanUnicode(rawType);
    if (cleaned) {
      const k = normalizeText(cleaned);
      return TYPE_ALIASES[k] || cleaned;
    }
    const nt = normalizeText(title || '');
    if (/\b(de thi|de khao sat|de kscl|de minh hoa|de tham khao|bo de|de thuc chien)\b/.test(nt)) return 'Đề thi';
    if (/\b(luyen de)\b/.test(nt)) return 'Luyện đề';
    if (/\b(chuyen de)\b/.test(nt)) return 'Chuyên đề';
    if (/\b(tong on|tom tat)\b/.test(nt)) return 'Tổng ôn';
    if (/\b(cong thuc|so tay)\b/.test(nt)) return 'Công thức';
    if (/\b(bai tap|cau hoi|trac nghiem)\b/.test(nt)) return 'Bài tập';
    return 'Tài liệu';
  }

  function parseValidDate(raw) {
    const s = String(raw || '').trim();
    if (!s) return { iso: '', ts: 0 };
    // Support DD/MM/YYYY or DD-MM-YYYY (common in Vietnamese Google Sheets)
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})$/);
    if (dmy) {
      const d = Number(dmy[1]), m = Number(dmy[2]), y = Number(dmy[3]);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        const dt = new Date(Date.UTC(y, m - 1, d));
        if (!Number.isNaN(dt.getTime()) && dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) {
          return { iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, ts: dt.getTime() };
        }
      }
      return { iso: '', ts: 0 };
    }
    // Strict calendar check for ISO YYYY-MM-DD (prevent JS rollover like 2026-02-31 -> Mar 3)
    const ymd = s.match(/^(20\d{2})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:$|T|\s)/);
    if (ymd) {
      const y = Number(ymd[1]), m = Number(ymd[2]), d = Number(ymd[3]);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        const dt = new Date(Date.UTC(y, m - 1, d));
        if (!Number.isNaN(dt.getTime()) && dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) {
          return { iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, ts: dt.getTime() };
        }
      }
      return { iso: '', ts: 0 };
    }
    const parsed = Date.parse(s);
    if (!Number.isNaN(parsed)) {
      const dt = new Date(parsed);
      return { iso: dt.toISOString().slice(0, 10), ts: parsed };
    }
    return { iso: '', ts: 0 };
  }

  function extractYear(rawYear, publishedIso, title) {
    const explicit = String(rawYear || '').match(/\b(20[1-3]\d)\b/);
    if (explicit) return Number(explicit[1]);
    if (publishedIso) {
      const py = publishedIso.match(/^(20[1-3]\d)/);
      if (py) return Number(py[1]);
    }
    const ty = String(title || '').match(/\b(202[0-9]|2030)\b/);
    return ty ? Number(ty[1]) : null;
  }

  function driveIdFromUrl(url) {
    const m = String(url || '').match(/\/d\/([a-zA-Z0-9_-]+)/) || String(url || '').match(/[?&]id=([a-zA-Z0-9_-]+)/);
    return m ? m[1] : '';
  }

  function isGoogleDocsUrl(url) {
    return /^https?:\/\/docs\.google\.com\/document\/d\//i.test(String(url || ''));
  }

  function isGoogleDriveFileUrl(url) {
    return /^https?:\/\/drive\.google\.com\/(file\/d\/|open\?|uc\?)/i.test(String(url || ''));
  }

  function isDirectPdfUrl(url) {
    const raw = String(url || '').trim();
    if (!raw || isGoogleDriveFileUrl(raw) || isGoogleDocsUrl(raw)) return false;
    try {
      const u = new URL(raw);
      return /\.pdf$/i.test(u.pathname);
    } catch (e) {
      return /\.pdf(\?|#|$)/i.test(raw);
    }
  }

  function detectSourceType(r) {
    const safe = safeHttpUrl(r?.url || r?.fileUrl || '');
    const id = r?.driveId || driveIdFromUrl(safe);
    if (!safe && !id) return 'none';
    if (isGoogleDocsUrl(safe)) return 'google-docs';
    if (isGoogleDriveFileUrl(safe) || (!safe && id)) return 'google-drive';
    if (isDirectPdfUrl(safe)) return 'direct-pdf';
    return 'external';
  }

  function computeStableId(r, driveId, rawUrl, baseSlug) {
    const explicit = cleanUnicode(r.id);
    if (explicit) return explicit;
    if (driveId) return isGoogleDocsUrl(rawUrl) ? `gdoc_${driveId}` : `drv_${driveId}`;
    if (rawUrl) return `url_${shortHash(rawUrl)}`;
    return `doc_${shortHash(baseSlug || r.title)}`;
  }

  function formatPublishedDate(raw) {
    const parsed = parseValidDate(raw);
    if (!parsed.iso) return '';
    try {
      return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(parsed.ts));
    } catch (e) {
      return parsed.iso;
    }
  }

  function docViewUrl(r) {
    const safe = safeHttpUrl(r.url || r.fileUrl || '');
    if (safe) return safe;
    return r.driveId ? `https://drive.google.com/file/d/${encodeURIComponent(r.driveId)}/view` : '';
  }

  function docDownloadUrl(r) {
    const safe = safeHttpUrl(r.url || r.fileUrl || '');
    const id = r.driveId || driveIdFromUrl(safe);
    if (isGoogleDocsUrl(safe)) return safe;
    if (id && (!safe || isGoogleDriveFileUrl(safe))) {
      return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
    }
    return safe;
  }

  function docPreviewEmbedUrl(r) {
    if (r.formatLabel && !['PDF', 'Google Docs'].includes(r.formatLabel)) return '';
    const safe = safeHttpUrl(r.url || r.fileUrl || '');
    const id = r.driveId || driveIdFromUrl(safe);
    if (!id) return '';
    if (isGoogleDocsUrl(safe)) return `https://docs.google.com/document/d/${encodeURIComponent(id)}/preview`;
    if (isGoogleDriveFileUrl(safe)) return `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`;
    return '';
  }

  function cleanDescription(desc, fallbackMeta) {
    const raw = cleanUnicode(desc).replace(/^[\-•–]+\s*/, '').trim();
    if (raw) return raw;
    if (fallbackMeta) {
      const parts = [];
      if (fallbackMeta.type) parts.push(fallbackMeta.type);
      if (fallbackMeta.subject && fallbackMeta.subject !== 'Tổng hợp') parts.push(`môn ${fallbackMeta.subject}`);
      if (fallbackMeta.grade) parts.push(`lớp ${fallbackMeta.grade}`);
      return parts.length
        ? `Tài liệu ${parts.join(' ')} miễn phí trên HDT Study.`
        : 'Tài liệu ôn tập miễn phí trên HDT Study.';
    }
    return 'Tài liệu ôn tập miễn phí trên HDT Study.';
  }

  function documentFormat(fileSize, url) {
    if (isGoogleDocsUrl(url)) return 'Google Docs';
    const label = cleanUnicode(fileSize).match(/^(PDF|DOCX?|PPTX?|XLSX?|ZIP|RAR|7Z)(?:\s*·|$)/i);
    return label ? label[1].toUpperCase() : 'PDF';
  }

  function formatFileBadge(fileSize, url) {
    const raw = cleanUnicode(fileSize);
    const isDocs = isGoogleDocsUrl(url);
    if (!raw || /^0(\.0+)?\s*(mb|kb|b)$/i.test(raw) || /^pdf$/i.test(raw)) {
      return isDocs ? 'Google Docs' : 'PDF';
    }
    if (/^(PDF|DOCX?|PPTX?|XLSX?|ZIP|RAR|7Z)\s*·/i.test(raw) || /pdf|doc/i.test(raw)) return raw;
    return `${isDocs ? 'Docs' : 'PDF'} · ${raw}`;
  }

  function normalizeSheetRowsWithReport(rows) {
    const data = [];
    const warnings = [];
    const usedSlugs = new Set();

    (rows || []).forEach((r, i) => {
      try {
        if (!r || typeof r !== 'object') return;
        const rowNum = r.__row || (i + 2);
        const title = cleanUnicode(r.title);
        if (!title) {
          warnings.push({ row: rowNum, code: 'MISSING_TITLE', message: 'Thiếu tiêu đề — dòng bị bỏ qua.' });
          return;
        }

        const rawUrlInput = String(r.fileurl || r.url || '').trim();
        const rawUrl = safeHttpUrl(rawUrlInput);
        if (rawUrlInput && !rawUrl) {
          warnings.push({ row: rowNum, code: 'UNSAFE_URL', title, message: `URL không an toàn hoặc sai định dạng: ${rawUrlInput.slice(0, 60)}` });
        }

        const examCodes = extractExamCodes(r);
        const subject = normalizeSubject(r.subject);
        const grade = normalizeGrade(r.grade, title, examCodes);
        const type = normalizeType(r.type || r.category, title);
        const driveId = cleanUnicode(r.driveid) || driveIdFromUrl(rawUrl);
        const tags = cleanUnicode(r.tags || r.keywords || r.tukhoa || r['từ khóa']);
        const info = subjectInfo(subject);
        const pub = parseValidDate(r.publishedat || r.date || r.ngaydang);
        const year = extractYear(r.year || r.nam, pub.iso, title);

        // Preserve existing slugs 100%; handle collisions deterministically using stable hash (never row index)
        const baseSlug = r.slug ? slugifyVi(r.slug) : slugifyVi(title);
        let finalSlug = baseSlug || `tai-lieu-${shortHash(rawUrl || title)}`;
        if (usedSlugs.has(finalSlug)) {
          const suffix = shortHash(driveId || rawUrl || `${title}-${rowNum}`);
          let candidate = `${finalSlug.slice(0, 80)}-${suffix}`;
          let seq = 2;
          while (usedSlugs.has(candidate)) {
            candidate = `${finalSlug.slice(0, 76)}-${suffix}-${seq++}`;
          }
          finalSlug = candidate;
          warnings.push({ row: rowNum, code: 'DUPLICATE_SLUG', title, message: `Slug trùng "${baseSlug}" → tự đổi thành "${finalSlug}".` });
        }
        usedSlugs.add(finalSlug);

        const sourceId = computeStableId(r, driveId, rawUrl, finalSlug);

        data.push({
          id: sourceId,
          sourceId,
          sheetRow: rowNum,
          title,
          grade,
          subject,
          rawSubject: cleanUnicode(r.subject),
          type,
          rawType: cleanUnicode(r.type || r.category),
          desc: cleanDescription(r.desc || r.description, { subject, grade, type }),
          hasCustomDesc: Boolean(cleanUnicode(r.desc || r.description)),
          exam: examCodes.join(','),
          rawExam: cleanUnicode(r.exam || r.examtype || r.kythi),
          examCodes,
          tags,
          keywords: tags,
          hot: truthy(r.hot),
          featured: truthy(r.featured),
          file: formatFileBadge(r.filesize || r.file, rawUrl),
          fileSizeRaw: cleanUnicode(r.filesize || r.file),
          formatLabel: documentFormat(r.filesize || r.file, rawUrl),
          url: rawUrl,
          rawUrlInput,
          driveId,
          slug: finalSlug,
          publishedAt: pub.iso,
          publishedTs: pub.ts,
          year,
          tone: info.tone,
          icon: info.icon
        });
      } catch (rowErr) {
        warnings.push({ row: (r && r.__row) || (i + 2), code: 'ROW_ERROR', message: rowErr.message || 'Lỗi xử lý dòng CSV' });
      }
    });

    // Guarantee 100% unique doc.id (even when sheet has duplicate Drive links) without depending on row order
    const sourceIdCounts = new Map();
    data.forEach(d => sourceIdCounts.set(d.sourceId, (sourceIdCounts.get(d.sourceId) || 0) + 1));
    const usedIds = new Set();
    data.forEach(d => {
      let uid = d.sourceId;
      if ((sourceIdCounts.get(d.sourceId) || 0) > 1) {
        uid = `${d.sourceId}_${shortHash(d.slug || d.title)}`;
      }
      if (usedIds.has(uid)) {
        let seq = 2;
        while (usedIds.has(`${uid}_${seq}`)) seq++;
        uid = `${uid}_${seq}`;
      }
      d.id = uid;
      usedIds.add(uid);
    });

    return { data, warnings };
  }

  function normalizeSheetRows(rows) {
    return normalizeSheetRowsWithReport(rows).data;
  }

  // Smart Content Sorting (shared across Homepage, Library & Search)
  function sortDocuments(list, mode, hasQuery) {
    const arr = Array.isArray(list) ? [...list] : [];
    const m = mode || 'default';

    if (m === 'latest') {
      // Real publishedTs desc -> real year desc -> newer bottom sheet row order (honest fallback)
      return arr.sort((a, b) =>
        (b.publishedTs || 0) - (a.publishedTs || 0) ||
        (b.year || 0) - (a.year || 0) ||
        (b.sheetRow || 0) - (a.sheetRow || 0)
      );
    }
    if (m === 'year') {
      return arr.sort((a, b) =>
        (b.year || 0) - (a.year || 0) ||
        (b.publishedTs || 0) - (a.publishedTs || 0) ||
        Number(b.hot) - Number(a.hot) ||
        String(a.title).localeCompare(String(b.title), 'vi')
      );
    }
    if (m === 'az') {
      return arr.sort((a, b) => String(a.title).localeCompare(String(b.title), 'vi'));
    }
    if (m === 'za') {
      return arr.sort((a, b) => String(b.title).localeCompare(String(a.title), 'vi'));
    }
    if (m === 'relevance' && hasQuery) {
      return arr; // Preserve HDTSearch relevance ranking
    }
    return arr.sort((a, b) =>
      Number(b.featured) - Number(a.featured) ||
      Number(b.hot) - Number(a.hot) ||
      (b.publishedTs || 0) - (a.publishedTs || 0) ||
      String(a.title).localeCompare(String(b.title), 'vi')
    );
  }

  // Resilient Cache & Sync (Schema versioned + TTL + Stale Fallback + Timeout + Bounded Retry)
  function readCacheFrom(storage, key, maxAgeMs) {
    try {
      if (!storage) return null;
      const raw = storage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== CACHE_SCHEMA_VERSION || !Array.isArray(parsed.data) || !parsed.data.length) {
        storage.removeItem(key);
        return null;
      }
      if (maxAgeMs && (Date.now() - Number(parsed.ts || 0) > maxAgeMs)) return null;
      return parsed;
    } catch (e) {
      try { storage && storage.removeItem(key); } catch (err) {}
      return null;
    }
  }

  function writeCacheTo(storage, key, data, feedUrl) {
    if (!Array.isArray(data) || !data.length) return; // Never overwrite good cache with empty data
    try {
      if (!storage) return;
      storage.setItem(key, JSON.stringify({
        version: CACHE_SCHEMA_VERSION,
        ts: Date.now(),
        sourceUrl: feedUrl || '',
        data
      }));
    } catch (e) {}
  }

  function invalidateCache() {
    try { global.sessionStorage?.removeItem(CACHE_KEY); } catch (e) {}
  }

  async function fetchWithTimeout(url, timeoutMs) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        signal: controller ? controller.signal : undefined
      });
      return res;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  let inflightFetch = null;

  async function fetchDocuments(options) {
    const force = Boolean(options && options.force);
    const feedUrl = (typeof GOOGLE_SHEET_CSV_URL === 'string' && GOOGLE_SHEET_CSV_URL.trim())
      ? GOOGLE_SHEET_CSV_URL.trim()
      : (typeof global.GOOGLE_SHEET_CSV_URL === 'string' ? global.GOOGLE_SHEET_CSV_URL.trim() : '');

    if (force) {
      invalidateCache();
    } else {
      const cached = readCacheFrom(global.sessionStorage, CACHE_KEY, CACHE_TTL_MS);
      if (cached && (!feedUrl || cached.sourceUrl === feedUrl)) {
        return { data: cached.data, source: 'cache', syncedAt: cached.ts };
      }
      if (inflightFetch) return inflightFetch;
    }

    if (!feedUrl) {
      return {
        data: FALLBACK_RESOURCES.map(r => ({ ...r, tone: subjectInfo(r.subject).tone, icon: subjectInfo(r.subject).icon })),
        source: 'fallback',
        error: 'Thiếu GOOGLE_SHEET_CSV_URL'
      };
    }

    const runner = (async () => {
      let lastErr = null;
      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
          const sep = feedUrl.includes('?') ? '&' : '?';
          const url = force ? `${feedUrl}${sep}_sync=${Date.now()}` : feedUrl;
          const res = await fetchWithTimeout(url, FETCH_TIMEOUT_MS);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const text = await res.text();
          if (/^\s*<!doctype html|^\s*<html/i.test(text)) {
            throw new Error('Google Sheets trả về HTML thay vì CSV');
          }
          const { data, warnings } = normalizeSheetRowsWithReport(parseCsv(text));
          if (!data.length) throw new Error('Không có tài liệu hợp lệ trong Google Sheets');

          writeCacheTo(global.sessionStorage, CACHE_KEY, data, feedUrl);
          writeCacheTo(global.localStorage, STALE_KEY, data, feedUrl);
          return { data, source: 'live', warnings, syncedAt: Date.now() };
        } catch (err) {
          lastErr = err;
          if (attempt < MAX_RETRIES) {
            await new Promise(r => setTimeout(r, 600));
          }
        }
      }

      console.warn('HDT Study: không tải được Google Sheets.', lastErr);
      // Graceful fallback to last valid stale cache before falling back to 3 static docs
      const stale = readCacheFrom(global.sessionStorage, CACHE_KEY, 0) || readCacheFrom(global.localStorage, STALE_KEY, 0);
      if (stale && stale.data.length) {
        return { data: stale.data, source: 'stale-cache', syncedAt: stale.ts, error: lastErr?.message || 'Lỗi kết nối' };
      }
      return {
        data: FALLBACK_RESOURCES.map(r => ({ ...r, tone: subjectInfo(r.subject).tone, icon: subjectInfo(r.subject).icon })),
        source: 'fallback',
        error: lastErr?.message || 'Lỗi kết nối'
      };
    })().finally(() => {
      inflightFetch = null;
    });

    if (!force) inflightFetch = runner;
    return runner;
  }

  function detailUrlFor(doc) {
    return `/tai-lieu/${encodeURIComponent(doc.slug || slugifyVi(doc.title))}`;
  }

  function subjectLandingUrl(subjectName) {
    const normalized = normalizeSubject(subjectName);
    const found = SUBJECTS.find(s => s.name === normalized);
    if (found) return `/hoc-lieu/${slugifyVi(found.name)}`;
    return `/danh-muc.html?subject=${encodeURIComponent(normalized || '')}`;
  }

  function examLandingUrl(examCode) {
    const code = normalizeExamCode(examCode) || slugifyVi(examCode || '');
    if (code && EXAM_MAP[code]) return `/hoc-lieu/${encodeURIComponent(code)}`;
    return '/ky-thi.html';
  }

  function renderDocumentCard(r, opts) {
    const o = opts || {};
    const info = subjectInfo(r.subject);
    const tone = r.tone || info.tone;
    const icon = r.icon || info.icon;
    const hasUrl = Boolean(r.url || r.driveId);
    const detailUrl = detailUrlFor(r);
    const dlUrl = hasUrl ? docDownloadUrl(r) : '';
    const primaryExam = (r.examCodes && r.examCodes[0] && EXAM_MAP[r.examCodes[0]]) ? EXAM_MAP[r.examCodes[0]].short : '';
    const showQuickOpen = Boolean(o.useModalOnIndex);
    const hl = (o.query && global.HDTSearch && typeof global.HDTSearch.highlight === 'function')
      ? (txt => global.HDTSearch.highlight(txt, o.query))
      : escapeHtml;
    const slug = r.slug || slugifyVi(r.title);
    const saved = Boolean(global.HDTLibrary && global.HDTLibrary.isBookmarked(slug));
    const bmIco = saved
      ? `<svg class="ui-icon is-filled" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v16l-6-3.8-6 3.8v-16Z"/></svg>`
      : `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v16l-6-3.8-6 3.8v-16Z"/></svg>`;

    return `
      <article class="doc-card resource-card tone-${escapeHtml(tone)}" data-doc-id="${escapeHtml(r.id)}" data-detail-url="${escapeHtml(detailUrl)}">
        <div class="doc-card-head">
          <div class="doc-card-subject">
            <span class="doc-subject-ico" aria-hidden="true">${icon}</span>
            <span class="doc-subject-name">${hl(r.subject)}</span>
            ${r.grade ? `<span class="doc-grade-tag">Lớp ${escapeHtml(r.grade)}</span>` : ''}
          </div>
          <div class="doc-card-flags">
            ${r.hot ? `<span class="badge badge-hot"><span class="badge-dot" aria-hidden="true"></span>HOT</span>` : ''}
            ${r.featured ? `<span class="badge badge-featured">Nổi bật</span>` : ''}
          </div>
        </div>
        <div class="doc-card-body">
          <h3 class="doc-card-title">
            <a class="doc-title-link" href="${escapeHtml(detailUrl)}">${hl(r.title)}</a>
          </h3>
          <p class="doc-card-desc">${hl(r.desc)}</p>
          <div class="doc-card-meta">
            <span class="meta-chip">${hl(r.type)}</span>
            ${primaryExam ? `<span class="meta-chip meta-chip-exam">${escapeHtml(primaryExam)}</span>` : ''}
            <span class="meta-chip meta-chip-file">${escapeHtml(r.file || 'PDF')}</span>
          </div>
        </div>
        <div class="doc-card-foot">
          ${showQuickOpen
            ? `<a class="doc-cta resource-detail-btn" href="${escapeHtml(detailUrl)}" data-doc-id="${escapeHtml(r.id)}">Xem tài liệu <span class="cta-arrow" aria-hidden="true">→</span></a>`
            : `<a class="doc-cta" href="${escapeHtml(detailUrl)}">Xem tài liệu <span class="cta-arrow" aria-hidden="true">→</span></a>`
          }
          <div class="doc-foot-actions">
            <button class="doc-bm-btn${saved ? ' is-saved' : ''}" type="button" data-stop-card="true"
              data-bookmark-slug="${escapeHtml(slug)}"
              data-bookmark-id="${escapeHtml(r.id)}"
              data-bookmark-title="${escapeHtml(r.title)}"
              data-bookmark-subject="${escapeHtml(r.subject)}"
              data-bookmark-grade="${escapeHtml(r.grade)}"
              data-bookmark-type="${escapeHtml(r.type)}"
              data-bookmark-exam="${escapeHtml(r.exam || '')}"
              data-bookmark-file="${escapeHtml(r.file || 'PDF')}"
              aria-pressed="${saved ? 'true' : 'false'}"
              aria-label="${saved ? 'Bỏ lưu' : 'Lưu'} ${escapeHtml(r.title)}"
              title="${saved ? 'Đã lưu — bấm để bỏ lưu' : 'Lưu vào Tài liệu của tôi'}">
              <span class="bm-ico">${bmIco}</span>
            </button>
            ${hasUrl
              ? `<a class="doc-dl-btn" href="${escapeHtml(dlUrl)}" target="_blank" rel="noopener noreferrer" data-stop-card="true" data-hdt-donate-ignore="true" title="Tải ${escapeHtml(r.title)}">
                  <svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg>
                  <span>Tải</span>
                </a>`
              : `<span class="doc-muted-status">Sắp cập nhật</span>`
            }
          </div>
        </div>
      </article>`;
  }

  function renderSkeletonCards(count) {
    const n = count || 6;
    let html = '';
    for (let i = 0; i < n; i++) {
      html += `
        <div class="doc-card skeleton-card" aria-hidden="true">
          <div class="skel-row"><span class="skel skel-ico"></span><span class="skel skel-pill"></span></div>
          <div class="skel skel-title"></div>
          <div class="skel skel-title short"></div>
          <div class="skel skel-line"></div>
          <div class="skel skel-line short"></div>
          <div class="skel-foot"><span class="skel skel-btn"></span><span class="skel skel-chip"></span></div>
        </div>`;
    }
    return html;
  }

  let toastTimer = null;
  function toast(message) {
    if (typeof document === 'undefined') return;
    let el = document.getElementById('hdtToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'hdtToast';
      el.className = 'hdt-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2400);
  }

  const THEME_ICONS = {
    light: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>`,
    dark: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 14.4A8.5 8.5 0 1 1 9.6 3.8a6.8 6.8 0 0 0 10.6 10.6Z"/></svg>`,
    system: `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/></svg>`
  };
  const THEME_LABELS = { light: 'Giao diện sáng', dark: 'Giao diện tối', system: 'Theo hệ thống' };

  // =========================================================================
  // UPGRADE 05: CENTRALIZED GROWTH CONFIG & PRIVACY-FRIENDLY ANALYTICS LAYER
  // Public-only config (ZERO secrets, ZERO admin URLs, ZERO unverified claims)
  // =========================================================================
  const GROWTH = Object.freeze({
    contact: Object.freeze({
      zaloUrl: 'https://zalo.me/0976366683',
      zaloDisplay: '0976 366 683',
      zaloLabel: 'Zalo HDT · 0976 366 683'
    }),
    community: Object.freeze({
      facebook: Object.freeze({
        id: 'facebook',
        platform: 'facebook',
        name: 'Nhóm Facebook HDT Study',
        shortName: 'Facebook HDT',
        desc: 'Cập nhật học liệu mới, trao đổi bài tập và kinh nghiệm ôn thi THPT.',
        cta: 'Tham gia nhóm',
        url: 'https://www.facebook.com/groups/331305393251199'
      }),
      zaloGroups: Object.freeze([
        Object.freeze({
          id: 'zalo-1',
          platform: 'zalo',
          name: 'Zalo nhóm 1',
          desc: 'Cập nhật tài liệu THPT & trao đổi học tập mỗi ngày.',
          cta: 'Tham gia',
          url: 'https://zalo.me/g/7jdcjijj9xu4zob31bhw'
        }),
        Object.freeze({
          id: 'zalo-2',
          platform: 'zalo',
          name: 'Zalo nhóm 2',
          desc: 'Chia sẻ chuyên đề, đề thi thử và hỏi đáp nhanh.',
          cta: 'Tham gia',
          url: 'https://zalo.me/g/wpgzfn8et5v3edbfflyv'
        }),
        Object.freeze({
          id: 'zalo-3',
          platform: 'zalo',
          name: 'Zalo nhóm 3',
          desc: 'Nhóm học sinh ôn thi THPT, ĐGNL và ĐGTD.',
          cta: 'Tham gia',
          url: 'https://zalo.me/g/xkpm35zwmgeggxhoey6x'
        }),
        Object.freeze({
          id: 'zalo-4',
          platform: 'zalo',
          name: 'Zalo nhóm 4',
          desc: 'Cập nhật bộ đề mới và tài liệu tổng ôn theo môn.',
          cta: 'Tham gia',
          url: 'https://zalo.me/g/cqqls91bdtvwdmtu16zk'
        }),
        Object.freeze({
          id: 'zalo-5',
          platform: 'zalo',
          name: 'Zalo nhóm 5',
          desc: 'Kết nối bạn học, chia sẻ mẹo ôn thi và tài liệu miễn phí.',
          cta: 'Tham gia',
          url: 'https://zalo.me/g/95id2c21xnnp9cwwth8z'
        }),
        Object.freeze({
          id: 'zalo-6',
          platform: 'zalo',
          name: 'Zalo 6',
          desc: 'Cập nhật tài liệu mới, đề thi thử và trao đổi bài tập nhanh.',
          cta: 'Tham gia',
          url: 'https://zalo.me/g/ldsfemgkdi7k7yawa82m',
          primary: true
        })
      ]),
      primaryZaloGroupId: 'zalo-6'
    }),
    donate: Object.freeze({
      qrAsset: 'donate-qr.png',
      qrDownloadName: 'HDT-Study-donate-QR.png',
      isStaticQr: true,
      ethicalMessage: 'Học liệu luôn miễn phí. Mọi sự ủng hộ đều hoàn toàn tự nguyện.',
      purpose: 'Mỗi đóng góp tự nguyện giúp HDT Study duy trì hạ tầng lưu trữ ổn định và tiếp tục sưu tầm, phân loại tài liệu ôn thi miễn phí cho học sinh Việt Nam.',
      // Leave bankInfo empty until explicitly verified by project owner (UI hides empty fields automatically)
      bankInfo: Object.freeze({
        bankName: '',
        accountNumber: '',
        accountHolder: ''
      }),
      suggestedAmounts: Object.freeze([
        Object.freeze({ id: '10k', label: '10.000đ', note: 'Ung ho HDT Study 10k' }),
        Object.freeze({ id: '20k', label: '20.000đ', note: 'Ung ho HDT Study 20k' }),
        Object.freeze({ id: '50k', label: '50.000đ', note: 'Ung ho HDT Study 50k' }),
        Object.freeze({ id: 'custom', label: 'Tùy tâm', note: 'Ung ho HDT Study' })
      ])
    }),
    course: Object.freeze({
      badge: 'ĐỒNG HÀNH ÔN THI',
      title: 'Khóa học THPTQG HDT',
      tagline: 'Lộ trình rõ ràng, học đúng trọng tâm theo mục tiêu điểm số.',
      summary: 'Bên cạnh thư viện học liệu miễn phí, HDT có cung cấp các khóa học ôn thi THPTQG. Bạn có thể nhắn Zalo để hỏi chi tiết lộ trình, nội dung và học phí trước khi quyết định.',
      highlights: Object.freeze([
        'Định hướng rõ lộ trình ôn tập theo năng lực và mục tiêu hiện tại',
        'Học đúng trọng tâm chương trình mới, kết hợp hệ thống luyện đề',
        'Trao đổi trực tiếp về nội dung và học phí qua Zalo trước khi đăng ký'
      ]),
      verifiedSubjectCourses: Object.freeze([]),
      ctaLabel: 'Nhận tư vấn khóa học'
    }),
    supportTopics: Object.freeze([
      Object.freeze({
        id: 'request',
        label: 'Yêu cầu tài liệu mới',
        short: 'Đề xuất tài liệu',
        desc: 'Đề xuất môn học, chuyên đề hoặc bộ đề bạn đang cần tìm thêm.',
        event: 'resource_request_click',
        placeholder: 'Ví dụ: Mình cần thêm đề thi thử Hóa Học 12 hoặc chuyên đề hàm số...'
      }),
      Object.freeze({
        id: 'broken',
        label: 'Báo link tải bị lỗi',
        short: 'Báo link lỗi',
        desc: 'Tệp không mở được, yêu cầu quyền truy cập hoặc bị thiếu trang.',
        event: 'report_broken_link',
        placeholder: 'Mô tả nhanh lỗi gặp phải (không tải được, báo cần quyền truy cập, mờ trang...)'
      }),
      Object.freeze({
        id: 'wrong-info',
        label: 'Báo sai thông tin tài liệu',
        short: 'Sai thông tin',
        desc: 'Nhầm môn học, nhầm khối lớp, sai kỳ thi hoặc tiêu đề chưa chính xác.',
        event: 'feedback_click',
        placeholder: 'Ghi rõ thông tin cần điều chỉnh (môn, lớp, kỳ thi, dạng tài liệu...)'
      }),
      Object.freeze({
        id: 'website',
        label: 'Góp ý cải thiện website',
        short: 'Góp ý web',
        desc: 'Đề xuất tính năng mới hoặc báo lỗi hiển thị trên điện thoại / máy tính.',
        event: 'feedback_click',
        placeholder: 'Chia sẻ trải nghiệm hoặc điều bạn muốn HDT Study cải thiện...'
      }),
      Object.freeze({
        id: 'course',
        label: 'Tư vấn khóa học THPTQG',
        short: 'Tư vấn khóa học',
        desc: 'Hỏi về lộ trình ôn tập, nội dung chương trình và học phí khóa học THPTQG HDT.',
        event: 'course_consult_click',
        placeholder: 'Ví dụ: Mình học lớp 12, muốn tìm hiểu lộ trình ôn thi THPTQG môn Toán / Vật Lý...'
      }),
      Object.freeze({
        id: 'copyright',
        label: 'Liên hệ bản quyền',
        short: 'Bản quyền',
        desc: 'Trao đổi về quyền tác giả, trích dẫn nguồn hoặc phối hợp học liệu.',
        event: 'copyright_contact_click',
        placeholder: 'Vui lòng nêu rõ tên tài liệu, đường dẫn và thông tin xác minh bản quyền...'
      }),
      Object.freeze({
        id: 'takedown',
        label: 'Yêu cầu gỡ tài liệu',
        short: 'Gỡ tài liệu',
        desc: 'Chủ sở hữu nội dung gửi yêu cầu gỡ tài liệu kèm đường dẫn cần xử lý.',
        event: 'copyright_contact_click',
        placeholder: 'Cung cấp URL tài liệu trên HDT Study và thông tin chứng minh quyền sở hữu...'
      })
    ]),
    features: Object.freeze({
      donateModal: true,
      floatingDock: true,
      communityHub: true,
      courseShowcase: true,
      contextualCta: true,
      postDownloadBar: true,
      retentionSuggestions: true
    }),
    analytics: Object.freeze({
      enabled: true,
      transport: 'noop', // Safe no-op until owner configures an approved analytics backend
      allowedEvents: Object.freeze([
        'document_view',
        'document_download_click',
        'document_share',
        'document_save',
        'community_click',
        'donate_open',
        'donate_qr_view',
        'donate_qr_download',
        'course_consult_click',
        'feedback_click',
        'resource_request_click',
        'report_broken_link',
        'copyright_contact_click'
      ])
    })
  });

  const ANALYTICS_FORBIDDEN_KEY_RE = /(token|secret|pass|bank|account|email|phone|sdt|message|note|content|admin|cred|cookie)/i;
  const recentAnalyticsEvents = [];
  let customAnalyticsHandler = null;

  function setAnalyticsHandler(fn) {
    customAnalyticsHandler = typeof fn === 'function' ? fn : null;
  }

  function track(eventName, meta) {
    if (!GROWTH.analytics.enabled) return false;
    const name = String(eventName || '').trim();
    if (!GROWTH.analytics.allowedEvents.includes(name)) return false;

    const safeMeta = {};
    if (meta && typeof meta === 'object') {
      Object.keys(meta).slice(0, 8).forEach(k => {
        if (ANALYTICS_FORBIDDEN_KEY_RE.test(k)) return;
        const v = meta[k];
        if (typeof v === 'string') safeMeta[k] = cleanUnicode(v).slice(0, 80);
        else if (typeof v === 'number' || typeof v === 'boolean') safeMeta[k] = v;
      });
    }

    const payload = {
      event: name,
      meta: safeMeta,
      page: (global.location && global.location.pathname) ? String(global.location.pathname).slice(0, 60) : '',
      ts: Date.now(),
      transport: customAnalyticsHandler ? 'custom' : 'noop'
    };

    recentAnalyticsEvents.push(payload);
    if (recentAnalyticsEvents.length > 30) recentAnalyticsEvents.shift();

    if (customAnalyticsHandler) {
      try { customAnalyticsHandler(payload); } catch (e) {}
    }
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try { global.dispatchEvent(new global.CustomEvent('hdt:analytics', { detail: payload })); } catch (e) {}
    }
    return true;
  }

  function getTrackedEvents() {
    return recentAnalyticsEvents.slice();
  }

  function getCoursePromptForDoc(doc) {
    if (!doc) {
      return {
        heading: 'Cần lộ trình ôn thi THPTQG bài bản hơn?',
        text: 'Nhắn Zalo HDT để tìm hiểu lộ trình, nội dung và học phí khóa học THPTQG phù hợp với mục tiêu hiện tại.',
        prefill: 'Chào HDT Study, mình muốn tìm hiểu lộ trình và học phí khóa học THPTQG.'
      };
    }
    const sub = cleanUnicode(doc.subject || '');
    const primaryCode = (doc.examCodes && doc.examCodes[0]) || '';
    const primaryExam = primaryCode && EXAM_MAP[primaryCode] ? EXAM_MAP[primaryCode] : null;

    if (primaryExam && primaryCode !== 'tn-thpt') {
      return {
        heading: `Đang ôn luyện cho kỳ thi ${primaryExam.short}?`,
        text: `Nếu bạn muốn tham khảo thêm lộ trình ôn tập kết hợp với khóa học THPTQG HDT, có thể nhắn Zalo để được tư vấn cụ thể.`,
        prefill: `Chào HDT Study, mình đang xem tài liệu ${primaryExam.short} (${sub || 'tổng hợp'}) và muốn hỏi thêm về lộ trình ôn tập & khóa học phù hợp.`
      };
    }
    if (sub && sub !== 'Tổng hợp') {
      return {
        heading: `Đang ôn môn ${sub}${doc.grade ? ` lớp ${doc.grade}` : ''}?`,
        text: `Ngoài tài liệu miễn phí này, bạn có thể nhắn Zalo HDT để hỏi thêm về lộ trình và chương trình ôn thi THPTQG phù hợp với mục tiêu điểm số.`,
        prefill: `Chào HDT Study, mình đang ôn môn ${sub}${doc.grade ? ` lớp ${doc.grade}` : ''} và muốn tìm hiểu thêm về lộ trình khóa học THPTQG.`
      };
    }
    return {
      heading: 'Cần lộ trình ôn thi THPTQG bài bản hơn?',
      text: 'Nhắn Zalo HDT để tìm hiểu lộ trình, nội dung học và học phí khóa học THPTQG trước khi đăng ký.',
      prefill: 'Chào HDT Study, mình muốn tìm hiểu lộ trình và học phí khóa học THPTQG.'
    };
  }

  const SOCIAL_LINKS = Object.freeze({
    facebook: (global.HDT_SOCIAL_LINKS && global.HDT_SOCIAL_LINKS.facebook) || 'https://www.facebook.com/share/1EmwN33xhu/',
    tiktok: (global.HDT_SOCIAL_LINKS && global.HDT_SOCIAL_LINKS.tiktok) || 'https://www.tiktok.com/@hdt.education',
    youtube: (global.HDT_SOCIAL_LINKS && global.HDT_SOCIAL_LINKS.youtube) || 'https://www.youtube.com/@HDT1704'
  });

  const SOCIAL_SAME_AS = Object.freeze([
    SOCIAL_LINKS.facebook,
    SOCIAL_LINKS.tiktok,
    SOCIAL_LINKS.youtube
  ]);

  function getSocialLinks() {
    const live = global.HDT_SOCIAL_LINKS;
    if (!live || typeof live !== 'object') return SOCIAL_LINKS;
    return {
      facebook: safeHttpUrl(live.facebook) || SOCIAL_LINKS.facebook,
      tiktok: safeHttpUrl(live.tiktok) || SOCIAL_LINKS.tiktok,
      youtube: safeHttpUrl(live.youtube) || SOCIAL_LINKS.youtube
    };
  }

  function syncSocialLinks(root) {
    if (typeof document === 'undefined') return 0;
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    const links = getSocialLinks();
    let count = 0;
    scope.querySelectorAll('a[data-hdt-social]').forEach(a => {
      const key = String(a.getAttribute('data-hdt-social') || '').trim().toLowerCase();
      const href = links[key];
      if (!href) return;
      a.setAttribute('href', href);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
      count += 1;
    });
    return count;
  }

  function initShell() {
    if (typeof document === 'undefined') return;
    syncSocialLinks(document);
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    const updateThemeButtons = (resolved, pref) => {
      document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
        const iconSlot = btn.querySelector('.theme-ico');
        const labelSlot = btn.querySelector('.theme-label');
        if (iconSlot) iconSlot.innerHTML = THEME_ICONS[pref] || THEME_ICONS[resolved];
        if (labelSlot) labelSlot.textContent = THEME_LABELS[pref] || THEME_LABELS[resolved];
        btn.setAttribute('aria-label', `Chuyển giao diện (hiện tại: ${THEME_LABELS[pref] || resolved})`);
        btn.setAttribute('title', `${THEME_LABELS[pref]} — bấm để đổi`);
      });
    };

    if (global.HDTTheme) {
      updateThemeButtons(global.HDTTheme.getResolved(), global.HDTTheme.getPref());
      global.HDTTheme.subscribe(updateThemeButtons);
      document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          global.HDTTheme.cycle();
          const pref = global.HDTTheme.getPref();
          toast(THEME_LABELS[pref]);
        });
      });
    }

    document.querySelectorAll('[data-dropdown]').forEach(wrap => {
      const trigger = wrap.querySelector('[data-dropdown-trigger]');
      const menu = wrap.querySelector('[data-dropdown-menu]');
      if (!trigger || !menu) return;

      const setOpen = (open) => {
        wrap.classList.toggle('is-open', open);
        trigger.setAttribute('aria-expanded', String(open));
      };

      trigger.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = wrap.classList.contains('is-open');
        document.querySelectorAll('[data-dropdown].is-open').forEach(el => {
          if (el !== wrap) {
            el.classList.remove('is-open');
            el.querySelector('[data-dropdown-trigger]')?.setAttribute('aria-expanded', 'false');
          }
        });
        setOpen(!isOpen);
      });

      document.addEventListener('click', e => {
        if (!wrap.contains(e.target)) setOpen(false);
      });
      wrap.addEventListener('keydown', e => {
        if (e.key === 'Escape') { setOpen(false); trigger.focus(); }
      });
    });

    const menuBtn = document.getElementById('menuBtn');
    const drawer = document.getElementById('mobileDrawer');
    const drawerClose = document.getElementById('mobileDrawerClose');
    const drawerBackdrop = document.getElementById('mobileDrawerBackdrop');

    if (menuBtn && drawer) {
      let lastFocus = null;
      const setDrawer = (open) => {
        if (open) lastFocus = document.activeElement;
        drawer.classList.toggle('is-open', open);
        drawer.setAttribute('aria-hidden', String(!open));
        menuBtn.setAttribute('aria-expanded', String(open));
        document.body.classList.toggle('drawer-open', open);
        if (open) (drawerClose || drawer.querySelector('a,button'))?.focus();
        else if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
      };

      menuBtn.addEventListener('click', () => setDrawer(!drawer.classList.contains('is-open')));
      drawerClose?.addEventListener('click', () => setDrawer(false));
      drawerBackdrop?.addEventListener('click', () => setDrawer(false));
      drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setDrawer(false)));
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && drawer.classList.contains('is-open')) setDrawer(false);
      });
    }

    document.querySelectorAll('[data-open-donate]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        if (global.HDTDonate && typeof global.HDTDonate.open === 'function') global.HDTDonate.open();
        else document.querySelector('.hdt-donate-fab')?.click();
      });
    });

    document.addEventListener('click', e => {
      const consultEl = e.target.closest('[data-open-consult]');
      if (consultEl) {
        e.preventDefault();
        const subject = consultEl.getAttribute('data-consult-subject') || '';
        const exam = consultEl.getAttribute('data-consult-exam') || '';
        const prefill = consultEl.getAttribute('data-consult-prefill') || '';
        if (global.HDTGrowth && typeof global.HDTGrowth.openSupport === 'function') {
          global.HDTGrowth.openSupport('course', { subject, exam, prefill });
        } else {
          global.location.href = 'lien-he.html?topic=course';
        }
        return;
      }

      const supportEl = e.target.closest('[data-open-support]');
      if (supportEl) {
        e.preventDefault();
        const topic = supportEl.getAttribute('data-open-support') || 'request';
        if (global.HDTGrowth && typeof global.HDTGrowth.openSupport === 'function') {
          global.HDTGrowth.openSupport(topic, {});
        } else {
          global.location.href = `lien-he.html?topic=${encodeURIComponent(topic)}`;
        }
        return;
      }

      const commEl = e.target.closest('[data-community-id]');
      if (commEl) {
        track('community_click', {
          channel: commEl.getAttribute('data-community-id') || '',
          placement: commEl.getAttribute('data-placement') || 'page'
        });
      }
    });
  }

  const HDT = {
    CACHE_KEY,
    STALE_KEY,
    CACHE_SCHEMA_VERSION,
    GROWTH,
    SOCIAL_LINKS,
    SOCIAL_SAME_AS,
    getSocialLinks,
    syncSocialLinks,
    ICONS,
    SUBJECTS,
    EXTRA_SUBJECT_META,
    EXAMS,
    EXAM_MAP,
    VALID_GRADES,
    THPT_GRADES,
    DOCUMENT_TYPES,
    SUBJECT_ALIASES,
    TYPE_ALIASES,
    FALLBACK_RESOURCES,
    cleanUnicode,
    escapeHtml,
    safeHttpUrl,
    normalizeText,
    slugifyVi,
    shortHash,
    truthy,
    parseCsv,
    normalizeSubject,
    isKnownSubject,
    subjectInfo,
    normalizeExamCode,
    extractExamCodes,
    normalizeGrade,
    normalizeType,
    parseValidDate,
    extractYear,
    driveIdFromUrl,
    isGoogleDocsUrl,
    isGoogleDriveFileUrl,
    isDirectPdfUrl,
    detectSourceType,
    computeStableId,
    formatPublishedDate,
    docViewUrl,
    docDownloadUrl,
    docPreviewEmbedUrl,
    cleanDescription,
    formatFileBadge,
    normalizeSheetRowsWithReport,
    normalizeSheetRows,
    sortDocuments,
    invalidateCache,
    fetchDocuments,
    detailUrlFor,
    subjectLandingUrl,
    examLandingUrl,
    renderDocumentCard,
    renderSkeletonCards,
    toast,
    track,
    setAnalyticsHandler,
    getTrackedEvents,
    getCoursePromptForDoc,
    initShell
  };

  global.HDT = HDT;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HDT;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initShell);
    else initShell();
  }
})(typeof window !== 'undefined' ? window : globalThis);
