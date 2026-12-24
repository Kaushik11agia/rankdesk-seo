import { escapeHtml } from '../charts.js';

function estimatePx(text = '', mode = 'title') {
  const scale = mode === 'title' ? 1 : 0.72;
  let w = 0;
  for (const ch of String(text)) {
    if ('ilIj1.,:;|!`\''.includes(ch)) w += 4.5 * scale;
    else if ('ftr()[]/\\-'.includes(ch)) w += 6.2 * scale;
    else if ('mwMW@'.includes(ch)) w += 15.2 * scale;
    else if (ch === ' ') w += 5 * scale;
    else if (ch >= 'A' && ch <= 'Z') w += 12.2 * scale;
    else w += 9.6 * scale;
  }
  return Math.round(w);
}

function buildSchemaJson(d) {
  if (d.schemaType === 'FAQPage') {
    return JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: d.faqQ1 || 'What is your primary question?',
          acceptedAnswer: { '@type': 'Answer', text: d.faqA1 || 'Clear, direct answer here.' }
        },
        {
          '@type': 'Question',
          name: d.faqQ2 || 'How does it work?',
          acceptedAnswer: { '@type': 'Answer', text: d.faqA2 || 'Short explanation here.' }
        }
      ]
    }, null, 2);
  }
  if (d.schemaType === 'Product') {
    return JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: d.title || 'Product Name',
      description: d.description || '',
      url: d.url || 'https://example.com/product',
      offers: {
        '@type': 'Offer',
        priceCurrency: 'USD',
        price: d.price || '49.00',
        availability: 'https://schema.org/InStock'
      }
    }, null, 2);
  }
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: d.title || 'Article Title',
    description: d.description || '',
    mainEntityOfPage: d.url || 'https://example.com/article',
    author: { '@type': 'Person', name: d.author || 'Author Name' },
    publisher: { '@type': 'Organization', name: d.siteName || 'Your Site' },
    datePublished: new Date().toISOString().slice(0, 10)
  }, null, 2);
}

