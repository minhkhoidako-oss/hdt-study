/* HDT Study V2.0 — Technical SEO Engine 2.0 (Upgrade 06)
 * Isomorphic ES module shared by Cloudflare Pages Functions & Node.js local preview/QA.
 * - Single canonical domain source (never leaks localhost or Preview URLs into Production canonicals)
 * - Trusted CSV upstream ONLY (anti-SSRF, timeout, size cap, stale-while-revalidate resilience)
 * - Context-aware HTML / XML / JSON-LD escaping (anti-XSS, anti-script breakout)
 * - Quality-first Programmatic SEO landing pages (strict minimum doc threshold; zero doorway/thin pages)
 * - Honest metadata & structured data (never fabricates answers, authors, dates, years, or ratings)
 */

export const SITE_ORIGIN = 'https://tailieu.hdt.io.vn';
export const HDT_EXAM_ORIGIN = 'https://luyende.hdt.io.vn/';
export const HDT_UNI_ORIGIN = 'https://uni.hdt.io.vn/';
export const HDT_SOCIAL_URLS = Object.freeze({
  facebook: 'https://www.facebook.com/share/1EmwN33xhu/',
  tiktok: 'https://www.tiktok.com/@hdt.education',
  youtube: 'https://www.youtube.com/@HDT1704'
});
export const HDT_SOCIAL_SAME_AS = Object.freeze([
  HDT_SOCIAL_URLS.facebook,
  HDT_SOCIAL_URLS.tiktok,
  HDT_SOCIAL_URLS.youtube
]);
export const PRIMARY_PROD_HOST = 'tailieu.hdt.io.vn';
export const LEGACY_PROD_HOST = 'hdt-study.pages.dev';
export const PRODUCTION_HOSTS = Object.freeze([PRIMARY_PROD_HOST, LEGACY_PROD_HOST]);
export const SITE_NAME = 'HDT Study';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-hdt-study.png`;
export const LOGO_URL = `${SITE_ORIGIN}/hdt-logo-sm.png`;

// Trusted read-only upstream CSV URL (never accepts user-supplied URLs)
export const TRUSTED_DOCS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vSMXc05u9ydSqi-ubYTI10TJGIBE2gRkkb5nd_F2VXNKYTJd0BYxls7GxE7gl5L1H2Q8D9FUS_XvOiw/pub?output=csv';

export const CACHE_TTL_MS = 10 * 60 * 1000;        // 10 min fresh cache
export const STALE_MAX_MS = 24 * 60 * 60 * 1000;   // 24h stale fallback if Sheets temporarily fails
export const UPSTREAM_TIMEOUT_MS = 8500;           // 8.5s upstream timeout
export const MAX_CSV_BYTES = 4 * 1024 * 1024;      // 4 MB safety cap
export const MIN_LANDING_DOCS = 3;                 // Strict quality gate for programmatic pages

export const SUBJECTS = [
  { slug: 'toan', name: 'Toán', tone: 'blue' },
  { slug: 'ngu-van', name: 'Ngữ Văn', tone: 'rose' },
  { slug: 'tieng-anh', name: 'Tiếng Anh', tone: 'violet' },
  { slug: 'vat-ly', name: 'Vật Lý', tone: 'cyan' },
  { slug: 'hoa-hoc', name: 'Hóa Học', tone: 'orange' },
  { slug: 'sinh-hoc', name: 'Sinh Học', tone: 'green' },
  { slug: 'lich-su', name: 'Lịch Sử', tone: 'amber' },
  { slug: 'dia-ly', name: 'Địa Lý', tone: 'teal' },
  { slug: 'gdkt-pl', name: 'GDKT&PL', tone: 'indigo' },
  { slug: 'tin-hoc', name: 'Tin Học', tone: 'sky' },
  { slug: 'cong-nghe', name: 'Công Nghệ', tone: 'slate' }
];

export const EXAMS = [
  { code: 'tn-thpt', short: 'TN THPT', name: 'Tốt nghiệp THPT', org: 'Bộ GD&ĐT', tone: 'blue' },
  { code: 'v-act', short: 'V-ACT', name: 'ĐGNL ĐHQG-HCM (V-ACT)', org: 'ĐHQG TP.HCM', tone: 'violet' },
  { code: 'hsa', short: 'HSA', name: 'ĐGNL ĐHQGHN (HSA)', org: 'ĐHQG Hà Nội', tone: 'green' },
  { code: 'tsa', short: 'TSA', name: 'ĐGTD Bách Khoa (TSA)', org: 'ĐH Bách Khoa Hà Nội', tone: 'orange' },
  { code: 'spt', short: 'SPT', name: 'ĐGNL ĐHSP Hà Nội (SPT)', org: 'ĐH Sư phạm Hà Nội', tone: 'rose' },
  { code: 'hsca', short: 'H-SCA', name: 'ĐGNL Chuyên biệt HCMUE (H-SCA)', org: 'ĐH Sư phạm TP.HCM', tone: 'cyan' }
];

export const EXAM_MAP = Object.fromEntries(EXAMS.map(e => [e.code, e]));

export const FALLBACK_ARTICLES = [
  {
    slug: 'cach-chia-thoi-gian-on-thi-de-khong-bi-qua-tai',
    title: 'Cách chia thời gian ôn thi để không bị quá tải',
    category: 'Mẹo học',
    excerpt: 'Gợi ý cách chia buổi học theo môn và mức độ ưu tiên để giữ sự tập trung suốt tuần.',
    publishedAt: ''
  },
  {
    slug: 'cach-luyen-de-hieu-qua-va-biet-minh-dang-yeu-o-dau',
    title: 'Cách luyện đề hiệu quả và biết mình đang yếu ở đâu',
    category: 'Chiến lược',
    excerpt: 'Biến mỗi lần làm đề thành một lần phát hiện lỗ hổng kiến thức có giá trị.',
    publishedAt: ''
  },
  {
    slug: 'checklist-7-ngay-truoc-khi-buoc-vao-ky-thi',
    title: 'Checklist 7 ngày trước khi bước vào kỳ thi',
    category: 'Tổng ôn',
    excerpt: 'Những việc nên hoàn thành trong tuần cuối để bước vào phòng thi tự tin và bình tĩnh hơn.',
    publishedAt: ''
  }
];

const SUBJECT_ALIASES = {
  'toan': 'Toán', 'toan hoc': 'Toán',
  'ngu van': 'Ngữ Văn', 'van': 'Ngữ Văn', 'van hoc': 'Ngữ Văn',
  'tieng anh': 'Tiếng Anh', 'anh': 'Tiếng Anh', 'anh van': 'Tiếng Anh',
  'vat ly': 'Vật Lý', 'vat li': 'Vật Lý', 'ly': 'Vật Lý', 'li': 'Vật Lý',
  'hoa hoc': 'Hóa Học', 'hoa': 'Hóa Học',
  'sinh hoc': 'Sinh Học', 'sinh': 'Sinh Học',
  'lich su': 'Lịch Sử', 'su': 'Lịch Sử',
  'dia ly': 'Địa Lý', 'dia li': 'Địa Lý', 'dia': 'Địa Lý',
  'gdkt pl': 'GDKT&PL', 'gdktpl': 'GDKT&PL', 'gdcd': 'GDKT&PL',
  'tin hoc': 'Tin Học', 'tin': 'Tin Học',
  'cong nghe': 'Công Nghệ', 'tong hop': 'Tổng hợp',
  'v act': 'V-ACT', 'vact': 'V-ACT', 'hsa': 'HSA', 'tsa': 'TSA', 'spt': 'SPT', 'hsca': 'H-SCA', 'h sca': 'H-SCA'
};

const TYPE_ALIASES = {
  'chuyen de': 'Chuyên đề',
  'de thi': 'Đề thi', 'de thi thu': 'Đề thi', 'de minh hoa': 'Đề thi', 'de tham khao': 'Đề thi', 'de khao sat': 'Đề thi', 'bo de': 'Đề thi',
  'luyen de': 'Luyện đề',
  'bai tap': 'Bài tập', 'trac nghiem': 'Bài tập',
  'tong on': 'Tổng ôn', 'tom tat': 'Tổng ôn',
  'on tap': 'Ôn tập', 'on nen': 'Ôn tập',
  'cong thuc': 'Công thức', 'so tay': 'Công thức',
  'tai lieu': 'Tài liệu'
};

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// =========================================================================
// Context-aware Escaping & URL Safety
// =========================================================================
export function cleanUnicode(v) {
  return String(v ?? '').normalize('NFC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
}

export function escapeHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

export function escapeXml(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[m]));
}

// Prevents </script> and HTML comment breakouts inside JSON-LD <script type="application/ld+json">
export function safeJsonLd(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function safeHttpUrl(url) {
  const raw = String(url || '').trim();
  if (!raw || /^\s*(javascript|data|vbscript|file):/i.test(raw)) return '';
  try {
    const u = new URL(raw);
    if (u.protocol === 'https:' || u.protocol === 'http:') return raw;
  } catch {}
  return '';
}

export function normalizeText(v) {
  return String(v ?? '')
    .replace(/^\uFEFF/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyVi(v) {
  return String(v ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

export function shortHash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).slice(0, 7);
}

export function isProductionHost(requestUrl) {
  try {
    const host = new URL(requestUrl).hostname.toLowerCase();
    // Exact match ONLY: allows primary Production (tailieu.hdt.io.vn) and legacy transition host
    // (hdt-study.pages.dev, which canonicalizes to tailieu.hdt.io.vn).
    // Preview subdomains (v2-preview.hdt-study.pages.dev, <hash>.hdt-study.pages.dev) & localhost stay noindex!
    return PRODUCTION_HOSTS.includes(host);
  } catch {
    return false;
  }
}

export function previewRobotsHeaders(requestUrl, forceNoIndex = false) {
  if (forceNoIndex || !isProductionHost(requestUrl)) {
    return { 'X-Robots-Tag': 'noindex, nofollow' };
  }
  return {};
}

// =========================================================================
// CSV Parser & Document Normalization (100% consistent with hdt-core.js!)
// =========================================================================
export function parseCsv(text) {
  const src = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];
    if (ch === '"') {
      if (quoted && next === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === ',' && !quoted) {
      row.push(cell); cell = '';
    } else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell); cell = '';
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
    obj.__row = idx + 2;
    for (let i = 0; i < headers.length; i++) {
      const h = headers[i];
      if (h && !FORBIDDEN_KEYS.has(h)) obj[h] = (r[i] || '').trim();
    }
    return obj;
  });
}

function normalizeExamCode(val) {
  const n = normalizeText(val);
  if (!n) return '';
  if (['tn thpt', 'tn', 'thptqg', 'tot nghiep', 'tot nghiep thpt', 'thi tot nghiep'].includes(n) || n.includes('tot nghiep thpt')) return 'tn-thpt';
  if (['v act', 'vact', 'v act 2026', 'v act 2027'].includes(n) || n.includes('v act') || n.includes('vact') || n.includes('dgnl dhqg hcm') || n.includes('dhqg hcm')) return 'v-act';
  if (n === 'hsa' || n.includes(' hsa ') || n.startsWith('hsa ') || n.endsWith(' hsa') || n.includes('dgnl dhqg hn') || n.includes('dhqg hn') || n.includes('dhqg ha noi')) return 'hsa';
  if (n === 'tsa' || n === 'dgtd' || n.includes(' tsa ') || n.startsWith('tsa ') || n.endsWith(' tsa') || n.includes('danh gia tu duy') || n.includes('bach khoa ha noi')) return 'tsa';
  if (n === 'spt' || n.includes('dgnl spt') || n.includes(' spt ') || n.includes('su pham ha noi')) return 'spt';
  if (n === 'hsca' || n === 'h sca' || n.includes('hsca') || n.includes('h sca') || n.includes('dgnl chuyen biet') || n.includes('su pham tphcm')) return 'hsca';
  return '';
}

function driveIdFromUrl(url) {
  const m = String(url || '').match(/\/d\/([a-zA-Z0-9_-]+)/) || String(url || '').match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return m ? m[1] : '';
}

function parseValidDate(raw) {
  const s = String(raw || '').trim();
  if (!s) return { iso: '', ts: 0 };
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})$/);
  if (dmy) {
    const d = Number(dmy[1]), m = Number(dmy[2]), y = Number(dmy[3]);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (!Number.isNaN(dt.getTime()) && dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) {
      return { iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, ts: dt.getTime() };
    }
    return { iso: '', ts: 0 };
  }
  const ymd = s.match(/^(20\d{2})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:$|T|\s)/);
  if (ymd) {
    const y = Number(ymd[1]), m = Number(ymd[2]), d = Number(ymd[3]);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (!Number.isNaN(dt.getTime()) && dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) {
      return { iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, ts: dt.getTime() };
    }
    return { iso: '', ts: 0 };
  }
  return { iso: '', ts: 0 };
}

function truthy(v) {
  return ['true', '1', 'yes', 'y', 'co', 'hot', 'featured', 'x'].includes(normalizeText(v));
}

export function normalizeDocs(rawRows) {
  const docs = [];
  const usedSlugs = new Set();

  (rawRows || []).forEach((r, idx) => {
    const title = cleanUnicode(r.title);
    if (!title) return;
    const rawUrl = safeHttpUrl(r.fileurl || r.url || '');
    const driveId = cleanUnicode(r.driveid) || driveIdFromUrl(rawUrl);

    const rawExam = [r.exam, r.examname, r.examtype, r.kythi].filter(Boolean).join(',');
    let examCodes = [...new Set(rawExam.split(/[,;|/]+/).map(normalizeExamCode).filter(Boolean))];
    if (!examCodes.length) {
      examCodes = [...new Set([r.subject, r.title, r.tags].filter(Boolean).map(normalizeExamCode).filter(Boolean))];
    }

    const rawSub = cleanUnicode(r.subject);
    const subject = rawSub ? (SUBJECT_ALIASES[normalizeText(rawSub)] || rawSub) : 'Tổng hợp';

    const gMatch = String(r.grade || '').match(/\b(1[0-2]|[6-9])\b/) ||
      normalizeText(title).match(/\b(?:lop|toan|van|anh|ly|li|hoa|sinh|su|dia|tin)\s*(1[0-2]|[6-9])\b/);
    const grade = gMatch ? gMatch[1] : '12';

    const rawType = cleanUnicode(r.type || r.category);
    let type = rawType ? (TYPE_ALIASES[normalizeText(rawType)] || rawType) : 'Tài liệu';
    if (!rawType) {
      const nt = normalizeText(title);
      if (/\b(de thi|de khao sat|de kscl|de minh hoa|de tham khao|bo de|de thuc chien)\b/.test(nt)) type = 'Đề thi';
      else if (/\b(chuyen de)\b/.test(nt)) type = 'Chuyên đề';
      else if (/\b(tong on|tom tat)\b/.test(nt)) type = 'Tổng ôn';
      else if (/\b(cong thuc|so tay)\b/.test(nt)) type = 'Công thức';
      else if (/\b(bai tap|cau hoi|trac nghiem)\b/.test(nt)) type = 'Bài tập';
    }

    const baseSlug = r.slug ? slugifyVi(r.slug) : slugifyVi(title);
    let slug = baseSlug || `tai-lieu-${shortHash(rawUrl || title)}`;
    if (usedSlugs.has(slug)) {
      const suffix = shortHash(driveId || rawUrl || `${title}-${r.__row || idx}`);
      let cand = `${slug.slice(0, 80)}-${suffix}`;
      let seq = 2;
      while (usedSlugs.has(cand)) cand = `${slug.slice(0, 76)}-${suffix}-${seq++}`;
      slug = cand;
    }
    usedSlugs.add(slug);

    const isDocs = /^https?:\/\/docs\.google\.com\/document\/d\//i.test(rawUrl);
    const isDrive = /^https?:\/\/drive\.google\.com\/(file\/d\/|open\?|uc\?)/i.test(rawUrl);
    const downloadUrl = isDocs
      ? rawUrl
      : (driveId && (!rawUrl || isDrive) ? `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveId)}` : rawUrl);

    const rawDesc = cleanUnicode(r.desc || r.description).replace(/^[\-•–]+\s*/, '').trim();
    const pub = parseValidDate(r.publishedat || r.date || r.ngaydang);
    const rawSize = cleanUnicode(r.filesize || r.file);
    const explicitFormat = rawSize.match(/^(PDF|DOCX?|PPTX?|XLSX?|ZIP|RAR|7Z)(?:\s*·|$)/i);
    const formatLabel = isDocs ? 'Google Docs' : explicitFormat ? explicitFormat[1].toUpperCase() : 'PDF';
    const fileBadge = (!rawSize || /^0(\.0+)?\s*(mb|kb|b)$/i.test(rawSize) || /^pdf$/i.test(rawSize))
      ? (isDocs ? 'Google Docs' : 'PDF')
      : (explicitFormat || /pdf|doc/i.test(rawSize) ? rawSize : `${isDocs ? 'Docs' : 'PDF'} · ${rawSize}`);

    // Honest fallback description strictly from real metadata (never fabricates answers/solutions/authors/years!)
    const primaryExam = examCodes[0] && EXAM_MAP[examCodes[0]] ? EXAM_MAP[examCodes[0]] : null;
    const descParts = [type];
    if (subject && subject !== 'Tổng hợp') descParts.push(`môn ${subject}`);
    if (grade) descParts.push(`lớp ${grade}`);
    if (primaryExam) descParts.push(`phục vụ ôn thi ${primaryExam.short}`);
    const desc = rawDesc || `${descParts.join(' ')} miễn phí trên HDT Study.`;

    docs.push({
      sheetRow: r.__row || (idx + 2),
      title,
      slug,
      subject,
      grade,
      type,
      examCodes,
      primaryExam,
      desc,
      hasCustomDesc: Boolean(rawDesc),
      url: rawUrl,
      downloadUrl,
      driveId,
      formatLabel,
      file: fileBadge,
      hot: truthy(r.hot),
      featured: truthy(r.featured),
      publishedAt: pub.iso
    });
  });

  return docs;
}

// =========================================================================
// Resilient Catalog Loader (In-memory SWR + Safe Timeout + Never Empty Overwrite)
// =========================================================================
let memCache = { ts: 0, docs: null, csvBytes: 0 };

export function resetCatalogCache() {
  memCache = { ts: 0, docs: null, csvBytes: 0 };
}

export async function loadCatalog(options = {}) {
  const now = Date.now();
  const force = Boolean(options.force);
  const fetcher = options.fetcher || fetch;

  if (!force && memCache.docs && (now - memCache.ts) < CACHE_TTL_MS) {
    return { ok: true, docs: memCache.docs, source: 'memory-cache', stale: false };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs || UPSTREAM_TIMEOUT_MS);

  try {
    const res = await fetcher(TRUSTED_DOCS_CSV_URL, {
      signal: controller.signal,
      headers: { 'User-Agent': 'HDT-Study-SEO/2.0' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const csv = await res.text();
    if (!csv || csv.length > MAX_CSV_BYTES) throw new Error('CSV rỗng hoặc vượt giới hạn dung lượng');

    const rawRows = parseCsv(csv);
    const docs = normalizeDocs(rawRows);
    if (!docs.length) throw new Error('Không phân tích được tài liệu hợp lệ từ CSV');

    memCache = { ts: Date.now(), docs, csvBytes: csv.length };
    return { ok: true, docs, source: 'live', stale: false };
  } catch (err) {
    // Keep last valid snapshot up to STALE_MAX_MS — NEVER overwrite valid data with empty response!
    if (memCache.docs && memCache.docs.length && (Date.now() - memCache.ts) < STALE_MAX_MS) {
      return { ok: true, docs: memCache.docs, source: 'stale-cache', stale: true, error: err.message };
    }
    return { ok: false, docs: [], source: 'error', stale: false, error: err.message || 'Lỗi tải dữ liệu nguồn' };
  } finally {
    clearTimeout(timer);
  }
}

// =========================================================================
// URL Builders (Single Canonical Truth)
// =========================================================================
export function documentCanonicalUrl(slug) {
  return `${SITE_ORIGIN}/tai-lieu/${encodeURIComponent(String(slug || ''))}`;
}

export function documentRelativePath(slug) {
  return `/tai-lieu/${encodeURIComponent(String(slug || ''))}`;
}

export function landingCanonicalUrl(slug) {
  return `${SITE_ORIGIN}/hoc-lieu/${encodeURIComponent(String(slug || ''))}`;
}

export function articleCanonicalUrl(slug) {
  return `${SITE_ORIGIN}/bai-viet.html?slug=${encodeURIComponent(String(slug || ''))}`;
}

// =========================================================================
// Quality-First Programmatic SEO Landing Catalog (Strict MIN_LANDING_DOCS gate)
// =========================================================================
export function buildProgrammaticLandings(docs) {
  const list = Array.isArray(docs) ? docs : [];
  const definitions = [];

  // 1. By Grade (12, 11, 10)
  ['12', '11', '10'].forEach(g => {
    definitions.push({
      slug: `lop-${g}`,
      kind: 'grade',
      title: `Tài liệu lớp ${g} miễn phí — Chuyên đề & Đề ôn tập`,
      h1: `Tài liệu học tập lớp ${g} miễn phí`,
      crumb: `Lớp ${g}`,
      parentName: 'Kho tài liệu',
      parentHref: '/danh-muc',
      filterHref: `/danh-muc?grade=${g}`,
      match: d => String(d.grade) === g,
      descFor: count => `Tổng hợp ${count} tài liệu lớp ${g} miễn phí gồm chuyên đề, tổng ôn và đề luyện tập trên HDT Study.`
    });
  });

  // 2. By Subject (11 THPT subjects)
  SUBJECTS.forEach(s => {
    definitions.push({
      slug: s.slug,
      kind: 'subject',
      subjectName: s.name,
      title: `Tài liệu môn ${s.name} THPT miễn phí — Chuyên đề & Đề thi`,
      h1: `Tài liệu môn ${s.name} THPT miễn phí`,
      crumb: s.name,
      parentName: 'Môn học',
      parentHref: '/mon-hoc',
      filterHref: `/danh-muc?subject=${encodeURIComponent(s.name)}`,
      match: d => normalizeText(d.subject) === normalizeText(s.name),
      descFor: count => `Kho ${count} tài liệu môn ${s.name} miễn phí cho học sinh THPT: chuyên đề, bài tập, tổng ôn và đề luyện trên HDT Study.`
    });
  });

  // 3. By Exam (6 real exams)
  EXAMS.forEach(ex => {
    definitions.push({
      slug: ex.code,
      kind: 'exam',
      examCode: ex.code,
      title: `Tài liệu ôn thi ${ex.name} miễn phí`,
      h1: `Tài liệu ôn thi ${ex.name}`,
      crumb: ex.short,
      parentName: 'Đề thi & kỳ thi',
      parentHref: '/ky-thi',
      filterHref: `/danh-muc?exam=${encodeURIComponent(ex.code)}`,
      match: d => Array.isArray(d.examCodes) && d.examCodes.includes(ex.code),
      descFor: count => `Tổng hợp ${count} tài liệu và đề luyện ôn thi ${ex.name} (${ex.org}) miễn phí, tải trực tiếp trên HDT Study.`
    });
  });

  // 4. By Subject + Grade (ONLY included when >= MIN_LANDING_DOCS real docs!)
  SUBJECTS.forEach(s => {
    ['12', '11', '10'].forEach(g => {
      definitions.push({
        slug: `${s.slug}-${g}`,
        kind: 'subject-grade',
        subjectName: s.name,
        grade: g,
        title: `Tài liệu ${s.name} lớp ${g} miễn phí — Tổng ôn & Đề thi`,
        h1: `Tài liệu ${s.name} lớp ${g} miễn phí`,
        crumb: `${s.name} ${g}`,
        parentName: s.name,
        parentHref: `/hoc-lieu/${s.slug}`,
        filterHref: `/danh-muc?subject=${encodeURIComponent(s.name)}&grade=${g}`,
        match: d => normalizeText(d.subject) === normalizeText(s.name) && String(d.grade) === g,
        descFor: count => `Bộ ${count} tài liệu ${s.name} lớp ${g} miễn phí trên HDT Study, hỗ trợ đọc trực tuyến và tải PDF không cần đăng nhập.`
      });
    });
  });

  // 5. High-intent Document Types
  [
    { slug: 'de-thi-thu', type: 'Đề thi', label: 'Đề thi & Đề thi thử THPT', match: d => normalizeText(d.type) === 'de thi' || normalizeText(d.type) === 'luyen de' },
    { slug: 'chuyen-de', type: 'Chuyên đề', label: 'Chuyên đề ôn thi THPT', match: d => normalizeText(d.type) === 'chuyen de' },
    { slug: 'tong-on', type: 'Tổng ôn', label: 'Tài liệu Tổng ôn & Công thức THPT', match: d => ['tong on', 'on tap', 'cong thuc'].includes(normalizeText(d.type)) }
  ].forEach(t => {
    definitions.push({
      slug: t.slug,
      kind: 'type',
      title: `${t.label} miễn phí — HDT Study`,
      h1: `${t.label} miễn phí`,
      crumb: t.type,
      parentName: 'Kho tài liệu',
      parentHref: '/danh-muc',
      filterHref: `/danh-muc?type=${encodeURIComponent(t.type)}`,
      match: t.match,
      descFor: count => `Tổng hợp ${count} tài liệu ${t.label.toLowerCase()} miễn phí cho học sinh lớp 10–12 trên HDT Study.`
    });
  });

  // Evaluate against real docs and enforce strict MIN_LANDING_DOCS quality gate
  return definitions.map(def => {
    const matched = list.filter(def.match);
    const indexable = matched.length >= MIN_LANDING_DOCS;
    return {
      ...def,
      docs: matched,
      count: matched.length,
      indexable,
      canonical: landingCanonicalUrl(def.slug),
      description: def.descFor(matched.length)
    };
  });
}

// =========================================================================
// Related Documents (matches Upgrade 03 multi-signal ranking cleanly)
// =========================================================================
export function getRelatedDocs(allDocs, currentDoc, limit = 6) {
  const curSub = normalizeText(currentDoc.subject);
  const curGrade = String(currentDoc.grade || '');
  const curType = normalizeText(currentDoc.type);
  const curExams = new Set(currentDoc.examCodes || []);
  const curWords = new Set(normalizeText(currentDoc.title).split(' ').filter(w => w.length >= 3));

  return (allDocs || [])
    .filter(d => d.slug !== currentDoc.slug)
    .map(d => {
      let score = 0;
      if (normalizeText(d.subject) === curSub) score += 40;
      if (String(d.grade || '') === curGrade) score += 16;
      if (normalizeText(d.type) === curType) score += 10;
      if ((d.examCodes || []).some(e => curExams.has(e))) score += 20;
      normalizeText(d.title).split(' ').forEach(w => { if (w.length >= 3 && curWords.has(w)) score += 3; });
      if (d.hot) score += 3;
      return { doc: d, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(x => x.doc);
}

// =========================================================================
// Dynamic Sitemap XML Generator (Canonical Absolute URLs, Zero Duplicates)
// =========================================================================
export function buildSitemapXml(docs, articles = FALLBACK_ARTICLES) {
  const entries = [];
  const seen = new Set();

  function add(loc, lastmod) {
    if (!loc || seen.has(loc)) return;
    if (!loc.startsWith(`${SITE_ORIGIN}/`)) return; // Never leak localhost or preview URLs
    seen.add(loc);
    entries.push({ loc, lastmod: lastmod || '' });
  }

  // 1. Core indexable static pages (excludes tai-lieu-cua-toi.html local-only & 404.html!)
  [
    `${SITE_ORIGIN}/`,
    `${SITE_ORIGIN}/danh-muc`,
    `${SITE_ORIGIN}/mon-hoc`,
    `${SITE_ORIGIN}/ky-thi`,
    `${SITE_ORIGIN}/bai-viet.html`,
    `${SITE_ORIGIN}/lien-he`,
    `${SITE_ORIGIN}/ban-quyen`,
    `${SITE_ORIGIN}/chinh-sach-bao-mat`,
    `${SITE_ORIGIN}/dieu-khoan`
  ].forEach(u => add(u));

  // 2. Qualifying programmatic landing pages (>= MIN_LANDING_DOCS real docs)
  buildProgrammaticLandings(docs)
    .filter(l => l.indexable)
    .forEach(l => add(l.canonical));

  // 3. All valid real documents (only include lastmod when real publishedAt exists!)
  (docs || []).forEach(d => {
    if (d.slug) add(documentCanonicalUrl(d.slug), d.publishedAt || '');
  });

  // 4. Real articles
  (articles || []).forEach(a => {
    if (a.slug) add(articleCanonicalUrl(a.slug), a.publishedAt || '');
  });

  const body = entries.map(e => {
    const lm = e.lastmod ? `<lastmod>${escapeXml(e.lastmod)}</lastmod>` : '';
    return `  <url><loc>${escapeXml(e.loc)}</loc>${lm}</url>`;
  }).join('\n');

  return {
    xml: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    count: entries.length,
    entries
  };
}

// =========================================================================
// Raw HTML Metadata & SSR Content Injectors (Zero Cloaking!)
// =========================================================================
export function buildDocumentMeta(doc) {
  const parts = [doc.title];
  if (doc.subject && doc.subject !== 'Tổng hợp' && !normalizeText(doc.title).includes(normalizeText(doc.subject))) {
    parts.push(doc.subject);
  }
  const title = `${parts.join(' · ')} — ${SITE_NAME}`.slice(0, 120);
  const desc = `${doc.desc} Xem trực tuyến và tải miễn phí trên ${SITE_NAME}.`.replace(/\s+/g, ' ').trim().slice(0, 160);
  const canonical = documentCanonicalUrl(doc.slug);

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', name: SITE_NAME, url: `${SITE_ORIGIN}/`, logo: LOGO_URL, sameAs: HDT_SOCIAL_SAME_AS },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Kho tài liệu', item: `${SITE_ORIGIN}/danh-muc` },
          { '@type': 'ListItem', position: 3, name: doc.title, item: canonical }
        ]
      },
      {
        '@type': 'LearningResource',
        name: doc.title,
        description: desc,
        url: canonical,
        isAccessibleForFree: true,
        learningResourceType: doc.type || 'Tài liệu',
        educationalLevel: doc.grade ? `Lớp ${doc.grade}` : 'THPT',
        inLanguage: 'vi',
        ...(doc.publishedAt ? { datePublished: doc.publishedAt } : {}),
        publisher: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_ORIGIN}/`, sameAs: HDT_SOCIAL_SAME_AS }
      }
    ]
  };

  return { title, desc, canonical, schema };
}

