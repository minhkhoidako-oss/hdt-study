/* HDT Study V2.0 — Homepage Controller (Upgrade 02: Smart Search 2.0)
 * Delegates search scoring & autocomplete to shared window.HDTSearch.
 */
(function () {
  'use strict';

  // Keep the existing static homepage intact. Normalize only the seven paths
  // redirected by Pages, preserving search parameters and fragment identifiers.
  const pageRoute = /^\/(danh-muc|mon-hoc|ky-thi|lien-he|ban-quyen|chinh-sach-bao-mat|dieu-khoan)\.html$/;
  for (const link of document.links) {
    if (link.origin === location.origin && pageRoute.test(link.pathname)) {
      link.setAttribute('href', link.pathname.slice(0, -5) + link.search + link.hash);
    }
  }
  const schema = document.querySelector('script[type="application/ld+json"]');
  if (schema) schema.textContent = schema.textContent.replace(/(\/danh-muc)\.html(?=\?q=)/g, '$1');

  const H = window.HDT;
  const S = window.HDTSearch;
  if (!H) return;

  const grid = document.getElementById('resourceGrid');
  const loadMoreBtn = document.getElementById('loadMoreBtn');
  const heroSearchWrap = document.getElementById('heroSearchWrap');
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');
  const searchClear = document.getElementById('searchClear');
  const searchFeedback = document.getElementById('searchFeedback');
  const summaryBar = document.getElementById('homeSearchSummary');
  const subjectFilter = document.getElementById('homeSubjectFilter');
  const examFilter = document.getElementById('homeExamFilter');
  const sheetStatus = document.getElementById('sheetStatus');
  const heroLiveBadge = document.getElementById('heroLiveBadge');
  const syncBtn = document.getElementById('syncBtn');
  const homeSubjectGrid = document.getElementById('homeSubjectGrid');
  const homeExamGrid = document.getElementById('homeExamGrid');
  const recentSection = document.getElementById('recentSection');
  const homeRecentGrid = document.getElementById('homeRecentGrid');

  const docModal = document.getElementById('docModal');
  const docModalClose = document.getElementById('docModalClose');
  const docModalTitle = document.getElementById('docModalTitle');
  const docModalDesc = document.getElementById('docModalDesc');
  const docModalMeta = document.getElementById('docModalMeta');
  const docModalDetails = document.getElementById('docModalDetails');
  const docModalView = document.getElementById('docModalView');
  const docModalDownload = document.getElementById('docModalDownload');
  const docModalFullPage = document.getElementById('docModalFullPage');
  const docModalCopy = document.getElementById('docModalCopy');

  let resourceData = [];
  let activeGrade = 'all';
  let activeQuickType = 'all';
  let activeSubject = '';
  let activeExam = '';
  let activeMode = 'default'; // 'default' | 'latest'
  let shown = 6;
  let query = '';
  let isLoading = true;
  let ac = null;

  // Populate static Exam filter dropdown
  if (examFilter) {
    H.EXAMS.forEach(ex => {
      const opt = document.createElement('option');
      opt.value = ex.code;
      opt.textContent = ex.name;
      examFilter.appendChild(opt);
    });
  }

  function populateSubjectFilter() {
    if (!subjectFilter) return;
    const prev = activeSubject;
    const names = new Set(H.SUBJECTS.map(s => s.name));
    resourceData.forEach(r => { if (r.subject) names.add(r.subject); });
    subjectFilter.innerHTML = '<option value="">Tất cả môn</option>';
    [...names].forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      subjectFilter.appendChild(opt);
    });
    subjectFilter.value = prev;
  }

  function matchesQuickType(r) {
    if (activeQuickType === 'all') return true;
    if (activeQuickType === 'hot') return Boolean(r.hot);
    const t = H.normalizeText(r.type);
    const w = H.normalizeText(activeQuickType);
    if (w === 'de thi') return /de thi|luyen de|thi thu/.test(t);
    if (w === 'chuyen de') return /chuyen de/.test(t);
    if (w === 'tong on') return /tong on|on tap|cong thuc/.test(t);
    return t === w;
  }

  function hasActiveFilters() {
    return Boolean(
      H.normalizeText(query) ||
      activeGrade !== 'all' ||
      activeQuickType !== 'all' ||
      activeSubject ||
      activeExam ||
      activeMode === 'latest'
    );
  }

  function filteredSorted() {
    const base = resourceData.filter(r => {
      if (activeGrade !== 'all' && String(r.grade) !== activeGrade) return false;
      if (activeSubject && H.normalizeText(r.subject) !== H.normalizeText(activeSubject)) return false;
      if (activeExam && !(r.examCodes || []).includes(activeExam)) return false;
      if (!matchesQuickType(r)) return false;
      return true;
    });

    if (!H.normalizeText(query)) {
      return H.sortDocuments(base, activeMode === 'latest' ? 'latest' : 'default', false);
    }

    if (S && typeof S.search === 'function') {
      return S.search(base, query);
    }
    const nq = H.normalizeText(query);
    return base.filter(r => H.normalizeText(`${r.title} ${r.subject} ${r.type} ${r.desc}`).includes(nq));
  }

  function buildLibraryUrl() {
    const p = new URLSearchParams();
    if (query.trim()) p.set('q', query.trim());
    if (activeGrade !== 'all') p.set('grade', activeGrade);
    if (activeSubject) p.set('subject', activeSubject);
    if (activeExam) p.set('exam', activeExam);
    if (activeQuickType === 'hot') p.set('bucket', 'hot');
    else if (activeQuickType !== 'all') p.set('type', activeQuickType);
    const qs = p.toString();
    return qs ? `/danh-muc?${qs}` : '/danh-muc';
  }

  function renderSummaryBar(totalCount) {
    if (!summaryBar) return;
    if (!hasActiveFilters()) {
      summaryBar.hidden = true;
      summaryBar.innerHTML = '';
      return;
    }

    const pills = [];
    if (query.trim()) {
      pills.push(`<button class="active-filter-pill" type="button" data-remove-filter="query">Từ khóa: “${H.escapeHtml(query.trim())}” <span class="pill-x" aria-hidden="true">×</span></button>`);
    }
    if (activeGrade !== 'all') {
      pills.push(`<button class="active-filter-pill" type="button" data-remove-filter="grade">Lớp ${H.escapeHtml(activeGrade)} <span class="pill-x" aria-hidden="true">×</span></button>`);
    }
    if (activeSubject) {
      pills.push(`<button class="active-filter-pill" type="button" data-remove-filter="subject">Môn: ${H.escapeHtml(activeSubject)} <span class="pill-x" aria-hidden="true">×</span></button>`);
    }
    if (activeExam && H.EXAM_MAP[activeExam]) {
      pills.push(`<button class="active-filter-pill" type="button" data-remove-filter="exam">Kỳ thi: ${H.escapeHtml(H.EXAM_MAP[activeExam].short)} <span class="pill-x" aria-hidden="true">×</span></button>`);
    }
    if (activeQuickType !== 'all') {
      pills.push(`<button class="active-filter-pill" type="button" data-remove-filter="type">${activeQuickType === 'hot' ? 'HOT' : H.escapeHtml(activeQuickType)} <span class="pill-x" aria-hidden="true">×</span></button>`);
    }
    if (activeMode === 'latest') {
      pills.push(`<button class="active-filter-pill" type="button" data-remove-filter="mode">Mới cập nhật <span class="pill-x" aria-hidden="true">×</span></button>`);
    }

    summaryBar.hidden = false;
    summaryBar.innerHTML = `
      <div class="search-summary-left">
        <span class="search-summary-count">${totalCount} kết quả</span>
        ${pills.join('')}
      </div>
      <div class="search-summary-actions">
        <a class="chip" href="${H.escapeHtml(buildLibraryUrl())}">Mở trong Kho tài liệu →</a>
        <button class="summary-reset-btn" type="button" data-reset-all>Đặt lại</button>
      </div>`;
  }

  function updateSearchFeedback(count) {
    const hasQ = H.normalizeText(query).length > 0;
    if (searchClear) searchClear.hidden = !hasQ;
    if (!searchFeedback) return;
    if (hasQ) {
      searchFeedback.innerHTML = count
        ? `Tìm thấy <strong>${count}</strong> tài liệu cho “${H.escapeHtml(query)}”.`
        : `Không tìm thấy tài liệu cho “${H.escapeHtml(query)}”. Hãy thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc.`;
      searchFeedback.classList.toggle('is-empty', !count);
    } else {
      searchFeedback.textContent = '';
      searchFeedback.classList.remove('is-empty');
    }
  }

  function renderSubjectsAndExams() {
    const subCounts = {};
    const examCounts = Object.fromEntries(H.EXAMS.map(e => [e.code, 0]));

    resourceData.forEach(r => {
      const sk = H.normalizeText(r.subject);
      subCounts[sk] = (subCounts[sk] || 0) + 1;
      (r.examCodes || []).forEach(code => {
        if (code in examCounts) examCounts[code]++;
      });
    });

    if (homeSubjectGrid) {
      homeSubjectGrid.innerHTML = H.SUBJECTS.map(s => {
        const c = subCounts[H.normalizeText(s.name)] || 0;
        const countLabel = resourceData.length ? `${c} tài liệu` : 'Xem kho';
        return `
          <a class="subject-tile tone-${H.escapeHtml(s.tone)}" href="/danh-muc?subject=${encodeURIComponent(s.name)}">
            <span class="subject-tile-ico" aria-hidden="true">${H.ICONS[s.iconKey] || H.ICONS.file}</span>
            <span class="subject-tile-copy">
              <strong>${H.escapeHtml(s.name)}</strong>
              <small>${H.escapeHtml(s.subtitle)}</small>
            </span>
            <span class="subject-tile-right">
              <span class="subject-count">${countLabel}</span>
              <span class="subject-arrow" aria-hidden="true">→</span>
            </span>
          </a>`;
      }).join('');
    }

    if (homeExamGrid) {
      homeExamGrid.innerHTML = H.EXAMS.map(e => {
        const c = examCounts[e.code] || 0;
        const countLabel = resourceData.length ? `${c} tài liệu` : 'Đang đồng bộ';
        return `
          <a class="exam-tile tone-${H.escapeHtml(e.tone)}" href="/danh-muc?exam=${encodeURIComponent(e.code)}">
            <div class="exam-tile-top">
              <span class="exam-mark">${H.escapeHtml(e.short)}</span>
              <span class="exam-count-pill">${countLabel}</span>
            </div>
            <span class="exam-org">${H.escapeHtml(e.org)}</span>
            <h3>${H.escapeHtml(e.name)}</h3>
            <p>${H.escapeHtml(e.desc)}</p>
            <div class="exam-tile-foot">
              <span>Mở kho ${H.escapeHtml(e.short)}</span>
              <span aria-hidden="true">→</span>
            </div>
          </a>`;
      }).join('');
    }

    // Hero Deck real stats (transparent, zero fabricated numbers)
    const statDocs = document.getElementById('statDocuments');
    if (statDocs) statDocs.textContent = resourceData.length ? String(resourceData.length) : '—';
    const deckTn = document.getElementById('deckCountTn');
    const deckVact = document.getElementById('deckCountVact');
    const deckHsaTsa = document.getElementById('deckCountHsaTsa');
    if (resourceData.length) {
      if (deckTn) deckTn.textContent = `${examCounts['tn-thpt']} tài liệu đang sẵn sàng`;
      if (deckVact) deckVact.textContent = `${examCounts['v-act']} tài liệu ĐHQG-HCM`;
      if (deckHsaTsa) deckHsaTsa.textContent = `HSA ${examCounts.hsa} · TSA ${examCounts.tsa} · SPT ${examCounts.spt} · H-SCA ${examCounts.hsca}`;
    }
  }

  function resetAllFilters() {
    activeGrade = 'all';
    activeQuickType = 'all';
    activeSubject = '';
    activeExam = '';
    activeMode = 'default';
    query = '';
    shown = 6;
    if (searchInput) searchInput.value = '';
    syncFilterControls();
    render();
  }

  function render() {
    if (!grid) return;
    if (isLoading && !resourceData.length) {
      grid.innerHTML = H.renderSkeletonCards(6);
      if (loadMoreBtn) loadMoreBtn.style.display = 'none';
      return;
    }

    const sorted = filteredSorted();
    const visible = sorted.slice(0, shown);

    renderSummaryBar(sorted.length);

    if (!visible.length) {
      grid.innerHTML = `
        <div class="state-box">
          <div class="state-ico" aria-hidden="true">
            <svg class="ui-icon" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
          </div>
          <h3>Chưa tìm thấy tài liệu phù hợp</h3>
          <p>Thử xóa bớt bộ lọc, tìm từ khóa ngắn hơn hoặc chọn nhanh một gợi ý phổ biến bên dưới.</p>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:14px">
            <button class="chip" type="button" data-empty-search="Toán 12">Toán 12</button>
            <button class="chip" type="button" data-empty-search="V-ACT">V-ACT</button>
            <button class="chip" type="button" data-empty-search="HSA">HSA</button>
            <button class="chip" type="button" data-empty-search="đề thi thử">Đề thi thử</button>
          </div>
          <button class="btn btn-primary" type="button" id="resetFiltersBtn">Đặt lại tất cả bộ lọc</button>
        </div>`;
      document.getElementById('resetFiltersBtn')?.addEventListener('click', resetAllFilters);
      grid.querySelectorAll('[data-empty-search]').forEach(btn => {
        btn.addEventListener('click', () => {
          resetAllFilters();
          if (searchInput) searchInput.value = btn.dataset.emptySearch || '';
          runSearch(btn.dataset.emptySearch, false);
        });
      });
    } else {
      grid.innerHTML = visible.map(r => H.renderDocumentCard(r, { useModalOnIndex: true, query })).join('');
    }

    if (loadMoreBtn) {
      loadMoreBtn.style.display = sorted.length > shown ? 'inline-flex' : 'none';
      const remaining = Math.max(0, sorted.length - shown);
      loadMoreBtn.textContent = remaining ? `Xem thêm (${remaining} tài liệu nữa) →` : 'Xem thêm tài liệu →';
    }
    updateSearchFeedback(sorted.length);
  }

  function syncFilterControls() {
    document.querySelectorAll('#gradeFilters .chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.grade === activeGrade);
    });
    document.querySelectorAll('#typeFilters .chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.quickType === activeQuickType);
    });
    if (subjectFilter) subjectFilter.value = activeSubject;
    if (examFilter) examFilter.value = activeExam;
  }

  function runSearch(val, scroll) {
    query = String(val || '').trim();
    if (query.length >= 2 && S) S.addRecent(query);
    shown = 9;
    ac?.close();
    if (scroll) document.getElementById('tai-lieu')?.scrollIntoView({ behavior: 'smooth' });
    render();
  }

  // Modal Quick View
  let lastModalFocus = null;
  function openDocumentModal(r, pushUrl) {
    if (!r || !docModal) return;
    lastModalFocus = document.activeElement;
    const viewUrl = H.docViewUrl(r);
    const dlUrl = H.docDownloadUrl(r);
    const fullUrl = H.detailUrlFor(r);
    const primaryExam = r.examCodes && r.examCodes[0] && H.EXAM_MAP[r.examCodes[0]] ? H.EXAM_MAP[r.examCodes[0]].name : 'THPT';

    docModalMeta.innerHTML = `
      <span class="meta-chip meta-chip-exam">${H.escapeHtml(r.subject)}</span>
      <span class="meta-chip">Lớp ${H.escapeHtml(r.grade)}</span>
      <span class="meta-chip">${H.escapeHtml(r.type)}</span>
      ${r.hot ? '<span class="badge badge-hot"><span class="badge-dot"></span>HOT</span>' : ''}
      <span class="badge badge-free">MIỄN PHÍ</span>
    `;
    docModalTitle.textContent = r.title;
    docModalDesc.textContent = r.desc;
    docModalDetails.innerHTML = `
      <div><span>Định dạng</span><strong>${H.escapeHtml(r.formatLabel || 'PDF')}</strong></div>
      <div><span>Tệp</span><strong>${H.escapeHtml(r.file || 'PDF')}</strong></div>
      <div><span>Kỳ thi</span><strong>${H.escapeHtml(primaryExam)}</strong></div>
    `;

    const hasUrl = Boolean(viewUrl);
    const normalizedFullUrl = fullUrl.startsWith('/') ? fullUrl : `/${fullUrl}`;
    docModalDownload.href = hasUrl ? dlUrl : '#';
    docModalView.href = hasUrl ? viewUrl : '#';
    docModalFullPage.href = normalizedFullUrl;
    docModalDownload.style.pointerEvents = hasUrl ? 'auto' : 'none';
    docModalView.style.pointerEvents = hasUrl ? 'auto' : 'none';
    docModalCopy.dataset.url = `${location.origin}${normalizedFullUrl}`;
    const modalFollow = document.getElementById('docModalFollowHint');
    if (modalFollow) modalFollow.hidden = true;

    docModal.classList.add('is-open');
    docModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    docModalClose?.focus();

    if (pushUrl) {
      history.pushState({ hdtDoc: r.slug }, '', normalizedFullUrl);
    }
  }

  function closeDocumentModal(cleanUrl) {
    if (!docModal || !docModal.classList.contains('is-open')) return;
    docModal.classList.remove('is-open');
    docModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (cleanUrl && (new URLSearchParams(location.search).has('slug') || /^\/tai-lieu\//.test(location.pathname))) {
      history.replaceState({}, '', '/');
    }
    if (lastModalFocus && typeof lastModalFocus.focus === 'function') lastModalFocus.focus();
  }

  // Attach Smart Search 2.0 Autocomplete to Hero Search
  if (S && searchInput && heroSearchWrap) {
    ac = S.attachAutocomplete({
      input: searchInput,
      container: heroSearchWrap,
      getDocs: () => resourceData,
      onSubmit: (val) => runSearch(val, true)
    });
  }

  // Filter event bindings
  document.querySelectorAll('#gradeFilters .chip').forEach(btn => {
    btn.addEventListener('click', () => {
      activeGrade = btn.dataset.grade || 'all';
      activeMode = 'default';
      shown = 6;
      syncFilterControls();
      render();
    });
  });

  document.querySelectorAll('#typeFilters .chip').forEach(btn => {
    btn.addEventListener('click', () => {
      activeQuickType = btn.dataset.quickType || 'all';
      activeMode = 'default';
      shown = 6;
      syncFilterControls();
      render();
    });
  });

  subjectFilter?.addEventListener('change', () => {
    activeSubject = subjectFilter.value;
    shown = 9;
    render();
  });

  examFilter?.addEventListener('change', () => {
    activeExam = examFilter.value;
    shown = 9;
    render();
  });

  summaryBar?.addEventListener('click', e => {
    if (e.target.closest('[data-reset-all]')) {
      resetAllFilters();
      return;
    }
    const pill = e.target.closest('[data-remove-filter]');
    if (!pill) return;
    const which = pill.dataset.removeFilter;
    if (which === 'query') { query = ''; if (searchInput) searchInput.value = ''; }
    else if (which === 'grade') activeGrade = 'all';
    else if (which === 'subject') activeSubject = '';
    else if (which === 'exam') activeExam = '';
    else if (which === 'type') activeQuickType = 'all';
    else if (which === 'mode') activeMode = 'default';
    syncFilterControls();
    render();
  });

  document.querySelectorAll('[data-quick-mode]').forEach(link => {
    link.addEventListener('click', e => {
      const mode = link.dataset.quickMode;
      if (mode === 'latest') {
        e.preventDefault();
        activeGrade = 'all';
        activeQuickType = 'all';
        activeSubject = '';
        activeExam = '';
        activeMode = 'latest';
        shown = 9;
        syncFilterControls();
        render();
        document.getElementById('tai-lieu')?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  document.querySelectorAll('[data-search]').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.search || '';
      if (searchInput) searchInput.value = val;
      runSearch(val, true);
    });
  });

  searchBtn?.addEventListener('click', () => runSearch(searchInput?.value, true));
  let inputDebounce = null;
  searchInput?.addEventListener('input', () => {
    const v = searchInput.value.trim();
    if (searchClear) searchClear.hidden = !v;
    clearTimeout(inputDebounce);
    inputDebounce = setTimeout(() => {
      query = v.length >= 2 ? v : '';
      shown = query ? 9 : 6;
      render();
    }, 110);
  });
  searchInput?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runSearch(searchInput.value, true);
    }
  });
  searchClear?.addEventListener('click', () => {
    if (searchInput) { searchInput.value = ''; searchInput.focus(); }
    query = '';
    shown = 6;
    render();
    ac?.open();
  });

  loadMoreBtn?.addEventListener('click', () => {
    shown += 6;
    render();
  });

  // Homepage quick-view modal
  grid?.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    if (e.target.closest('[data-stop-card="true"]')) return;
    const trigger = e.target.closest('.resource-detail-btn');
    if (!trigger) return;
    const r = resourceData.find(x => String(x.id) === String(trigger.dataset.docId));
    if (!r) return;
    e.preventDefault();
    openDocumentModal(r, true);
  });

  docModalClose?.addEventListener('click', () => closeDocumentModal(true));
  docModal?.addEventListener('click', e => {
    if (e.target.matches('[data-close-modal]')) closeDocumentModal(true);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && docModal?.classList.contains('is-open')) closeDocumentModal(true);
  });
  docModalDownload?.addEventListener('click', () => {
    H.track('document_download_click', { placement: 'quick_modal' });
    const modalFollow = document.getElementById('docModalFollowHint');
    if (modalFollow) modalFollow.hidden = false;
  });
  docModalCopy?.addEventListener('click', async () => {
    const url = docModalCopy.dataset.url;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      H.track('document_share', { method: 'clipboard', placement: 'quick_modal' });
      H.toast('Đã sao chép liên kết tài liệu');
    } catch {
      window.prompt('Sao chép liên kết tài liệu:', url);
    }
  });

  window.addEventListener('popstate', () => {
    const slug = new URLSearchParams(location.search).get('slug');
    if (!slug) { closeDocumentModal(false); return; }
    const r = resourceData.find(x => x.slug === slug);
    if (r) openDocumentModal(r, false);
  });

  async function syncResources(force) {
    isLoading = true;
    if (!resourceData.length) render();
    if (sheetStatus) {
      sheetStatus.innerHTML = '<span class="status-dot"></span>Đang đồng bộ tài liệu...';
    }
    const result = await H.fetchDocuments({ force: Boolean(force) });
    resourceData = result.data || [];
    isLoading = false;
    if (S) S.setDocs(resourceData);

    const isFallback = result.source === 'fallback';
    const isStale = result.source === 'stale-cache';
    const isCache = result.source === 'cache';
    if (sheetStatus) {
      if (isFallback) {
        sheetStatus.innerHTML = `<span class="status-dot is-fallback"></span>Mạng tạm gián đoạn · hiển thị ${resourceData.length} tài liệu dự phòng`;
      } else if (isStale) {
        sheetStatus.innerHTML = `<span class="status-dot is-fallback"></span>Đang dùng danh sách đã lưu tạm (${resourceData.length} tài liệu)`;
      } else {
        sheetStatus.innerHTML = `<span class="status-dot is-live"></span>Đang hiển thị ${resourceData.length} tài liệu miễn phí`;
      }
    }
    if (heroLiveBadge) {
      heroLiveBadge.classList.toggle('is-fallback', isFallback || isStale);
      heroLiveBadge.innerHTML = isFallback
        ? '<span class="deck-live-dot" aria-hidden="true"></span><span>Chế độ dự phòng</span>'
        : isStale
          ? `<span class="deck-live-dot" aria-hidden="true"></span><span>Bản lưu tạm · ${resourceData.length}</span>`
          : `<span class="deck-live-dot" aria-hidden="true"></span><span>Cập nhật · ${resourceData.length} tài liệu</span>`;
    }

    populateSubjectFilter();
    renderSubjectsAndExams();
    renderSmartHub();
    render();
    ac?.refresh();
    return result;
  }

  syncBtn?.addEventListener('click', async () => {
    syncBtn.disabled = true;
    syncBtn.textContent = '↻ Đang tải...';
    const res = await syncResources(true);
    if (res && res.source === 'live') {
      H.toast(`Đã tải lại ${resourceData.length} tài liệu mới nhất`);
    } else if (res && res.source === 'stale-cache') {
      H.toast('Kết nối tạm gián đoạn — vẫn giữ nguyên danh sách hiện tại');
    } else {
      H.toast('Không thể kết nối kho dữ liệu lúc này');
    }
    setTimeout(() => {
      syncBtn.disabled = false;
      syncBtn.textContent = '↻ Làm mới';
    }, 500);
  });

  function renderRecentSection() {
    const L = window.HDTLibrary;
    const interestBar = document.getElementById('homeInterestBar');
    if (!recentSection || !homeRecentGrid || !L) return;
    const history = L.getHistory().slice(0, 3);
    const bookmarks = L.getBookmarks();
    if (!history.length && !bookmarks.length) {
      recentSection.hidden = true;
      homeRecentGrid.innerHTML = '';
      if (interestBar) { interestBar.hidden = true; interestBar.innerHTML = ''; }
      return;
    }
    recentSection.hidden = false;

    // Interest-based subject suggestions (computed strictly locally, zero tracking/PII)
    if (interestBar && H.GROWTH?.features?.retentionSuggestions) {
      const freq = new Map();
      [...bookmarks, ...L.getHistory()].forEach(it => {
        const sub = H.normalizeSubject(it.subject);
        if (sub && sub !== 'Tổng hợp') freq.set(sub, (freq.get(sub) || 0) + 1);
      });
      const topSubjects = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
      if (topSubjects.length) {
        interestBar.hidden = false;
        interestBar.innerHTML = `
          <span class="interest-label">Môn bạn đang quan tâm:</span>
          ${topSubjects.map(sub => `<a class="chip" href="/danh-muc?subject=${encodeURIComponent(sub)}">Khám phá thêm ${H.escapeHtml(sub)} →</a>`).join('')}
          ${bookmarks.length ? `<a class="chip" href="tai-lieu-cua-toi.html">Đã lưu (${bookmarks.length})</a>` : ''}`;
      } else {
        interestBar.hidden = true;
      }
    }

    homeRecentGrid.innerHTML = history.map(item => {
      const info = H.subjectInfo(item.subject);
      const url = `/tai-lieu/${encodeURIComponent(item.slug)}`;
      return `
        <a class="recent-card" href="${H.escapeHtml(url)}">
          <span class="doc-subject-ico tone-${H.escapeHtml(info.tone)}" aria-hidden="true">${info.icon}</span>
          <span class="recent-card-copy">
            <strong>${H.escapeHtml(item.title)}</strong>
            <small>${H.escapeHtml(info.name)} · Lớp ${H.escapeHtml(item.grade || '12')} · ${H.escapeHtml(L.formatRelativeTime(item.viewedAt))}</small>
          </span>
          <span aria-hidden="true" style="color:var(--muted)">→</span>
        </a>`;
    }).join('');
  }

  window.addEventListener('hdt:library-change', () => {
    renderRecentSection();
    renderSmartHub();
  });

  // =========================================================================
  // UPGRADE 06.1 — Smart Library Hub (Personalized, What's New, Collections)
  // =========================================================================
  const SM = window.HDTSmart;
  const smartSection = document.getElementById('smartHubSection');
  const smartBody = document.getElementById('smartHubBody');
  const smartContextBar = document.getElementById('smartContextBar');
  const smartPrefsPanel = document.getElementById('smartPrefsPanel');
  const smartPrefsToggleBtn = document.getElementById('smartPrefsToggleBtn');
  const whatsNewBadge = document.getElementById('whatsNewBadge');
  let smartActiveTab = 'for-you';
  let whatsNewCache = null;

  function syncPrefsControls() {
    if (!SM) return;
    const p = SM.getPrefs();
    const elG = document.getElementById('spGrade');
    const elE = document.getElementById('spExam');
    const elT = document.getElementById('spType');
    const elSub = document.getElementById('spSubjectPicker');
    const elEn = document.getElementById('spToggleEnableBtn');
    if (elG) elG.value = p.grade || '';
    if (elE) elE.value = p.exam || '';
    if (elT) elT.value = p.type || '';
    if (elEn) elEn.textContent = p.enabled ? 'Tắt cá nhân hóa' : 'Bật lại cá nhân hóa';
    if (elSub) {
      const sel = new Set(p.subjects || []);
      elSub.innerHTML = H.SUBJECTS.map(s =>
        `<button class="smart-sub-chip${sel.has(s.name) ? ' is-selected' : ''}" type="button" data-sp-sub="${H.escapeHtml(s.name)}" aria-pressed="${sel.has(s.name) ? 'true' : 'false'}">${H.escapeHtml(s.name)}</button>`
      ).join('');
    }
  }

  function renderSmartHub() {
    if (!SM || !smartSection || !smartBody) return;
    if (!resourceData.length) {
      smartBody.innerHTML = `<div class="resource-grid">${H.renderSkeletonCards(3)}</div>`;
      return;
    }

    whatsNewCache = SM.syncWhatsNew(resourceData);
    const newCount = whatsNewCache.newDocs.length;
    if (whatsNewBadge) {
      whatsNewBadge.hidden = newCount <= 0;
      whatsNewBadge.textContent = String(newCount > 99 ? '99+' : newCount);
    }

    const p = SM.getPrefs();
    document.querySelectorAll('[data-smart-tab]').forEach(btn => {
      const on = btn.dataset.smartTab === smartActiveTab;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    if (smartActiveTab === 'for-you') {
      const rec = SM.recommend(resourceData, { limit: 6, newIdSet: whatsNewCache.newIdSet });
      if (smartContextBar) {
        smartContextBar.hidden = false;
        if (!p.enabled) {
          smartContextBar.innerHTML = `<span>Cá nhân hóa đang tắt — hiển thị học liệu nổi bật chung của thư viện.</span><button class="chip" type="button" id="quickEnableSmartBtn">Bật cá nhân hóa</button>`;
        } else if (SM.hasCustomPrefs(p)) {
          const summary = [];
          if (p.grade) summary.push(`Lớp ${p.grade}`);
          if (p.subjects.length) summary.push(p.subjects.join(', '));
          if (p.exam && H.EXAM_MAP[p.exam]) summary.push(H.EXAM_MAP[p.exam].short);
          if (p.type) summary.push(p.type);
          smartContextBar.innerHTML = `<span>Gợi ý theo mục tiêu: <strong>${H.escapeHtml(summary.join(' · '))}</strong>${rec.usedFallback ? ' (hiển thị thêm tài liệu tham khảo gần nhất)' : ''}</span><a class="chip" href="/danh-muc?lp=1">Xem lộ trình tham khảo →</a>`;
        } else {
          smartContextBar.innerHTML = `<span>Gợi ý dựa trên học liệu nổi bật và tài liệu bạn đã xem. Chọn lớp/môn để nhận gợi ý sát mục tiêu hơn.</span><a class="chip" href="/danh-muc?lp=1">Xem lộ trình tham khảo →</a>`;
        }
        document.getElementById('quickEnableSmartBtn')?.addEventListener('click', () => {
          SM.setEnabled(true);
          syncPrefsControls();
          renderSmartHub();
        });
      }

      if (!rec.items.length) {
        smartBody.innerHTML = `<div class="state-box"><h3>Chưa có tài liệu phù hợp</h3><p>Hãy mở rộng bộ lọc hoặc khám phá toàn bộ kho tài liệu miễn phí.</p><a class="btn btn-primary" href="/danh-muc">Mở kho tài liệu</a></div>`;
        return;
      }
      smartBody.innerHTML = `<div class="resource-grid">${rec.items.map(it => `
        <div class="smart-card-wrap">
          <span class="smart-reason-pill">${H.escapeHtml(it.reason)}</span>
          ${H.renderDocumentCard(it.doc, { useModalOnIndex: true })}
        </div>`).join('')}</div>`;
      return;
    }

    if (smartActiveTab === 'whats-new') {
      const wn = whatsNewCache;
      const hasNew = wn.newDocs.length > 0;
      const hasRenamed = wn.renamedDocs.length > 0;
      if (smartContextBar) {
        smartContextBar.hidden = false;
        if (hasNew || hasRenamed) {
          smartContextBar.innerHTML = `
            <span>Phát hiện <strong>${wn.newDocs.length}</strong> tài liệu mới${hasRenamed ? ` và <strong>${wn.renamedDocs.length}</strong> tài liệu vừa cập nhật tên` : ''} kể từ lần truy cập trước.</span>
            <button class="chip" type="button" id="markWhatsNewSeenBtn">✓ Đánh dấu đã xem</button>`;
        } else {
          smartContextBar.innerHTML = `
            <span>Kho hiện có <strong>${wn.totalDocs}</strong> tài liệu miễn phí. Tài liệu mới bổ sung sau lần truy cập này sẽ hiển thị tự động tại đây.</span>
            <a class="chip" href="/danh-muc">Khám phá toàn bộ kho →</a>`;
        }
        document.getElementById('markWhatsNewSeenBtn')?.addEventListener('click', () => {
          SM.markAllWhatsNewSeen(resourceData);
          H.toast('Đã đánh dấu đã xem tất cả tài liệu mới');
          renderSmartHub();
        });
      }

      const listToShow = hasNew
        ? wn.newDocs.slice(0, 6).map(d => ({ doc: d, badge: d.publishedAt ? `Đăng ${H.formatPublishedDate(d.publishedAt)}` : 'Mới phát hiện' }))
        : wn.unviewedDocs.slice(0, 6).map(d => ({ doc: d, badge: 'Chưa từng xem' }));

      smartBody.innerHTML = listToShow.length
        ? `<div class="resource-grid">${listToShow.map(it => `
            <div class="smart-card-wrap">
              <span class="smart-reason-pill">${H.escapeHtml(it.badge)}</span>
              ${H.renderDocumentCard(it.doc, { useModalOnIndex: true })}
            </div>`).join('')}</div>`
        : `<div class="state-box"><h3>Bạn đã xem rất nhiều tài liệu rồi</h3><p>Hãy dùng tìm kiếm nhanh hoặc mở Kho tài liệu để khám phá thêm các chuyên đề mới.</p><a class="btn btn-primary" href="/danh-muc">Mở kho tài liệu</a></div>`;
      return;
    }

    if (smartActiveTab === 'collections') {
      const cols = SM.buildSmartCollections(resourceData);
      if (smartContextBar) {
        smartContextBar.hidden = false;
        smartContextBar.innerHTML = `<span><strong>${cols.length} bộ học liệu</strong> được gom nhóm tự động từ dữ liệu thật theo môn học, lớp và kỳ thi.</span><a class="chip" href="/danh-muc?lp=1">Lộ trình học liệu 5 bước →</a>`;
      }
      smartBody.innerHTML = cols.length
        ? `<div class="smart-coll-grid">${cols.map(c => `
            <a class="smart-coll-card tone-${H.escapeHtml(c.tone)}" href="${H.escapeHtml(c.href)}">
              <div>
                <div class="smart-coll-top">
                  <span class="meta-chip">Bộ học liệu</span>
                  <span class="smart-coll-count">${c.count} tài liệu</span>
                </div>
                <h3>${H.escapeHtml(c.title)}</h3>
                <p>${H.escapeHtml(c.desc)}</p>
              </div>
              <div class="smart-coll-foot"><span>Khám phá bộ này</span><span aria-hidden="true">→</span></div>
            </a>`).join('')}</div>`
        : `<div class="state-box"><h3>Đang cập nhật bộ học liệu</h3><a class="btn btn-primary" href="/danh-muc">Mở kho tài liệu</a></div>`;
    }
  }

  // Bind Smart Hub interactive events
  document.querySelectorAll('[data-smart-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      smartActiveTab = btn.dataset.smartTab || 'for-you';
      renderSmartHub();
    });
  });

  smartPrefsToggleBtn?.addEventListener('click', () => {
    if (!smartPrefsPanel) return;
    const nextHidden = !smartPrefsPanel.hidden;
    smartPrefsPanel.hidden = nextHidden;
    smartPrefsToggleBtn.setAttribute('aria-expanded', nextHidden ? 'false' : 'true');
    if (!nextHidden) syncPrefsControls();
  });

  const closePrefsPanel = () => {
    if (!smartPrefsPanel) return;
    smartPrefsPanel.hidden = true;
    smartPrefsToggleBtn?.setAttribute('aria-expanded', 'false');
  };
  document.getElementById('smartPrefsCloseBtn')?.addEventListener('click', closePrefsPanel);
  document.getElementById('spDoneBtn')?.addEventListener('click', () => {
    closePrefsPanel();
    H.toast('Đã cập nhật gợi ý học liệu dành cho bạn');
  });

  document.getElementById('spGrade')?.addEventListener('change', e => {
    SM?.setPrefs({ grade: e.target.value, enabled: true });
    renderSmartHub();
  });
  document.getElementById('spExam')?.addEventListener('change', e => {
    SM?.setPrefs({ exam: e.target.value, enabled: true });
    renderSmartHub();
  });
  document.getElementById('spType')?.addEventListener('change', e => {
    SM?.setPrefs({ type: e.target.value, enabled: true });
    renderSmartHub();
  });
  document.getElementById('spSubjectPicker')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-sp-sub]');
    if (!btn || !SM) return;
    SM.toggleSubject(btn.dataset.spSub);
    SM.setEnabled(true);
    syncPrefsControls();
    renderSmartHub();
  });
  document.getElementById('spToggleEnableBtn')?.addEventListener('click', () => {
    if (!SM) return;
    const p = SM.getPrefs();
    SM.setEnabled(!p.enabled);
    syncPrefsControls();
    renderSmartHub();
    H.toast(!p.enabled ? 'Đã bật gợi ý cá nhân hóa' : 'Đã tắt cá nhân hóa');
  });
  document.getElementById('spClearBtn')?.addEventListener('click', () => {
    if (!SM) return;
    SM.clearPrefs();
    syncPrefsControls();
    renderSmartHub();
    H.toast('Đã xóa tùy chọn cá nhân hóa');
  });

  // Delegate Quick View modal clicks inside Smart Hub too
  smartBody?.addEventListener('click', e => {
    if (e.target.closest('[data-stop-card="true"]') || e.target.closest('.doc-bm-btn')) return;
    const detailTrigger = e.target.closest('.resource-detail-btn');
    if (detailTrigger) {
      e.preventDefault();
      const doc = resourceData.find(x => String(x.id) === detailTrigger.dataset.docId);
      if (doc) openDocumentModal(doc, true);
    }
  });

  syncPrefsControls();
  renderRecentSection();
  renderSubjectsAndExams();
  render();
  syncResources(false);
})();
