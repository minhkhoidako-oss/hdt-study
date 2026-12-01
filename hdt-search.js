/* HDT Study V2.0 — Smart Search 2.0 Engine, Autocomplete & Global Command Search
 * Zero dependencies · Accent-insensitive Vietnamese matching · Keyboard accessible
 */
(function (global) {
  'use strict';

  const H = global.HDT;
  if (!H) return;

  const RECENT_KEY = 'hdt_recent_searches_v2';
  const MAX_RECENT = 4;

  const POPULAR_QUERIES = [
    { label: 'Toán 12', hint: 'Môn & lớp', query: 'Toán 12' },
    { label: 'Đề thi thử', hint: 'Luyện đề', query: 'đề thi thử' },
    { label: 'V-ACT', hint: 'ĐGNL ĐHQG-HCM', query: 'V-ACT' },
    { label: 'HSA', hint: 'ĐGNL ĐHQGHN', query: 'HSA' },
    { label: 'TSA', hint: 'ĐGTD Bách Khoa', query: 'TSA' },
    { label: 'Vật Lý 12', hint: 'Chuyên đề & đề', query: 'Vật Lý 12' },
    { label: 'Lịch Sử 12', hint: 'Tổng ôn', query: 'Lịch Sử 12' },
    { label: 'Chuyên đề', hint: 'Dạng tài liệu', query: 'Chuyên đề' }
  ];

  // Directional synonyms: broad queries expand, specific exams stay strict
  const SEARCH_ALIASES = [
    { id: 'dgnl', triggers: ['dgnl', 'danh gia nang luc'], variants: ['dgnl', 'danh gia nang luc', 'v act', 'vact', 'hsa', 'hsca', 'h sca', 'spt'] },
    { id: 'dgtd', triggers: ['dgtd', 'danh gia tu duy', 'tsa'], variants: ['dgtd', 'danh gia tu duy', 'tsa'] },
    { id: 'vact', triggers: ['v act', 'vact', 'dhqg hcm'], variants: ['v act', 'vact', 'dhqg hcm'] },
    { id: 'hsa', triggers: ['hsa', 'dhqg hn', 'dhqg ha noi'], variants: ['hsa', 'dhqg hn'] },
    { id: 'hsca', triggers: ['hsca', 'h sca'], variants: ['hsca', 'h sca'] },
    { id: 'spt', triggers: ['spt', 'su pham ha noi'], variants: ['spt', 'dgnl spt'] },
    { id: 'thptqg', triggers: ['thptqg', 'thpt', 'tn thpt', 'tot nghiep thpt', 'thi tot nghiep'], variants: ['thptqg', 'thpt', 'tn thpt', 'tot nghiep thpt'] },
    { id: 'sub-van', triggers: ['van', 'ngu van'], variants: ['ngu van', 'van'] },
    { id: 'sub-anh', triggers: ['anh', 'tieng anh', 'english'], variants: ['tieng anh', 'anh', 'english'] },
    { id: 'sub-ly', triggers: ['ly', 'li', 'vat ly', 'vat li'], variants: ['vat ly', 'vat li'] },
    { id: 'sub-hoa', triggers: ['hoa', 'hoa hoc'], variants: ['hoa hoc', 'hoa'] },
    { id: 'sub-sinh', triggers: ['sinh', 'sinh hoc'], variants: ['sinh hoc', 'sinh'] },
    { id: 'sub-su', triggers: ['su', 'lich su'], variants: ['lich su', 'su'] },
    { id: 'sub-dia', triggers: ['dia', 'dia ly', 'dia li'], variants: ['dia ly', 'dia'] },
    { id: 'sub-gdcd', triggers: ['gdcd', 'gdktpl', 'gdkt pl'], variants: ['gdkt pl', 'gdktpl'] },
    { id: 'sub-tin', triggers: ['tin', 'tin hoc'], variants: ['tin hoc'] }
  ].map(g => ({
    ...g,
    triggers: g.triggers.map(H.normalizeText),
    variants: g.variants.map(H.normalizeText)
  }));

  const GENERIC_TERMS = new Set(['pdf', 'tai', 'lieu', 'mien', 'phi', 'free', 'hdt', 'study', 'mon']);
  const indexCache = new WeakMap();

  function editDistanceLE1(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, diff = 0;
    while (i < a.length && j < b.length) {
      if (a[i] !== b[j]) {
        if (++diff > 1) return false;
        if (a.length > b.length) i++;
        else if (b.length > a.length) j++;
        else { i++; j++; }
      } else { i++; j++; }
    }
    if (i < a.length || j < b.length) diff++;
    return diff <= 1;
  }

  function includesPhrase(text, phrase) {
    return Boolean(text && phrase) && (` ${text} `).includes(` ${phrase} `);
  }

  function buildConcepts(query) {
    const tokens = H.normalizeText(query).split(' ').filter(Boolean);
    const concepts = [];
    const used = new Set();
    let i = 0;

    while (i < tokens.length) {
      let best = null;
      SEARCH_ALIASES.forEach((group, groupIndex) => {
        group.triggers.forEach(trigger => {
          const tTokens = trigger.split(' ');
          if (i + tTokens.length > tokens.length) return;
          const ok = tTokens.every((tok, off) => tokens[i + off] === tok);
          if (ok && (!best || tTokens.length > best.length)) {
            best = { group, groupIndex, length: tTokens.length, label: trigger };
          }
        });
      });

      if (best) {
        if (!used.has(best.groupIndex)) {
          concepts.push({ label: best.label, variants: best.group.variants });
          used.add(best.groupIndex);
        }
        i += best.length;
        continue;
      }

      const tok = tokens[i++];
      if (GENERIC_TERMS.has(tok)) continue;
      concepts.push({ label: tok, variants: [tok] });
    }
    return concepts;
  }

  function getDocIndex(r) {
    const cached = indexCache.get(r);
    if (cached) return cached;

    const examLabels = (r.examCodes || [])
      .map(code => {
        const ex = H.EXAM_MAP[code];
        return ex ? `${code} ${ex.short} ${ex.name} ${ex.org}` : code;
      })
      .join(' ');

    const fieldValues = [
      ['title', r.title, 14],
      ['exam', `${r.exam || ''} ${examLabels}`, 12],
      ['subject', r.subject, 11],
      ['type', r.type, 9],
      ['grade', `lop ${r.grade || ''} ${r.grade || ''}`, 8],
      ['tags', `${r.tags || ''} ${r.keywords || ''}`, 7],
      ['slug', r.slug, 5],
      ['desc', r.desc, 3.5]
    ];

    const fields = fieldValues.map(([name, val, weight]) => {
      const text = H.normalizeText(val || '');
      const words = text ? text.split(' ').filter(Boolean) : [];
      return { name, text, padded: text ? ` ${text} ` : '', words, wordSet: new Set(words), weight };
    });

    const allText = fields.map(f => f.text).filter(Boolean).join(' ');
    const idx = {
      fields,
      title: fields[0].text,
      titlePadded: fields[0].padded,
      exam: fields[1].text,
      examPadded: fields[1].padded,
      subject: fields[2].text,
      subjectPadded: fields[2].padded,
      type: fields[3].text,
      typePadded: fields[3].padded,
      allText,
      allPadded: allText ? ` ${allText} ` : ''
    };
    indexCache.set(r, idx);
    return idx;
  }

  function tokenScore(term, words, wordSet) {
    if (wordSet && wordSet.has(term)) return 10;
    const tLen = term.length;
    let best = 0;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (w === term) return 10;
      if (tLen >= 2 && w.startsWith(term)) {
        const s = tLen >= 4 ? 7.5 : 6.5;
        if (s > best) best = s;
      } else if (tLen >= 4 && w.length >= 4 && term.startsWith(w)) {
        if (6 > best) best = 6;
      } else if (best < 5 && tLen >= 4 && w.length >= 4 && Math.abs(tLen - w.length) <= 1 && editDistanceLE1(term, w)) {
        best = 5;
      }
    }
    return best;
  }

  function prepareQuery(query) {
    const nq = H.normalizeText(query);
    if (!nq) return null;
    const rawConcepts = buildConcepts(nq);
    const concepts = rawConcepts.map(c => ({
      label: c.label,
      variants: c.variants.map(v => {
        const norm = H.normalizeText(v);
        const toks = norm ? norm.split(' ').filter(Boolean) : [];
        return { norm, padded: norm ? ` ${norm} ` : '', toks, isMulti: toks.length > 1 };
      }).filter(v => v.norm)
    }));
    return { nq, nqPadded: ` ${nq} `, concepts };
  }

  function variantFieldScorePrepared(v, field) {
    if (!v.norm || !field.text) return 0;
    if (field.padded.includes(v.padded)) {
      return field.weight * (v.isMulti ? 1.3 : 1.15);
    }
    if (v.isMulti) {
      let minScore = 10;
      for (let i = 0; i < v.toks.length; i++) {
        const s = tokenScore(v.toks[i], field.words, field.wordSet);
        if (!s) return 0;
        if (s < minScore) minScore = s;
      }
      return field.weight * (minScore / 10) * 0.74;
    }
    return field.weight * tokenScore(v.norm, field.words, field.wordSet) / 10;
  }

  function scorePrepared(r, pq) {
    if (!pq) return 0;
    const { nq, nqPadded, concepts } = pq;
    if (!concepts.length) return 1;
    const idx = getDocIndex(r);

    let total = 0;
    let matched = 0;
    for (let c = 0; c < concepts.length; c++) {
      const variants = concepts[c].variants;
      let best = 0;
      for (let v = 0; v < variants.length; v++) {
        const variant = variants[v];
        for (let f = 0; f < idx.fields.length; f++) {
          const field = idx.fields[f];
          // Upper-bound prune: even max multiplier 1.3x cannot beat current best
          if (field.weight * 1.3 <= best) continue;
          const s = variantFieldScorePrepared(variant, field);
          if (s > best) best = s;
        }
      }
      if (best > 0) {
        matched++;
        total += best;
      }
    }

    if (!matched) return 0;
    const coverage = matched / concepts.length;
    if (concepts.length > 1 && coverage < 0.6) return 0;
    total *= 0.45 + 0.55 * coverage;

    if (idx.titlePadded.includes(nqPadded)) total += 52;
    else if (nq.length >= 3 && idx.title.includes(nq)) total += 28;
    if (idx.subjectPadded.includes(nqPadded)) total += 30;
    if (idx.examPadded.includes(nqPadded)) total += 32;
    if (idx.typePadded.includes(nqPadded)) total += 18;
    if (idx.allPadded.includes(nqPadded)) total += 8;
    if (matched === concepts.length) total += 18;
    return total;
  }

  function score(r, query) {
    const pq = prepareQuery(query);
    return pq ? scorePrepared(r, pq) : 0;
  }

  function search(docs, query) {
    const list = Array.isArray(docs) ? docs : [];
    const pq = prepareQuery(query);
    if (!pq) return list;

    const scored = [];
    for (let i = 0; i < list.length; i++) {
      const s = scorePrepared(list[i], pq);
      if (s > 0) scored.push({ doc: list[i], score: s });
    }
    scored.sort((a, b) =>
      b.score - a.score ||
      Number(b.doc.featured) - Number(a.doc.featured) ||
      Number(b.doc.hot) - Number(a.doc.hot) ||
      String(a.doc.title).localeCompare(String(b.doc.title), 'vi')
    );
    return scored.map(x => x.doc);
  }

  // Safe diacritic-preserving keyword highlighter
  function highlight(text, query) {
    const raw = String(text ?? '');
    const nq = H.normalizeText(query);
    if (!raw || !nq) return H.escapeHtml(raw);

    // Build 1-to-1 base char string matching original UTF-16 indices
    const baseChars = [];
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      const base = ch.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
      baseChars.push(base[0] || ' ');
    }
    const flat = baseChars.join('');

    const rawTokens = nq.split(' ').filter(t => t.length >= 2 || /^\d+$/.test(t));
    if (!rawTokens.length) return H.escapeHtml(raw);

    const ranges = [];
    rawTokens.forEach(tok => {
      let pos = 0;
      while (pos < flat.length) {
        const idx = flat.indexOf(tok, pos);
        if (idx === -1) break;
        ranges.push([idx, idx + tok.length]);
        pos = idx + tok.length;
      }
    });

    if (!ranges.length) return H.escapeHtml(raw);
    ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);

    const merged = [ranges[0]];
    for (let i = 1; i < ranges.length; i++) {
      const prev = merged[merged.length - 1];
      if (ranges[i][0] <= prev[1]) {
        prev[1] = Math.max(prev[1], ranges[i][1]);
      } else {
        merged.push(ranges[i]);
      }
    }

    let out = '';
    let cursor = 0;
    for (let i = 0; i < merged.length; i++) {
      const [start, end] = merged[i];
      if (start > cursor) out += H.escapeHtml(raw.slice(cursor, start));
      out += `<mark class="hdt-hl">${H.escapeHtml(raw.slice(start, end))}</mark>`;
      cursor = end;
    }
    if (cursor < raw.length) out += H.escapeHtml(raw.slice(cursor));
    return out;
  }

  // Recent searches (localStorage)
  function getRecent() {
    try {
      const arr = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter(x => typeof x === 'string' && x.trim()).slice(0, MAX_RECENT) : [];
    } catch (e) {
      return [];
    }
  }

  function addRecent(q) {
    const clean = String(q || '').trim();
    if (clean.length < 2) return;
    try {
      const prev = getRecent().filter(x => H.normalizeText(x) !== H.normalizeText(clean));
      prev.unshift(clean);
      localStorage.setItem(RECENT_KEY, JSON.stringify(prev.slice(0, MAX_RECENT)));
    } catch (e) {}
  }

  function clearRecent() {
    try { localStorage.removeItem(RECENT_KEY); } catch (e) {}
  }

  function countStats(docs) {
    const subCounts = {};
    const examCounts = Object.fromEntries(H.EXAMS.map(e => [e.code, 0]));
    (docs || []).forEach(d => {
      const sk = H.normalizeText(d.subject);
      subCounts[sk] = (subCounts[sk] || 0) + 1;
      (d.examCodes || []).forEach(c => {
        if (c in examCounts) examCounts[c]++;
      });
    });
    return { subCounts, examCounts };
  }

  function suggest(docs, query) {
    const list = Array.isArray(docs) ? docs : [];
    const q = String(query || '').trim();
    const nq = H.normalizeText(q);
    const { subCounts, examCounts } = countStats(list);

    if (!nq) {
      return {
        isEmptyQuery: true,
        recent: getRecent(),
        popular: POPULAR_QUERIES.slice(0, 6),
        docs: [],
        subjects: [],
        exams: [],
        tags: [],
        totalDocs: list.length
      };
    }

    const matchedDocs = search(list, q);
    const topDocs = matchedDocs.slice(0, 5);

    const matchedSubjects = H.SUBJECTS.filter(s => {
      const ns = H.normalizeText(`${s.name} ${s.subtitle}`);
      return ns.includes(nq) || nq.split(' ').some(t => t.length >= 2 && ns.includes(t));
    }).map(s => ({
      ...s,
      count: subCounts[H.normalizeText(s.name)] || 0
    })).slice(0, 3);

    const matchedExams = H.EXAMS.filter(e => {
      const ne = H.normalizeText(`${e.code} ${e.short} ${e.name} ${e.org} ${e.desc}`);
      if (ne.includes(nq)) return true;
      const tokens = nq.split(' ').filter(t => t.length >= 2);
      if (nq === 'dgnl' || nq.includes('danh gia nang luc')) return ['v-act', 'hsa', 'spt', 'hsca'].includes(e.code);
      if (nq === 'dgtd' || nq.includes('danh gia tu duy')) return e.code === 'tsa';
      return tokens.some(t => ne.includes(t));
    }).map(e => ({
      ...e,
      count: examCounts[e.code] || 0
    })).slice(0, 3);

    const matchedTags = POPULAR_QUERIES.filter(p => {
      const np = H.normalizeText(`${p.label} ${p.hint} ${p.query}`);
      return np.includes(nq) && H.normalizeText(p.query) !== nq;
    }).slice(0, 3);

    return {
      isEmptyQuery: false,
      recent: [],
      popular: [],
      docs: topDocs,
      subjects: matchedSubjects,
      exams: matchedExams,
      tags: matchedTags,
      totalMatches: matchedDocs.length
    };
  }

  function renderDropdownHtml(res, query, opts) {
    const o = opts || {};
    const q = String(query || '').trim();
    const parts = [];

    if (res.isEmptyQuery) {
      if (res.recent.length) {
        parts.push(`
          <div class="ac-group">
            <div class="ac-group-head">
              <span>Tìm kiếm gần đây</span>
              <button class="ac-clear-recent" type="button" data-ac-clear-recent>Xóa lịch sử</button>
            </div>
            <div class="ac-chips-row">
              ${res.recent.map(r => `<button class="ac-pill ac-item" type="button" role="option" data-ac-action="query" data-ac-value="${H.escapeHtml(r)}"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v6l4 2"/><circle cx="12" cy="12" r="9"/></svg>${H.escapeHtml(r)}</button>`).join('')}
            </div>
          </div>`);
      }
      parts.push(`
        <div class="ac-group">
          <div class="ac-group-head"><span>Truy vấn phổ biến</span></div>
          <div class="ac-chips-row">
            ${res.popular.map(p => `<button class="ac-pill ac-item" type="button" role="option" data-ac-action="query" data-ac-value="${H.escapeHtml(p.query)}">${H.escapeHtml(p.label)}</button>`).join('')}
          </div>
        </div>`);
      parts.push(`
        <div class="ac-group">
          <div class="ac-group-head"><span>Đi nhanh theo kỳ thi</span></div>
          <div class="ac-list">
            ${H.EXAMS.slice(0, 4).map(e => `
              <a class="ac-row ac-item" role="option" href="danh-muc.html?exam=${encodeURIComponent(e.code)}">
                <span class="ac-badge tone-${H.escapeHtml(e.tone)}">${H.escapeHtml(e.short)}</span>
                <span class="ac-row-main"><strong>${H.escapeHtml(e.name)}</strong><small>${H.escapeHtml(e.org)}</small></span>
                <span class="ac-row-end" aria-hidden="true">→</span>
              </a>`).join('')}
          </div>
        </div>`);
      return parts.join('');
    }

    // Priority 1: Matching Documents
    if (res.docs.length) {
      parts.push(`
        <div class="ac-group">
          <div class="ac-group-head"><span>Tài liệu phù hợp</span><small>${res.totalMatches} kết quả</small></div>
          <div class="ac-list">
            ${res.docs.map(d => {
              const exCode = d.examCodes && d.examCodes[0] && H.EXAM_MAP[d.examCodes[0]] ? H.EXAM_MAP[d.examCodes[0]].short : '';
              return `
                <a class="ac-row ac-item" role="option" href="${H.escapeHtml(H.detailUrlFor(d))}">
                  <span class="ac-ico tone-${H.escapeHtml(d.tone)}" aria-hidden="true">${d.icon}</span>
                  <span class="ac-row-main">
                    <strong>${highlight(d.title, q)}</strong>
                    <small>${H.escapeHtml(d.subject)} · Lớp ${H.escapeHtml(d.grade)} · ${H.escapeHtml(d.type)}${exCode ? ` · ${H.escapeHtml(exCode)}` : ''}</small>
                  </span>
                  <span class="ac-row-end" aria-hidden="true">→</span>
                </a>`;
            }).join('')}
          </div>
        </div>`);
    }

    // Priority 2: Matching Subjects
    if (res.subjects.length) {
      parts.push(`
        <div class="ac-group">
          <div class="ac-group-head"><span>Môn học</span></div>
          <div class="ac-list">
            ${res.subjects.map(s => `
              <a class="ac-row ac-item" role="option" href="danh-muc.html?subject=${encodeURIComponent(s.name)}">
                <span class="ac-ico tone-${H.escapeHtml(s.tone)}" aria-hidden="true">${H.ICONS[s.iconKey] || H.ICONS.file}</span>
                <span class="ac-row-main"><strong>${highlight(s.name, q)}</strong><small>${H.escapeHtml(s.subtitle)}</small></span>
                <span class="ac-row-end">${s.count} tài liệu</span>
              </a>`).join('')}
          </div>
        </div>`);
    }

    // Priority 3: Matching Exams
    if (res.exams.length) {
      parts.push(`
        <div class="ac-group">
          <div class="ac-group-head"><span>Kỳ thi</span></div>
          <div class="ac-list">
            ${res.exams.map(e => `
              <a class="ac-row ac-item" role="option" href="danh-muc.html?exam=${encodeURIComponent(e.code)}">
                <span class="ac-badge tone-${H.escapeHtml(e.tone)}">${H.escapeHtml(e.short)}</span>
                <span class="ac-row-main"><strong>${highlight(e.name, q)}</strong><small>${H.escapeHtml(e.org)}</small></span>
                <span class="ac-row-end">${e.count} tài liệu</span>
              </a>`).join('')}
          </div>
        </div>`);
    }

    // Priority 4: Quick Tags / Popular Queries
    if (res.tags.length) {
      parts.push(`
        <div class="ac-group">
          <div class="ac-group-head"><span>Gợi ý tìm nhanh</span></div>
          <div class="ac-chips-row">
            ${res.tags.map(t => `<button class="ac-pill ac-item" type="button" role="option" data-ac-action="query" data-ac-value="${H.escapeHtml(t.query)}">${highlight(t.label, q)}</button>`).join('')}
          </div>
        </div>`);
    }

    if (!parts.length) {
      return `
        <div class="ac-empty">
          <strong>Không có gợi ý khớp “${H.escapeHtml(q)}”</strong>
          <span>Thử từ khóa ngắn hơn như “Toán 12”, “V-ACT”, “HSA”, “TSA”, “đề thi thử”.</span>
        </div>`;
    }

    // Footer CTA to view all results
    if (res.totalMatches > 0) {
      const footerHref = `danh-muc.html?q=${encodeURIComponent(q)}`;
      const actionAttr = o.inlineSubmit ? 'data-ac-action="submit"' : '';
      parts.push(`
        <div class="ac-foot">
          <a class="ac-foot-link ac-item" role="option" href="${footerHref}" ${actionAttr}>
            Xem tất cả <strong>${res.totalMatches}</strong> kết quả cho “${H.escapeHtml(q)}” →
          </a>
        </div>`);
    }

    return parts.join('');
  }

  function attachAutocomplete(options) {
    const input = options.input;
    const container = options.container;
    if (!input || !container) return null;

    let dropdown = container.querySelector('.ac-dropdown');
    if (!dropdown) {
      dropdown = document.createElement('div');
      dropdown.className = 'ac-dropdown';
      dropdown.setAttribute('role', 'listbox');
      dropdown.hidden = true;
      container.appendChild(dropdown);
    }

    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');

    let activeIndex = -1;
    let debounceTimer = null;

    function items() {
      return [...dropdown.querySelectorAll('.ac-item')];
    }

    function setActive(idx) {
      const all = items();
      all.forEach((el, i) => {
        const active = i === idx;
        el.classList.toggle('is-active', active);
        el.setAttribute('aria-selected', String(active));
      });
      activeIndex = idx;
      if (idx >= 0 && all[idx]) {
        all[idx].scrollIntoView({ block: 'nearest' });
      }
    }

    function open() {
      const docs = typeof options.getDocs === 'function' ? options.getDocs() : [];
      const res = suggest(docs, input.value);
      dropdown.innerHTML = renderDropdownHtml(res, input.value, { inlineSubmit: Boolean(options.onSubmit) });
      dropdown.hidden = false;
      container.classList.add('ac-open');
      input.setAttribute('aria-expanded', 'true');
      activeIndex = -1;
    }

    function close() {
      dropdown.hidden = true;
      container.classList.remove('ac-open');
      input.setAttribute('aria-expanded', 'false');
      activeIndex = -1;
    }

    function scheduleRender() {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(open, 70);
    }

    input.addEventListener('focus', open);
    input.addEventListener('input', scheduleRender);

    input.addEventListener('keydown', e => {
      const isOpen = !dropdown.hidden;
      const all = isOpen ? items() : [];

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!isOpen) { open(); return; }
        if (all.length) setActive((activeIndex + 1) % all.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen) return;
        if (all.length) setActive(activeIndex <= 0 ? all.length - 1 : activeIndex - 1);
      } else if (e.key === 'Enter') {
        if (isOpen && activeIndex >= 0 && all[activeIndex]) {
          e.preventDefault();
          e.stopImmediatePropagation();
          activateItem(all[activeIndex]);
        } else {
          if (input.value.trim()) addRecent(input.value.trim());
          close();
        }
      } else if (e.key === 'Escape') {
        if (isOpen) {
          e.preventDefault();
          close();
        }
      }
    });

    function activateItem(el) {
      const action = el.dataset.acAction;
      if (action === 'query') {
        const val = el.dataset.acValue || '';
        input.value = val;
        addRecent(val);
        close();
        if (typeof options.onSubmit === 'function') options.onSubmit(val);
        else location.href = `danh-muc.html?q=${encodeURIComponent(val)}`;
        return;
      }
      if (action === 'submit') {
        const val = input.value.trim();
        if (val) addRecent(val);
        close();
        if (typeof options.onSubmit === 'function') options.onSubmit(val);
        else location.href = `danh-muc.html?q=${encodeURIComponent(val)}`;
        return;
      }
      if (el.tagName === 'A' && el.href) {
        if (input.value.trim()) addRecent(input.value.trim());
        close();
        location.href = el.href;
      }
    }

    dropdown.addEventListener('mousedown', e => {
      // Prevent input blur before click registers
      e.preventDefault();
    });

    dropdown.addEventListener('click', e => {
      if (e.target.closest('[data-ac-clear-recent]')) {
        clearRecent();
        open();
        return;
      }
      const item = e.target.closest('.ac-item');
      if (!item) return;
      if (item.dataset.acAction) {
        e.preventDefault();
        activateItem(item);
      } else if (item.tagName === 'A') {
        if (input.value.trim()) addRecent(input.value.trim());
        close();
      }
    });

    document.addEventListener('click', e => {
      if (!container.contains(e.target)) close();
    });

    return { open, close, refresh: () => { if (!dropdown.hidden) open(); } };
  }

  // Global Command Search Modal (Ctrl+K / Header Search Button on all pages)
  let cmdModal = null;
  let cmdDocs = [];
  let cmdLoaded = false;
  let cmdActive = -1;
  let cmdPrevFocus = null;

  function ensureCommandModal() {
    if (cmdModal) return cmdModal;
    cmdModal = document.createElement('div');
    cmdModal.className = 'cmd-modal';
    cmdModal.id = 'hdtCommandSearch';
    cmdModal.setAttribute('aria-hidden', 'true');
    cmdModal.innerHTML = `
      <div class="cmd-backdrop" data-cmd-close></div>
      <section class="cmd-panel" role="dialog" aria-modal="true" aria-label="Tìm kiếm nhanh toàn trang">
        <div class="cmd-input-row">
          <svg class="ui-icon cmd-search-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
          <input id="cmdSearchInput" type="search" placeholder="Tìm tài liệu, môn học, lớp, kỳ thi (V-ACT, HSA, TSA)..." autocomplete="off" spellcheck="false" aria-label="Tìm kiếm toàn trang" />
          <button class="cmd-clear" id="cmdSearchClear" type="button" aria-label="Xóa từ khóa" hidden>×</button>
          <button class="cmd-esc-btn" type="button" data-cmd-close>ESC</button>
        </div>
        <div class="cmd-results" id="cmdSearchResults" role="listbox"></div>
        <div class="cmd-bar-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> Di chuyển · <kbd>Enter</kbd> Chọn · <kbd>Esc</kbd> Đóng</span>
          <a href="danh-muc.html">Mở Kho tài liệu →</a>
        </div>
      </section>`;
    document.body.appendChild(cmdModal);

    const input = cmdModal.querySelector('#cmdSearchInput');
    const clearBtn = cmdModal.querySelector('#cmdSearchClear');
    const results = cmdModal.querySelector('#cmdSearchResults');

    function getItems() { return [...results.querySelectorAll('.ac-item')]; }
    function setActive(idx) {
      const all = getItems();
      all.forEach((el, i) => {
        const on = i === idx;
        el.classList.toggle('is-active', on);
        el.setAttribute('aria-selected', String(on));
      });
      cmdActive = idx;
      if (idx >= 0 && all[idx]) all[idx].scrollIntoView({ block: 'nearest' });
    }

    function renderCmd() {
      const q = input.value.trim();
      clearBtn.hidden = !q;
      if (!cmdLoaded && q) {
        results.innerHTML = '<div class="ac-empty"><strong>Đang tải dữ liệu kho tài liệu...</strong><span>Chỉ mất một giây.</span></div>';
        return;
      }
      const res = suggest(cmdDocs, q);
      results.innerHTML = renderDropdownHtml(res, q, { inlineSubmit: false });
      cmdActive = -1;
    }

    let timer = null;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(renderCmd, 60);
    });
    clearBtn.addEventListener('click', () => {
      input.value = '';
      renderCmd();
      input.focus();
    });

    input.addEventListener('keydown', e => {
      const all = getItems();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (all.length) setActive((cmdActive + 1) % all.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (all.length) setActive(cmdActive <= 0 ? all.length - 1 : cmdActive - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (cmdActive >= 0 && all[cmdActive]) {
          const el = all[cmdActive];
          if (el.dataset.acAction === 'query') {
            input.value = el.dataset.acValue || '';
            renderCmd();
            return;
          }
          if (el.href) {
            if (input.value.trim()) addRecent(input.value.trim());
            closeCommandSearch();
            location.href = el.href;
            return;
          }
        }
        const q = input.value.trim();
        if (q) {
          addRecent(q);
          closeCommandSearch();
          location.href = `danh-muc.html?q=${encodeURIComponent(q)}`;
        }
      }
    });

    results.addEventListener('click', e => {
      if (e.target.closest('[data-ac-clear-recent]')) {
        clearRecent();
        renderCmd();
        return;
      }
      const item = e.target.closest('.ac-item');
      if (!item) return;
      if (item.dataset.acAction === 'query') {
        e.preventDefault();
        input.value = item.dataset.acValue || '';
        renderCmd();
        input.focus();
        return;
      }
      if (item.tagName === 'A') {
        if (input.value.trim()) addRecent(input.value.trim());
        closeCommandSearch();
      }
    });

    cmdModal.addEventListener('click', e => {
      if (e.target.matches('[data-cmd-close]')) closeCommandSearch();
    });
    cmdModal._render = renderCmd;
    return cmdModal;
  }

  async function openCommandSearch(initialQuery) {
    const modal = ensureCommandModal();
    cmdPrevFocus = document.activeElement;
    const input = modal.querySelector('#cmdSearchInput');
    if (typeof initialQuery === 'string') input.value = initialQuery;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    modal._render();
    input.focus();
    input.select();

    if (!cmdLoaded) {
      const res = await H.fetchDocuments();
      cmdDocs = res.data || [];
      cmdLoaded = true;
      if (modal.classList.contains('is-open')) modal._render();
    }
  }

  function closeCommandSearch() {
    if (!cmdModal || !cmdModal.classList.contains('is-open')) return;
    cmdModal.classList.remove('is-open');
    cmdModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (cmdPrevFocus && typeof cmdPrevFocus.focus === 'function') cmdPrevFocus.focus();
  }

  function initGlobalShortcuts() {
    document.querySelectorAll('[data-open-search]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        openCommandSearch();
      });
    });

    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdModal && cmdModal.classList.contains('is-open')) closeCommandSearch();
        else openCommandSearch();
        return;
      }
      if (e.key === 'Escape' && cmdModal && cmdModal.classList.contains('is-open')) {
        e.preventDefault();
        closeCommandSearch();
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) return;
        const heroInput = document.getElementById('searchInput') || document.getElementById('libSearch');
        e.preventDefault();
        if (heroInput) {
          heroInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
          heroInput.focus();
        } else {
          openCommandSearch();
        }
      }
    });
  }

  global.HDTSearch = {
    POPULAR_QUERIES,
    score,
    search,
    highlight,
    suggest,
    getRecent,
    addRecent,
    clearRecent,
    attachAutocomplete,
    openCommandSearch,
    closeCommandSearch,
    setDocs: function (docs) {
      if (Array.isArray(docs) && docs.length) {
        cmdDocs = docs;
        cmdLoaded = true;
      }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGlobalShortcuts);
  } else {
    initGlobalShortcuts();
  }
})(window);