function buildHeadTags(d) {
  const safeTitle = (d.title || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeDesc = (d.description || '').replace(/"/g, '&quot;');
  const safeUrl = (d.url || 'https://example.com/').replace(/"/g, '&quot;');
  const safeSite = (d.siteName || '').replace(/"/g, '&quot;');
  return [
    `<title>${safeTitle}</title>`,
    `<meta name="description" content="${safeDesc}" />`,
    `<link rel="canonical" href="${safeUrl}" />`,
    `<meta property="og:title" content="${safeTitle.replace(/"/g, '&quot;')}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    `<meta property="og:url" content="${safeUrl}" />`,
    safeSite ? `<meta property="og:site_name" content="${safeSite}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">\n${buildSchemaJson(d)}\n</script>`
  ].filter(Boolean).join('\n');
}

export function renderLabView(root, ctx) {
  const d = ctx.state.labData || {
    title: 'Technical SEO Checklist: 24-Point Site Audit Guide',
    description: 'Use this practical 24-point technical SEO checklist to fix crawl errors, speed up Core Web Vitals, validate schema markup, and boost rankings.',
    url: 'https://yoursite.com/guides/technical-seo-checklist',
    siteName: 'yoursite.com',
    author: 'Your Name',
    schemaType: 'Article',
    faqQ1: 'What is included in a technical SEO audit?',
    faqA1: 'Crawlability, XML sitemaps, canonical tags, Core Web Vitals, HTTPS, mobile readiness, and structured data.',
    faqQ2: 'How often should I run a technical SEO check?',
    faqA2: 'Run a full check monthly and a quick audit after every major deployment or content migration.',
    price: '49.00',
    device: 'desktop'
  };
  ctx.state.labData = d;

  const titlePx = estimatePx(d.title, 'title');
  const descPx = estimatePx(d.description, 'description');
  const titlePct = Math.min(100, Math.round((titlePx / 600) * 100));
  const descPct = Math.min(100, Math.round((descPx / 920) * 100));
  const titleState = titlePx === 0 ? 'var(--fail)' : titlePx > 600 ? 'var(--fail)' : titlePx > 540 ? 'var(--warn)' : 'var(--ok)';
  const descState = descPx === 0 ? 'var(--fail)' : descPx > 960 ? 'var(--fail)' : descPx < 550 ? 'var(--warn)' : 'var(--ok)';
  const generatedCode = buildHeadTags(d);

  root.innerHTML = `
    <div class="grid-main-side">
      <div class="card" style="display:flex;flex-direction:column;gap:14px;">
        <div class="card-header" style="margin-bottom:0;">
          <h2 class="card-title">Snippet Editor</h2>
          <span class="badge badge-neutral">Live pixel-width estimator</span>
        </div>

        <div class="field">
          <label class="field-label" for="lab-title">
            <span>Title Tag</span>
            <span class="mono" id="lab-title-meta" style="color:${titleState};">${d.title.length} chars · ~${titlePx} / 600 px</span>
          </label>
          <input id="lab-title" class="input" type="text" value="${escapeHtml(d.title)}" placeholder="Write a compelling page title…" />
          <div class="meter-track"><div class="meter-fill" id="lab-title-bar" style="width:${titlePct}%;background:${titleState};"></div></div>
        </div>

        <div class="field">
          <label class="field-label" for="lab-desc">
            <span>Meta Description</span>
            <span class="mono" id="lab-desc-meta" style="color:${descState};">${d.description.length} chars · ~${descPx} / 920 px</span>
          </label>
          <textarea id="lab-desc" class="textarea" style="font-family:var(--font-sans);min-height:80px;" placeholder="Write a clear summary that earns clicks…">${escapeHtml(d.description)}</textarea>
          <div class="meter-track"><div class="meter-fill" id="lab-desc-bar" style="width:${descPct}%;background:${descState};"></div></div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label class="field-label" for="lab-url">Canonical URL</label>
            <input id="lab-url" class="input mono" type="text" value="${escapeHtml(d.url)}" />
          </div>
          <div class="field">
            <label class="field-label" for="lab-site">Site / Brand Name</label>
            <input id="lab-site" class="input" type="text" value="${escapeHtml(d.siteName)}" />
          </div>
        </div>

        <div style="border-top:1px solid var(--border);padding-top:14px;">
          <div class="card-header" style="margin-bottom:10px;">
            <h3 class="card-title">Structured Data (JSON-LD)</h3>
            <select id="lab-schema-type" class="select select-compact" style="width:auto;">
              <option value="Article" ${d.schemaType === 'Article' ? 'selected' : ''}>Article</option>
              <option value="FAQPage" ${d.schemaType === 'FAQPage' ? 'selected' : ''}>FAQPage</option>
              <option value="Product" ${d.schemaType === 'Product' ? 'selected' : ''}>Product</option>
            </select>
          </div>

          ${d.schemaType === 'Article' ? `
            <div class="field">
              <label class="field-label" for="lab-author">Author Name</label>
              <input id="lab-author" class="input" type="text" value="${escapeHtml(d.author)}" />
            </div>
          ` : ''}
          ${d.schemaType === 'Product' ? `
            <div class="field">
              <label class="field-label" for="lab-price">Price (USD)</label>
              <input id="lab-price" class="input mono" type="text" value="${escapeHtml(d.price)}" />
            </div>
          ` : ''}
          ${d.schemaType === 'FAQPage' ? `
            <div style="display:flex;flex-direction:column;gap:8px;">
              <input id="lab-faq-q1" class="input" placeholder="Question 1" value="${escapeHtml(d.faqQ1)}" />
              <input id="lab-faq-a1" class="input" placeholder="Answer 1" value="${escapeHtml(d.faqA1)}" />
              <input id="lab-faq-q2" class="input" placeholder="Question 2" value="${escapeHtml(d.faqQ2)}" />
              <input id="lab-faq-a2" class="input" placeholder="Answer 2" value="${escapeHtml(d.faqA2)}" />
            </div>
          ` : ''}
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="card">
          <div class="card-header" style="margin-bottom:10px;">
            <h2 class="card-title">Google SERP Preview</h2>
            <div class="chip-row">
              <button type="button" class="chip ${d.device === 'desktop' ? 'active' : ''}" data-lab-dev="desktop">Desktop</button>
              <button type="button" class="chip ${d.device === 'mobile' ? 'active' : ''}" data-lab-dev="mobile">Mobile</button>
            </div>
          </div>
          <div class="serp-preview ${d.device === 'mobile' ? 'mobile' : ''}" id="lab-serp-box">
            <div class="serp-site-row">
              <div class="serp-favicon" id="lab-fav">${escapeHtml((d.siteName || 'S')[0].toUpperCase())}</div>
              <div>
                <div class="serp-site-name" id="lab-serp-site">${escapeHtml(d.siteName || 'website.com')}</div>
                <div class="serp-url" id="lab-serp-url">${escapeHtml(d.url || 'https://example.com')}</div>
              </div>
            </div>
            <div class="serp-title" id="lab-serp-title">${escapeHtml(d.title || 'Your Page Title')}</div>
            <p class="serp-desc" id="lab-serp-desc">${escapeHtml(d.description || 'Your meta description preview appears here.')}</p>
          </div>
        </div>

        <div class="card">
          <div class="card-header" style="margin-bottom:10px;">
            <h2 class="card-title">Social Share Card (Open Graph)</h2>
          </div>
          <div class="og-card">
            <div class="og-image-placeholder">1200 × 630 og:image preview</div>
            <div class="og-body">
              <div class="og-host" id="lab-og-host">${escapeHtml(d.siteName || 'website.com')}</div>
              <div class="og-title" id="lab-og-title">${escapeHtml(d.title || 'Your Page Title')}</div>
              <p class="og-desc" id="lab-og-desc">${escapeHtml(d.description || '')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Generated HTML &lt;head&gt; + JSON-LD</h2>
          <p class="card-desc">Copy straight into your page template</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="lab-copy-btn">Copy Snippet</button>
      </div>
      <pre class="code-box" id="lab-code">${escapeHtml(generatedCode)}</pre>
    </div>
  `;

  // Live in-place updates so inputs never lose focus while typing
  const syncLive = () => {
    const tPx = estimatePx(d.title, 'title');
    const dPx = estimatePx(d.description, 'description');
    const tColor = tPx === 0 ? 'var(--fail)' : tPx > 600 ? 'var(--fail)' : tPx > 540 ? 'var(--warn)' : 'var(--ok)';
    const dColor = dPx === 0 ? 'var(--fail)' : dPx > 960 ? 'var(--fail)' : dPx < 550 ? 'var(--warn)' : 'var(--ok)';

    const tMeta = root.querySelector('#lab-title-meta');
    const dMeta = root.querySelector('#lab-desc-meta');
    const tBar = root.querySelector('#lab-title-bar');
    const dBar = root.querySelector('#lab-desc-bar');
    if (tMeta) { tMeta.textContent = `${d.title.length} chars · ~${tPx} / 600 px`; tMeta.style.color = tColor; }
    if (dMeta) { dMeta.textContent = `${d.description.length} chars · ~${dPx} / 920 px`; dMeta.style.color = dColor; }
    if (tBar) { tBar.style.width = `${Math.min(100, Math.round((tPx / 600) * 100))}%`; tBar.style.background = tColor; }
    if (dBar) { dBar.style.width = `${Math.min(100, Math.round((dPx / 920) * 100))}%`; dBar.style.background = dColor; }

    root.querySelector('#lab-serp-title').textContent = d.title || 'Your Page Title';
    root.querySelector('#lab-serp-desc').textContent = d.description || 'Your meta description preview appears here.';
    root.querySelector('#lab-serp-url').textContent = d.url || 'https://example.com';
    root.querySelector('#lab-serp-site').textContent = d.siteName || 'website.com';
    root.querySelector('#lab-fav').textContent = (d.siteName || 'S')[0].toUpperCase();
    root.querySelector('#lab-og-host').textContent = d.siteName || 'website.com';
    root.querySelector('#lab-og-title').textContent = d.title || 'Your Page Title';
    root.querySelector('#lab-og-desc').textContent = d.description || '';
    root.querySelector('#lab-code').textContent = buildHeadTags(d);
  };

  const bindField = (id, key) => {
    root.querySelector(id)?.addEventListener('input', (e) => {
      d[key] = e.target.value;
      syncLive();
    });
  };
  bindField('#lab-title', 'title');
  bindField('#lab-desc', 'description');
  bindField('#lab-url', 'url');
  bindField('#lab-site', 'siteName');
  bindField('#lab-author', 'author');
  bindField('#lab-price', 'price');
  bindField('#lab-faq-q1', 'faqQ1');
  bindField('#lab-faq-a1', 'faqA1');
  bindField('#lab-faq-q2', 'faqQ2');
  bindField('#lab-faq-a2', 'faqA2');

  root.querySelector('#lab-schema-type')?.addEventListener('change', (e) => {
    d.schemaType = e.target.value;
    renderLabView(root, ctx);
  });

  root.querySelectorAll('[data-lab-dev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      d.device = btn.dataset.labDev;
      renderLabView(root, ctx);
    });
  });

  root.querySelector('#lab-copy-btn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(buildHeadTags(d));
      ctx.toast('Copied <head> & JSON-LD snippet', 'ok');
    } catch {
      ctx.toast('Select and copy manually from the code box', 'err');
    }
  });
}
