/* HDT Study Article CMS v2.0
 * Reads Google Sheets CSV first (GOOGLE_ARTICLES_CSV_URL).
 * Falls back cleanly to the 3 starter study guides if the articles sheet has no published rows yet.
 */
(function () {
  'use strict';

  const FEED_URL = typeof GOOGLE_ARTICLES_CSV_URL === 'string'
    ? GOOGLE_ARTICLES_CSV_URL.trim()
    : '';

  const root = document.getElementById('articleApp');
  if (!root) return;

  const FALLBACK_ARTICLES = [
    {
      slug: 'cach-chia-thoi-gian-on-thi-de-khong-bi-qua-tai',
      category: 'Mẹo học',
      title: 'Cách chia thời gian ôn thi để không bị quá tải',
      excerpt: 'Gợi ý cách chia buổi học theo môn và mức độ ưu tiên để giữ sự tập trung suốt tuần.',
      publishedAt: '',
      content: `Ôn thi THPT và các kỳ thi đánh giá năng lực không phải là cuộc đua học thâu đêm, mà là cuộc đua giữ nhịp ổn định trong nhiều tháng.

## 1. Chia ngày học theo khung năng lượng
- Buổi sáng hoặc khung giờ tỉnh táo nhất: ưu tiên môn cần tư duy nặng (Toán, Vật Lý, Hóa Học hoặc phần Tư duy định lượng).
- Buổi chiều: luyện bài tập áp dụng hoặc làm đề bấm giờ.
- Buổi tối: ôn nhẹ lý thuyết, từ vựng Tiếng Anh, tóm tắt Lịch Sử / Địa Lý / Ngữ Văn và xem lại lỗi sai trong ngày.

## 2. Giới hạn 2–3 đầu việc rõ ràng mỗi ngày
Thay vì ghi chung chung “ôn Toán”, hãy đặt mục tiêu cụ thể như “hoàn thành 20 câu chuyên đề Vectơ Oxyz và sửa kỹ các câu sai”. Việc hoàn thành mục tiêu nhỏ tạo đà tâm lý tốt hơn nhiều so với danh sách dài không làm hết.

## 3. Dành một buổi mỗi tuần để rà soát
Cuối tuần nên dành 60–90 phút chỉ để xem lại sổ lỗi sai và sắp xếp tài liệu cho tuần kế tiếp. Điều này giúp bạn thấy rõ mình đã tiến bộ ở mảng nào.`
    },
    {
      slug: 'cach-luyen-de-hieu-qua-va-biet-minh-dang-yeu-o-dau',
      category: 'Chiến lược',
      title: 'Cách luyện đề hiệu quả và biết mình đang yếu ở đâu',
      excerpt: 'Biến mỗi lần làm đề thành một lần phát hiện lỗ hổng kiến thức có giá trị.',
      publishedAt: '',
      content: `Làm thật nhiều đề nhưng không chấm và phân tích kỹ sẽ khiến bạn lặp đi lặp lại cùng một kiểu lỗi sai.

## 1. Làm đề đúng thời gian thi thật
- Tắt thông báo điện thoại, bấm giờ đúng cấu trúc đề.
- Không tra công thức hay xem đáp án giữa chừng để đánh giá đúng năng lực thật.

## 2. Phân loại lỗi sai thành 3 nhóm
- Sai do hổng kiến thức: cần quay lại đúng chuyên đề để ôn lại lý thuyết nền.
- Sai do nhầm bước / đọc thiếu đề: ghi chú cảnh báo ngay cạnh dạng bài để lần sau kiểm tra lại.
- Sai do thiếu thời gian: luyện thêm tốc độ ở các câu nhận biết – thông hiểu để dành quỹ giờ cho câu vận dụng.

## 3. Làm lại các câu sai sau 3–5 ngày
Chỉ khi tự giải lại trọn vẹn câu từng sai mà không nhìn lời giải, bạn mới thực sự làm chủ được dạng bài đó.`
    },
    {
      slug: 'checklist-7-ngay-truoc-khi-buoc-vao-ky-thi',
      category: 'Tổng ôn',
      title: 'Checklist 7 ngày trước khi bước vào kỳ thi',
      excerpt: 'Những việc nên hoàn thành trong tuần cuối để bước vào phòng thi tự tin và bình tĩnh hơn.',
      publishedAt: '',
      content: `Tuần cuối trước kỳ thi không nên nhồi thêm dạng bài quá mới lạ. Mục tiêu quan trọng nhất là củng cố chắc phần đã học và giữ thể trạng tốt.

## 1. Kiến thức cần rà lại
- Ôn bảng công thức cốt lõi, mốc thời gian và khái niệm dễ nhầm.
- Đọc lại sổ lỗi sai của các đề thi thử gần nhất.
- Làm nhẹ 1–2 đề chuẩn cấu trúc vào khung giờ trùng giờ thi thật để quen nhịp sinh học.

## 2. Chuẩn bị giấy tờ & vật dụng
- Kiểm tra giấy báo dự thi, CCCD/CMND, bút bi, bút chì 2B, tẩy, thước và máy tính cầm tay (được phép mang vào phòng thi, thay pin sớm nếu cần).
- Xem trước địa điểm thi và phương án di chuyển.

## 3. Giữ nhịp nghỉ ngơi
- Ngủ đủ 7–8 tiếng mỗi đêm, tránh thức khuya sát ngày thi.
- Ăn uống quen thuộc, giữ tinh thần thoải mái trước khi vào phòng thi.`
    }
  ];

  function parseCsv(text) {
    const src = String(text || '').replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;

    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      const next = src[i + 1];
      if (quoted) {
        if (ch === '"' && next === '"') { cell += '"'; i++; }
        else if (ch === '"') quoted = false;
        else cell += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (ch !== '\r') cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    if (!rows.length) return [];
    const headers = rows[0].map(v => String(v).trim());
    return rows.slice(1).filter(r => r.some(Boolean)).map(r => {
      const o = Object.create(null);
      headers.forEach((h, i) => {
        if (!h || h === '__proto__' || h === 'constructor' || h === 'prototype') return;
        o[h] = (r[i] ?? '').trim();
      });
      return o;
    });
  }

  function normalizeText(value) {
    return String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
  }

  function slugify(value) {
    return normalizeText(value).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function published(a) {
    const s = normalizeText(a.status);
    return s === 'published' || s === '1' || s === 'true' || s === 'da xuat ban';
  }

  function prepare(a) {
    return { ...a, slug: a.slug || slugify(a.title), category: a.category || 'Góc học tập', excerpt: a.excerpt || '' };
  }

  function parseArticleTs(value) {
    if (window.HDT && typeof window.HDT.parseValidDate === 'function') {
      return window.HDT.parseValidDate(value).ts;
    }
    const n = Date.parse(value || '');
    return Number.isNaN(n) ? 0 : n;
  }

  function formatDate(value) {
    if (!value) return 'HDT Study';
    const ts = parseArticleTs(value);
    if (!ts) return 'HDT Study';
    return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(ts));
  }

  function renderContent(text) {
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    const html = [];
    let paragraph = [];
    let list = [];

    const flushParagraph = () => {
      if (paragraph.length) {
        html.push(`<p>${esc(paragraph.join(' ').trim())}</p>`);
        paragraph = [];
      }
    };
    const flushList = () => {
      if (list.length) {
        html.push(`<ul>${list.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`);
        list = [];
      }
    };

    lines.forEach(line => {
      const t = line.trim();
      if (!t) { flushParagraph(); flushList(); return; }
      if (t.startsWith('## ')) { flushParagraph(); flushList(); html.push(`<h2>${esc(t.slice(3).trim())}</h2>`); return; }
      if (t.startsWith('### ')) { flushParagraph(); flushList(); html.push(`<h3>${esc(t.slice(4).trim())}</h3>`); return; }
      if (t.startsWith('- ')) { flushParagraph(); list.push(t.slice(2).trim()); return; }
      flushList(); paragraph.push(t);
    });
    flushParagraph(); flushList();
    return html.join('');
  }

  function setMeta(article) {
    const title = `${article.title} | HDT Study`;
    const description = (article.excerpt || `${article.category}: ${article.title} trên HDT Study.`).replace(/\s+/g, ' ').slice(0, 155);
    const canonical = `https://tailieu.hdt.io.vn/bai-viet.html?slug=${encodeURIComponent(article.slug)}`;
    document.title = title;
    const set = (sel, attr, val) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, val); };
    set('meta[name="description"]', 'content', description);
    set('meta[property="og:title"]', 'content', title);
    set('meta[property="og:description"]', 'content', description);
    set('meta[property="og:url"]', 'content', canonical);
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = canonical;

    const socialSameAs = Array.isArray(window.HDT_SOCIAL_SAME_AS) && window.HDT_SOCIAL_SAME_AS.length
      ? window.HDT_SOCIAL_SAME_AS
      : [
          'https://www.facebook.com/share/1EmwN33xhu/',
          'https://www.tiktok.com/@hdt.education',
          'https://www.youtube.com/@HDT1704'
        ];
    const graph = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description,
      datePublished: article.publishedAt || undefined,
      mainEntityOfPage: canonical,
      inLanguage: 'vi',
      author: { '@type': 'Organization', name: 'HDT Study', url: 'https://tailieu.hdt.io.vn/', sameAs: socialSameAs },
      publisher: { '@type': 'Organization', name: 'HDT Study', url: 'https://tailieu.hdt.io.vn/', sameAs: socialSameAs }
    };
    let schema = document.getElementById('articleSchema');
    if (!schema) { schema = document.createElement('script'); schema.id = 'articleSchema'; schema.type = 'application/ld+json'; document.head.appendChild(schema); }
    schema.textContent = JSON.stringify(graph);
  }

  function communityBannerHtml(placement) {
    const G = window.HDT && window.HDT.GROWTH;
    if (!G || !G.features.communityHub) return '';
    const fb = G.community.facebook;
    const zList = G.community.zaloGroups || [];
    const primaryZalo = zList.find(z => z.primary || z.id === G.community.primaryZaloGroupId) || zList[zList.length - 1] || zList[0];
    return `
      <aside class="article-community-strip" aria-label="Cộng đồng trao đổi học tập">
        <div>
          <strong>Trao đổi kinh nghiệm ôn thi cùng học sinh THPT</strong>
          <span>Tham gia nhóm cộng đồng HDT Study để hỏi bài, chia sẻ phương pháp học và nhận tài liệu mới miễn phí.</span>
        </div>
        <div class="article-community-actions">
          <a class="btn btn-secondary btn-sm" href="${esc(fb.url)}" target="_blank" rel="noopener noreferrer" data-community-id="facebook" data-placement="${esc(placement)}">Facebook HDT ↗</a>
          ${primaryZalo ? `<a class="btn btn-ghost btn-sm" href="${esc(primaryZalo.url)}" target="_blank" rel="noopener noreferrer" data-community-id="${esc(primaryZalo.id || 'zalo-6')}" data-placement="${esc(placement)}">Tham gia ${esc(primaryZalo.name || 'Zalo 6')} ↗</a>` : ''}
        </div>
      </aside>`;
  }

  function renderHeader() {
    root.innerHTML = `
      <section class="article-hub-head">
        <div>
          <nav class="breadcrumb" aria-label="Đường dẫn">
            <a href="index.html">Trang chủ</a>
            <span class="breadcrumb-sep" aria-hidden="true">/</span>
            <span>Góc học tập</span>
          </nav>
          <span class="section-kicker">GÓC HỌC TẬP</span>
          <h1>Mẹo học, chiến lược &amp; kinh nghiệm</h1>
          <p>Nội dung ngắn gọn, thực tế giúp học sinh ôn đúng trọng tâm và giữ nhịp học bền bỉ.</p>
        </div>
        <a class="article-back-link" href="index.html">← Về trang chủ</a>
      </section>
      <div class="article-toolbar">
        <input id="articleSearch" type="search" placeholder="Tìm bài viết theo tiêu đề hoặc chủ đề..." autocomplete="off" aria-label="Tìm bài viết" />
        <select id="articleCategory" aria-label="Lọc theo chủ đề"><option value="all">Tất cả chủ đề</option></select>
      </div>
      <div id="articleList" class="article-list"></div>
      ${communityBannerHtml('articles_hub')}`;
  }

  function renderList(articles) {
    const list = document.getElementById('articleList');
    if (!list) return;
    if (!articles.length) {
      list.innerHTML = `<div class="article-empty"><strong>Chưa tìm thấy bài viết phù hợp.</strong><span>Hãy thử một từ khóa khác hoặc chọn “Tất cả chủ đề”.</span></div>`;
      return;
    }
    list.innerHTML = articles.map(a => `
      <article class="article-list-card">
        <div class="article-list-date">${esc(formatDate(a.publishedAt))}</div>
        <div class="article-list-main">
          <span class="article-list-category">${esc(a.category)}</span>
          <h2><a href="bai-viet.html?slug=${encodeURIComponent(a.slug)}">${esc(a.title)}</a></h2>
          <p>${esc(a.excerpt)}</p>
          <a class="article-read-link" href="bai-viet.html?slug=${encodeURIComponent(a.slug)}">Đọc bài →</a>
        </div>
      </article>`).join('');
  }

  function setupList(articles) {
    const input = document.getElementById('articleSearch');
    const select = document.getElementById('articleCategory');
    const categories = [...new Set(articles.map(a => a.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
    categories.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = c; select.appendChild(o); });
    const apply = () => {
      const q = normalizeText(input.value);
      const cat = select.value;
      const filtered = articles.filter(a => {
        if (cat !== 'all' && a.category !== cat) return false;
        if (!q) return true;
        const hay = normalizeText(`${a.title} ${a.category} ${a.excerpt} ${a.tags || ''}`);
        return hay.includes(q);
      });
      renderList(filtered);
    };
    input.addEventListener('input', apply);
    select.addEventListener('change', apply);
    renderList(articles);
  }

  function renderDetail(article, articles) {
    const description = article.excerpt || `${article.category}: ${article.title}`;
    const relatedSlugs = String(article.relatedSlugs || '').split(',').map(s => slugify(s)).filter(Boolean);
    const related = articles.filter(a => a.slug !== article.slug && (relatedSlugs.includes(a.slug) || a.category === article.category || true)).slice(0, 3);
    root.innerHTML = `
      <div class="article-detail-wrap">
        <article class="article-detail">
          <a class="article-breadcrumb" href="bai-viet.html">← Góc học tập</a>
          <span class="article-detail-category">${esc(article.category)}</span>
          <h1>${esc(article.title)}</h1>
          <p class="article-detail-lead">${esc(description)}</p>
          <div class="article-detail-meta">${esc(formatDate(article.publishedAt))}</div>
          <div class="article-detail-content">${renderContent(article.content)}</div>
          ${related.length ? `<section class="article-related"><h2>Bài viết khác</h2><div class="article-related-grid">${related.map(a => `<a href="bai-viet.html?slug=${encodeURIComponent(a.slug)}"><span>${esc(a.category)}</span><strong>${esc(a.title)}</strong><small>Đọc bài →</small></a>`).join('')}</div></section>` : ''}
          ${communityBannerHtml('article_detail')}
          <div class="filter-row" style="margin-top:20px" aria-label="Danh mục tài liệu ôn thi nổi bật">
            <a class="chip" href="/hoc-lieu/lop-12">Tài liệu lớp 12</a>
            <a class="chip" href="/hoc-lieu/de-thi-thu">Đề thi thử THPT</a>
            <a class="chip" href="/hoc-lieu/chuyen-de">Chuyên đề trọng tâm</a>
            <a class="chip" href="/hoc-lieu/tong-on">Tổng ôn &amp; Công thức</a>
            <a class="chip" href="/hoc-lieu/tn-thpt">Ôn thi TN THPT</a>
          </div>
          <div class="article-detail-cta"><div><strong>HDT Study</strong><span>Khám phá ngay kho tài liệu và đề thi miễn phí.</span></div><a href="danh-muc.html">Mở kho tài liệu →</a></div>
        </article>
      </div>`;
    setMeta(article);
  }

  function display(articles) {
    const list = articles.length ? [...articles] : [...FALLBACK_ARTICLES];
    list.sort((a, b) => parseArticleTs(b.publishedAt || b.date) - parseArticleTs(a.publishedAt || a.date));
    const slug = new URLSearchParams(location.search).get('slug');
    if (slug) {
      const article = list.find(a => a.slug === slug);
      if (article) {
        renderDetail(article, list);
        return;
      }
    }
    setupList(list);
  }

  renderHeader();

  if (!FEED_URL) {
    display(FALLBACK_ARTICLES);
    return;
  }

  fetch(FEED_URL, { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then(text => parseCsv(text).map(prepare).filter(a => a.title && published(a)))
    .then(articles => display(articles))
    .catch(() => display(FALLBACK_ARTICLES));
})();