export function renderDocumentSsrHtml(templateHtml, doc, relatedDocs, requestUrl) {
  const meta = buildDocumentMeta(doc);
  const robots = isProductionHost(requestUrl) ? 'index,follow' : 'noindex,nofollow';
  const subObj = SUBJECTS.find(s => normalizeText(s.name) === normalizeText(doc.subject));
  const subLandingHref = subObj ? `/hoc-lieu/${subObj.slug}` : `/danh-muc?subject=${encodeURIComponent(doc.subject)}`;
  const examLandingHref = doc.primaryExam ? `/hoc-lieu/${doc.primaryExam.code}` : '/ky-thi';

  const relatedLinksHtml = (relatedDocs || []).map(x => `
    <article class="doc-card resource-card">
      <div class="doc-card-body">
        <h3 class="doc-card-title"><a class="doc-title-link" href="${escapeHtml(documentRelativePath(x.slug))}">${escapeHtml(x.title)}</a></h3>
        <p class="doc-card-desc">${escapeHtml(x.desc)}</p>
        <div class="doc-card-meta">
          <span class="meta-chip">${escapeHtml(x.subject)}</span>
          <span class="meta-chip">Lớp ${escapeHtml(x.grade)}</span>
          <span class="meta-chip">${escapeHtml(x.type)}</span>
        </div>
      </div>
    </article>`).join('');

  const ssrBody = `
      <div class="detail-grid" data-ssr-doc="${escapeHtml(doc.slug)}">
        <article class="detail-card">
          <div class="detail-badges">
            <a class="meta-chip meta-chip-exam" href="${escapeHtml(subLandingHref)}">${escapeHtml(doc.subject)}</a>
            <a class="meta-chip" href="/hoc-lieu/lop-${escapeHtml(doc.grade)}">Lớp ${escapeHtml(doc.grade)}</a>
            <span class="meta-chip">${escapeHtml(doc.type)}</span>
            ${doc.primaryExam ? `<a class="meta-chip meta-chip-exam" href="${escapeHtml(examLandingHref)}">${escapeHtml(doc.primaryExam.short)}</a>` : ''}
            <span class="badge badge-free">MIỄN PHÍ</span>
          </div>
          <h1>${escapeHtml(doc.title)}</h1>
          <p class="detail-desc">${escapeHtml(doc.desc)}</p>
          <div class="detail-action-row">
            ${doc.downloadUrl
              ? `<a class="btn btn-primary" data-download-direct="true" href="${escapeHtml(doc.downloadUrl)}" target="_blank" rel="noopener noreferrer">${doc.formatLabel === 'Google Docs' ? 'Mở Google Docs' : `Tải ${escapeHtml(doc.formatLabel || 'PDF')} trực tiếp`}</a>`
              : `<span class="btn btn-secondary" aria-disabled="true">Đang cập nhật tệp</span>`
            }
            <a class="btn btn-secondary" href="${escapeHtml(subLandingHref)}">Xem thêm ${escapeHtml(doc.subject)} →</a>
          </div>
          <section class="detail-section">
            <h2>Thông tin tài liệu</h2>
            <p>${escapeHtml(doc.title)} là tài liệu dạng <strong>${escapeHtml(doc.type.toLowerCase())}</strong> thuộc môn <strong>${escapeHtml(doc.subject)}</strong> (lớp ${escapeHtml(doc.grade)}), chia sẻ miễn phí trên HDT Study.</p>
            <ul>
              <li><strong>Môn học:</strong> <a href="${escapeHtml(subLandingHref)}">${escapeHtml(doc.subject)}</a></li>
              <li><strong>Khối lớp:</strong> <a href="/hoc-lieu/lop-${escapeHtml(doc.grade)}">Lớp ${escapeHtml(doc.grade)}</a></li>
              <li><strong>Loại tài liệu:</strong> ${escapeHtml(doc.type)}</li>
              ${doc.primaryExam ? `<li><strong>Kỳ thi:</strong> <a href="${escapeHtml(examLandingHref)}">${escapeHtml(doc.primaryExam.name)}</a></li>` : ''}
              ${doc.publishedAt ? `<li><strong>Ngày đăng:</strong> ${escapeHtml(doc.publishedAt)}</li>` : ''}
            </ul>
          </section>
        </article>
      </div>
      ${relatedLinksHtml ? `
      <section class="section" style="padding:36px 0 0" aria-labelledby="ssrRelatedHeading">
        <div class="section-head"><div><h2 id="ssrRelatedHeading">Tài liệu liên quan</h2></div></div>
        <div class="resource-grid">${relatedLinksHtml}</div>
      </section>` : ''}`;

  let html = templateHtml;
  // Inject <base href="/" /> so nested /tai-lieu/<slug> resolves styles.css & scripts cleanly!
  if (!/<base\s/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, '<head$1>\n  <base href="/" />');
  }
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(meta.title)}</title>`);
  html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, () => `<meta name="robots" content="${robots}" />`);
  html = html.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, () => `<meta name="description" content="${escapeHtml(meta.desc)}" />`);
  html = html.replace(/<link\s+id="canonicalLink"[^>]*>/i, () => `<link id="canonicalLink" rel="canonical" href="${escapeHtml(meta.canonical)}" />`);
  html = html.replace(/<meta\s+id="ogTitle"[^>]*>/i, () => `<meta id="ogTitle" property="og:title" content="${escapeHtml(meta.title)}" />`);
  html = html.replace(/<meta\s+id="ogDescription"[^>]*>/i, () => `<meta id="ogDescription" property="og:description" content="${escapeHtml(meta.desc)}" />`);
  html = html.replace(/<meta\s+id="ogUrl"[^>]*>/i, () => `<meta id="ogUrl" property="og:url" content="${escapeHtml(meta.canonical)}" />`);
  if (/<meta\s+property="og:image"[^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+property="og:image"[^>]*>/i, () => `<meta property="og:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />`);
  } else {
    html = html.replace(/<\/head>/i, () => `  <meta property="og:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />\n  <meta property="og:image:width" content="1200" />\n  <meta property="og:image:height" content="630" />\n</head>`);
  }
  html = html.replace(/<meta\s+name="twitter:card"[^>]*>/i, () => `<meta name="twitter:card" content="summary_large_image" />`);
  html = html.replace(/<meta\s+id="twitterTitle"[^>]*>/i, () => `<meta id="twitterTitle" name="twitter:title" content="${escapeHtml(meta.title)}" />`);
  html = html.replace(/<meta\s+id="twitterDescription"[^>]*>/i, () => `<meta id="twitterDescription" name="twitter:description" content="${escapeHtml(meta.desc)}" />`);
  if (/<meta\s+name="twitter:image"[^>]*>/i.test(html)) {
    html = html.replace(/<meta\s+name="twitter:image"[^>]*>/i, () => `<meta name="twitter:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />`);
  } else {
    html = html.replace(/<\/head>/i, () => `  <meta name="twitter:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />\n</head>`);
  }

  // Inject JSON-LD in raw HTML head
  const ldTag = `<script id="documentSchema" type="application/ld+json">${safeJsonLd(meta.schema)}</script>`;
  html = html.replace(/<\/head>/i, () => `  ${ldTag}\n</head>`);

  // Replace breadcrumb placeholders & #detailRoot skeleton with real semantic SSR content
  html = html.replace(/<a id="crumbSubject"[^>]*>[\s\S]*?<\/a>/i, () => `<a id="crumbSubject" href="${escapeHtml(subLandingHref)}">${escapeHtml(doc.subject)}</a>`);
  html = html.replace(/<strong id="crumbTitle">[\s\S]*?<\/strong>/i, () => `<strong id="crumbTitle">${escapeHtml(doc.title)}</strong>`);
  html = html.replace(/<div id="detailRoot">[\s\S]*?<\/main>/i, () => `<div id="detailRoot">${ssrBody}</div>\n    </div>\n  </main>`);

  return html;
}

export function renderDocumentErrorHtml(templateHtml, status, heading, message, requestUrl) {
  let html = templateHtml;
  if (!/<base\s/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, '<head$1>\n  <base href="/" />');
  }
  const omitNoindexForProd503 = status === 503 && requestUrl && isProductionHost(requestUrl);
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(heading)} — ${SITE_NAME}</title>`);
  if (omitNoindexForProd503) {
    html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>\s*/i, '');
  } else {
    html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, () => `<meta name="robots" content="noindex,nofollow" />`);
  }
  html = html.replace(/<link\s+id="canonicalLink"[^>]*>/i, '');
  const body = `
      <div class="detail-card" data-ssr-status="${status}">
        <h1>${escapeHtml(heading)}</h1>
        <p class="detail-desc">${escapeHtml(message)}</p>
        <div class="detail-action-row">
          <a class="btn btn-primary" href="/danh-muc">Mở kho tài liệu →</a>
          <a class="btn btn-secondary" href="/">Về trang chủ</a>
          <a class="btn btn-ghost" href="/lien-he?topic=request">Đề xuất tài liệu</a>
        </div>
      </div>`;
  html = html.replace(/<strong id="crumbTitle">[\s\S]*?<\/strong>/i, () => `<strong id="crumbTitle">${escapeHtml(heading)}</strong>`);
  html = html.replace(/<div id="detailRoot">[\s\S]*?<\/div>\s*<\/div>\s*<\/main>/i, () => `<div id="detailRoot">${body}</div>\n    </div>\n  </main>`);
  return html;
}

export function renderArticleSsrHtml(templateHtml, article, requestUrl) {
  const robots = isProductionHost(requestUrl) ? 'index,follow' : 'noindex,nofollow';
  const title = `${article.title} | Góc học tập ${SITE_NAME}`.slice(0, 120);
  const desc = (article.excerpt || `${article.title} — Góc học tập miễn phí trên ${SITE_NAME}.`).slice(0, 160);
  const canonical = articleCanonicalUrl(article.slug);

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', name: SITE_NAME, url: `${SITE_ORIGIN}/`, logo: LOGO_URL, sameAs: HDT_SOCIAL_SAME_AS },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Góc học tập', item: `${SITE_ORIGIN}/bai-viet.html` },
          { '@type': 'ListItem', position: 3, name: article.title, item: canonical }
        ]
      },
      {
        '@type': 'Article',
        headline: article.title,
        description: desc,
        url: canonical,
        image: DEFAULT_OG_IMAGE,
        inLanguage: 'vi',
        ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
        publisher: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_ORIGIN}/`, logo: { '@type': 'ImageObject', url: LOGO_URL }, sameAs: HDT_SOCIAL_SAME_AS }
      }
    ]
  };

  let html = templateHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(title)}</title>`);
  html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, () => `<meta name="robots" content="${robots}" />`);
  html = html.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, () => `<meta name="description" content="${escapeHtml(desc)}" />`);
  html = html.replace(/<link\s+rel="canonical"[^>]*>/i, () => `<link rel="canonical" href="${escapeHtml(canonical)}" />`);
  html = html.replace(/<meta\s+property="og:title"[^>]*>/i, () => `<meta property="og:title" content="${escapeHtml(title)}" />`);
  html = html.replace(/<meta\s+property="og:description"[^>]*>/i, () => `<meta property="og:description" content="${escapeHtml(desc)}" />`);
  html = html.replace(/<meta\s+property="og:url"[^>]*>/i, () => `<meta property="og:url" content="${escapeHtml(canonical)}" />`);
  if (!/<meta\s+property="og:image"/i.test(html)) {
    html = html.replace(/<\/head>/i, () => `  <meta property="og:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />\n  <meta name="twitter:card" content="summary_large_image" />\n  <meta name="twitter:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />\n</head>`);
  }
  const ldTag = `<script id="articleSchema" type="application/ld+json">${safeJsonLd(schema)}</script>`;
  html = html.replace(/<\/head>/i, () => `  ${ldTag}\n</head>`);

  const ssrArticle = `<section class="section"><div class="container"><article class="article-detail" data-ssr-article="${escapeHtml(article.slug)}"><span class="section-kicker">${escapeHtml(article.category || 'Góc học tập')}</span><h1>${escapeHtml(article.title)}</h1><p class="page-hero-lead">${escapeHtml(desc)}</p><div class="filter-row" style="margin-top:16px"><a class="btn btn-primary" href="/danh-muc">Mở kho tài liệu miễn phí →</a><a class="btn btn-secondary" href="/bai-viet.html">← Tất cả bài viết</a></div></article></div></section>`;
  html = html.replace(/<main id="articleApp"><\/main>/i, () => `<main id="articleApp">${ssrArticle}</main>`);
  return html;
}

// =========================================================================
// Programmatic SEO Landing Page SSR Renderer (/hoc-lieu/<slug>)
// =========================================================================
const CARD_LIMIT = 48;

// Keep later documents reachable without JavaScript, without building hundreds of full cards.
function renderMoreDocuments(docs) {
  if (docs.length <= CARD_LIMIT) return '';
  const links = docs.slice(CARD_LIMIT).map(doc =>
    `<li><a href="${escapeHtml(documentRelativePath(doc.slug))}">${escapeHtml(doc.title)}</a></li>`
  ).join('\n');
  return `<details class="landing-more">
    <summary>Xem thêm ${docs.length - CARD_LIMIT} tài liệu trong danh mục</summary>
    <ol start="${CARD_LIMIT + 1}">${links}</ol>
  </details>`;
}

export function renderLandingHtml(landing, allLandings, requestUrl) {
  const robots = (landing.indexable && isProductionHost(requestUrl)) ? 'index,follow' : 'noindex,follow';
  const siblingLinks = (allLandings || [])
    .filter(l => l.indexable && l.slug !== landing.slug && (l.kind === landing.kind || l.subjectName === landing.subjectName))
    .slice(0, 8);

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', name: SITE_NAME, url: `${SITE_ORIGIN}/`, logo: LOGO_URL, sameAs: HDT_SOCIAL_SAME_AS },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: landing.parentName, item: `${SITE_ORIGIN}${landing.parentHref}` },
          { '@type': 'ListItem', position: 3, name: landing.crumb, item: landing.canonical }
        ]
      },
      {
        '@type': 'CollectionPage',
        name: landing.h1,
        description: landing.description,
        url: landing.canonical,
        inLanguage: 'vi',
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: landing.count,
          itemListElement: landing.docs.slice(0, 24).map((d, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: d.title,
            url: documentCanonicalUrl(d.slug)
          }))
        }
      }
    ]
  };

  const cardsHtml = landing.docs.length
    ? landing.docs.slice(0, CARD_LIMIT).map(d => `
        <article class="doc-card resource-card">
          <div class="doc-card-head">
            <div class="doc-card-subject">
              <span class="doc-subject-name">${escapeHtml(d.subject)}</span>
              <span class="doc-grade-tag">Lớp ${escapeHtml(d.grade)}</span>
            </div>
            <div class="doc-card-flags">
              ${d.hot ? '<span class="badge badge-hot"><span class="badge-dot" aria-hidden="true"></span>HOT</span>' : ''}
            </div>
          </div>
          <div class="doc-card-body">
            <h2 class="doc-card-title"><a class="doc-title-link" href="${escapeHtml(documentRelativePath(d.slug))}">${escapeHtml(d.title)}</a></h2>
            <p class="doc-card-desc">${escapeHtml(d.desc)}</p>
            <div class="doc-card-meta">
              <span class="meta-chip">${escapeHtml(d.type)}</span>
              ${d.primaryExam ? `<span class="meta-chip meta-chip-exam">${escapeHtml(d.primaryExam.short)}</span>` : ''}
              <span class="meta-chip meta-chip-file">${escapeHtml(d.file)}</span>
            </div>
          </div>
          <div class="doc-card-foot">
            <a class="doc-cta" href="${escapeHtml(documentRelativePath(d.slug))}">Xem tài liệu <span class="cta-arrow" aria-hidden="true">→</span></a>
            ${d.downloadUrl ? `<a class="doc-dl-btn" href="${escapeHtml(d.downloadUrl)}" target="_blank" rel="noopener noreferrer">Tải</a>` : ''}
          </div>
        </article>`).join('')
    : `<div class="state-box"><h3>Chưa có tài liệu trong danh mục này</h3><p>Kho tài liệu đang được cập nhật. Bạn có thể khám phá toàn bộ học liệu miễn phí hoặc đề xuất tài liệu cần tìm.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px"><a class="btn btn-primary" href="/danh-muc">Mở kho tài liệu</a><a class="btn btn-secondary" href="/lien-he?topic=request">Đề xuất tài liệu</a></div></div>`;

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <base href="/" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="robots" content="${robots}" />
  <meta name="description" content="${escapeHtml(landing.description)}" />
  <link rel="canonical" href="${escapeHtml(landing.canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${SITE_NAME}" />
  <meta property="og:title" content="${escapeHtml(landing.title)}" />
  <meta property="og:description" content="${escapeHtml(landing.description)}" />
  <meta property="og:url" content="${escapeHtml(landing.canonical)}" />
  <meta property="og:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(landing.title)}" />
  <meta name="twitter:description" content="${escapeHtml(landing.description)}" />
  <meta name="twitter:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}" />
  <meta name="theme-color" content="#F5F8FC" />
  <link rel="icon" href="/favicon-32x32.png?v=5" type="image/png" sizes="32x32" />
  <link rel="icon" href="/favicon-16x16.png?v=5" type="image/png" sizes="16x16" />
  <link rel="shortcut icon" href="/favicon.ico?v=5" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=5" sizes="180x180" />
  <link rel="manifest" href="/site.webmanifest" />
  <title>${escapeHtml(landing.title)}</title>
  <script type="application/ld+json">${safeJsonLd(schema)}</script>
  <script src="/hdt-theme.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/styles.css" />
  <link rel="stylesheet" href="/hdt-ecosystem.css" />
</head>
<body>
  <a class="skip-link" href="#main-content">Bỏ qua đến nội dung chính</a>
  <header class="header" id="header">
    <div class="container nav-wrap">
      <a class="brand" href="/" aria-label="HDT Study — Trang chủ">
        <img class="brand-lockup brand-lockup-light" src="/hdt-study-lockup-light.webp?v=5" alt="HDT Study" width="150" height="36" decoding="async" />
        <img class="brand-lockup brand-lockup-dark" src="/hdt-study-lockup-dark.webp?v=5" alt="" aria-hidden="true" width="150" height="36" decoding="async" />
      </a>
      <nav class="desktop-nav" aria-label="Điều hướng chính">
        <a href="/danh-muc">Kho tài liệu</a>
        <a href="/ky-thi">Đề thi &amp; kỳ thi</a>
        <a href="/mon-hoc">Môn học</a>
        <a href="/bai-viet.html">Góc học tập</a>
        <a href="/lien-he">Hỗ trợ &amp; Liên hệ</a>
      </nav>
      <div class="nav-actions">
        <button class="nav-search-trigger" id="navSearchBtn" type="button" data-open-search aria-label="Tìm kiếm nhanh toàn trang (Ctrl+K)"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><span>Tìm nhanh</span><kbd>Ctrl K</kbd></button>
        <a class="nav-library-link" href="/tai-lieu-cua-toi.html" aria-label="Tài liệu của tôi"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v16l-6-3.8-6 3.8v-16Z"/></svg><span class="nav-lib-text">Của tôi</span><span class="nav-badge-count" data-library-badge hidden>0</span></a>
        <button class="btn-icon" id="themeToggle" type="button" data-theme-toggle aria-label="Chuyển giao diện sáng/tối"><span class="theme-ico"></span></button>
        <a class="zalo-btn" href="https://zalo.me/0976366683" target="_blank" rel="noopener noreferrer">Zalo HDT</a>
        <button class="btn-icon menu-btn" id="menuBtn" type="button" aria-label="Mở menu điều hướng" aria-expanded="false" aria-controls="mobileDrawer"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
      </div>
    </div>
  </header>

  <div class="mobile-drawer" id="mobileDrawer" aria-hidden="true">
    <div class="mobile-drawer-backdrop" id="mobileDrawerBackdrop"></div>
    <aside class="mobile-drawer-panel" role="dialog" aria-modal="true" aria-label="Menu điều hướng di động">
      <div class="mobile-drawer-head">
        <a class="brand" href="/" aria-label="HDT Study — Trang chủ"><img class="brand-lockup brand-lockup-light" src="/hdt-study-lockup-light.webp?v=5" alt="HDT Study" width="134" height="32" decoding="async" /><img class="brand-lockup brand-lockup-dark" src="/hdt-study-lockup-dark.webp?v=5" alt="" aria-hidden="true" width="134" height="32" decoding="async" /></a>
        <button class="btn-icon" id="mobileDrawerClose" type="button" aria-label="Đóng menu"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      </div>
      <div class="mobile-drawer-body">
        <nav class="drawer-nav" aria-label="Menu di động">
          <a href="/">Trang chủ <span>→</span></a>
          <a href="/danh-muc">Kho tài liệu <span>→</span></a>
          <a href="/tai-lieu-cua-toi.html">Tài liệu của tôi <span>→</span></a>
          <a href="/ky-thi">Đề thi &amp; kỳ thi <span>→</span></a>
          <a href="/mon-hoc">Môn học THPT <span>→</span></a>
          <a href="/bai-viet.html">Góc học tập <span>→</span></a>
          <a href="/lien-he">Hỗ trợ &amp; Liên hệ <span>→</span></a>
        </nav>
      </div>
    </aside>
  </div>

  <main id="main-content">
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumb" aria-label="Đường dẫn">
          <a href="/">Trang chủ</a>
          <span class="breadcrumb-sep" aria-hidden="true">/</span>
          <a href="${escapeHtml(landing.parentHref)}">${escapeHtml(landing.parentName)}</a>
          <span class="breadcrumb-sep" aria-hidden="true">/</span>
          <span>${escapeHtml(landing.crumb)}</span>
        </nav>
        <span class="section-kicker">DANH MỤC HỌC LIỆU MIỄN PHÍ · ${landing.count} TÀI LIỆU</span>
        <h1>${escapeHtml(landing.h1)}</h1>
        <p class="page-hero-lead">${escapeHtml(landing.description)}</p>
        <div class="filter-row" style="margin-top:16px">
          <a class="btn btn-primary" href="${escapeHtml(landing.filterHref)}">Lọc &amp; tìm nâng cao (${landing.count}) →</a>
          <a class="btn btn-secondary" href="/danh-muc">Mở toàn bộ kho tài liệu</a>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:28px">
      <div class="container">
        <div class="resource-grid">${cardsHtml}</div>
        ${renderMoreDocuments(landing.docs)}
        ${landing.count > CARD_LIMIT ? `<div class="section-actions-center"><a class="btn btn-primary" href="${escapeHtml(landing.filterHref)}">Xem đủ ${landing.count} tài liệu trong bộ lọc nâng cao →</a></div>` : ''}

        ${siblingLinks.length ? `
        <section style="margin-top:44px;padding-top:26px;border-top:1px solid var(--line)" aria-labelledby="relatedCatsHeading">
          <h2 id="relatedCatsHeading" style="font-size:18px;margin:0 0 12px">Danh mục học liệu liên quan</h2>
          <div class="filter-row">
            ${siblingLinks.map(s => `<a class="chip" href="/hoc-lieu/${escapeHtml(s.slug)}">${escapeHtml(s.crumb)} (${s.count}) →</a>`).join('')}
          </div>
        </section>` : ''}
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="container footer-grid">
      <div><a class="brand" href="/" aria-label="HDT Study — Trang chủ"><img class="brand-lockup brand-lockup-light" src="/hdt-study-lockup-light.webp?v=5" alt="HDT Study" width="167" height="40" decoding="async" /><img class="brand-lockup brand-lockup-dark" src="/hdt-study-lockup-dark.webp?v=5" alt="" aria-hidden="true" width="167" height="40" decoding="async" /></a><p class="footer-copy">Thư viện tài liệu ôn thi THPT, ĐGNL và ĐGTD miễn phí dành cho học sinh Việt Nam.</p><div class="footer-social-row" aria-label="Mạng xã hội chính thức HDT"><a class="footer-social-btn is-facebook" href="${HDT_SOCIAL_URLS.facebook}" target="_blank" rel="noopener noreferrer" data-hdt-social="facebook" data-community-id="social-facebook" data-placement="footer" aria-label="Theo dõi Facebook chính thức của HDT (mở tab mới)" title="Facebook HDT"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.2h2.4l.4-2.8h-2.8V9.2c0-.8.2-1.4 1.4-1.4h1.5V5.3c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8V11H8.1v2.8h2.4V21h3Z"/></svg></a><a class="footer-social-btn is-tiktok" href="${HDT_SOCIAL_URLS.tiktok}" target="_blank" rel="noopener noreferrer" data-hdt-social="tiktok" data-community-id="social-tiktok" data-placement="footer" aria-label="Khám phá kênh TikTok chính thức của HDT (mở tab mới)" title="TikTok @hdt.education"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.8 6.4a4.5 4.5 0 0 0 2.7 1V10a7.1 7.1 0 0 1-2.8-.6v5.4a5.4 5.4 0 1 1-4.6-5.3v2.7a2.8 2.8 0 1 0 2 2.7V3.5h2.7v2.9Z"/></svg></a><a class="footer-social-btn is-youtube" href="${HDT_SOCIAL_URLS.youtube}" target="_blank" rel="noopener noreferrer" data-hdt-social="youtube" data-community-id="social-youtube" data-placement="footer" aria-label="Đăng ký kênh YouTube chính thức của HDT (mở tab mới)" title="YouTube @HDT1704"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 7.4a2.7 2.7 0 0 0-1.9-1.9C18 5 12 5 12 5s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 9.1 2 12 2 12s0 2.9.4 4.6a2.7 2.7 0 0 0 1.9 1.9C6 19 12 19 12 19s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.6.4-4.6s0-2.9-.4-4.6ZM10 15V9l5.2 3-5.2 3Z"/></svg></a></div></div>
      <div class="footer-col"><h4>Khám phá</h4><a href="/danh-muc">Kho tài liệu</a><a href="/tai-lieu-cua-toi.html">Tài liệu của tôi</a><a href="/ky-thi">Đề thi &amp; kỳ thi</a><a href="/mon-hoc">Môn học THPT</a><a href="/bai-viet.html">Góc học tập</a></div>
      <div class="footer-col"><h4>Cộng đồng</h4><a href="https://www.facebook.com/groups/331305393251199" target="_blank" rel="noopener noreferrer">Nhóm Facebook HDT ↗</a><a href="/#cong-dong">Nhóm Zalo học tập</a><button class="footer-link-btn" type="button" data-open-donate>Ủng hộ duy trì HDT</button><a href="${HDT_EXAM_ORIGIN}" target="_blank" rel="noopener noreferrer" data-hdt-exam-link>Luyện đề trên HDT Exam ↗</a><a href="${HDT_UNI_ORIGIN}" target="_blank" rel="noopener noreferrer" data-hdt-uni-link>Tính điểm trên HDT Uni ↗</a></div>
      <div class="footer-col"><h4>Hỗ trợ &amp; Pháp lý</h4><a class="footer-zalo" href="https://zalo.me/0976366683" target="_blank" rel="noopener noreferrer">Zalo: 0976 366 683 ↗</a><a href="/lien-he">Hỗ trợ &amp; Liên hệ</a><a href="/ban-quyen">Bản quyền</a><a href="/chinh-sach-bao-mat">Bảo mật</a><a href="/dieu-khoan">Điều khoản</a></div>
    </div>
    <div class="container footer-bottom"><span>© <span id="year"></span> HDT Study. All rights reserved.</span><span>Xây dựng cho học sinh Việt Nam.</span></div>
  </footer>
  <script src="/config.js"></script>
  <script src="/hdt-core.js"></script>
  <script src="/hdt-library.js"></script>
  <script src="/hdt-search.js"></script>
  <script src="/hdt-ecosystem.js"></script>
  <script src="/hdt-pwa.js"></script>
  <script src="/hdt-donate.js"></script>
  <script src="/hdt-analytics.js" defer></script>
</body>
</html>`;
}
