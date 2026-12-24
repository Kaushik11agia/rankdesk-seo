import { escapeHtml, renderCompareBar, scoreColor } from '../charts.js';
import { SAMPLE_COMPARE } from '../sample-data.js';
import { analyzeHtmlInBrowser, compareAnalyses } from '../browser-engine.js';

export function renderCompareView(root, ctx) {
  const ui = ctx.state.compareUi || {
    urlA: '',
    urlB: '',
    mode: ctx.state.serverOnline ? 'url' : 'html',
    htmlA: '',
    htmlB: '',
    loading: false,
    error: ''
  };
  ctx.state.compareUi = ui;
  const cmp = ctx.state.compareResult;

  root.innerHTML = `
    <div class="card">
      <div class="tabs" style="margin-bottom:14px;">
        <button type="button" class="tab ${ui.mode === 'url' ? 'active' : ''}" data-cmp-mode="url">Compare Live URLs</button>
        <button type="button" class="tab ${ui.mode === 'html' ? 'active' : ''}" data-cmp-mode="html">Compare Pasted HTML</button>
      </div>
      ${ui.mode === 'url' ? `
        <form id="cmp-form" style="display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end;">
          <div class="field">
            <label class="field-label" for="cmp-a">Your Page (URL A)</label>
            <input id="cmp-a" class="input mono" type="text" placeholder="https://yoursite.com/page" value="${escapeHtml(ui.urlA)}" required />
          </div>
          <div class="field">
            <label class="field-label" for="cmp-b">Competitor Page (URL B)</label>
            <input id="cmp-b" class="input mono" type="text" placeholder="https://competitor.com/ranking-page" value="${escapeHtml(ui.urlB)}" required />
          </div>
          <button class="btn btn-primary" type="submit" ${ui.loading ? 'disabled' : ''} style="height:38px;">
            ${ui.loading ? '<span class="spinner"></span> Comparing…' : 'Compare'}
          </button>
        </form>
      ` : `
        <form id="cmp-html-form" style="display:flex;flex-direction:column;gap:12px;">
          <div class="grid-2">
            <div class="field">
              <label class="field-label" for="cmp-html-a">Page A HTML</label>
              <textarea id="cmp-html-a" class="textarea" rows="5" placeholder="Paste your page HTML…">${escapeHtml(ui.htmlA || '')}</textarea>
            </div>
            <div class="field">
              <label class="field-label" for="cmp-html-b">Page B (Competitor) HTML</label>
              <textarea id="cmp-html-b" class="textarea" rows="5" placeholder="Paste competitor page HTML…">${escapeHtml(ui.htmlB || '')}</textarea>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:12px;color:var(--ink-3);">Works 100% locally in your browser — no backend needed.</span>
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn btn-sm" id="cmp-load-sample">Load Sample Comparison</button>
              <button class="btn btn-primary btn-sm" type="submit">Compare HTML</button>
            </div>
          </div>
        </form>
      `}
      <div style="margin-top:10px;font-size:12px;color:var(--ink-3);">
        Benchmarks on-page score, content depth, headings, images, links, and surfaces exact keyword coverage gaps between two pages.
      </div>
    </div>

    ${ui.error ? `<div class="notice notice-fail"><div><strong>Comparison failed:</strong> ${escapeHtml(ui.error)}</div></div>` : ''}

    ${!cmp ? `
      <div class="empty-state">
        <div class="empty-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7" height="16" rx="1.5"/><rect x="14" y="4" width="7" height="16" rx="1.5"/></svg>
        </div>
        <h2 class="empty-title">Compare your page against a ranking competitor</h2>
        <p class="empty-desc">See side-by-side metadata, word count, heading counts, internal links, JSON-LD schema, and the exact terms your competitor uses that you don't.</p>
      </div>
    ` : `
      <div class="grid-2">
        ${[cmp.pageA, cmp.pageB].map((p, idx) => `
          <div class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;">
              <span class="badge ${idx === 0 ? 'badge-accent' : 'badge-info'}">${idx === 0 ? 'URL A · Primary' : 'URL B · Competitor'}</span>
              <strong class="mono" style="font-size:20px;color:${scoreColor(p.score)};">${p.score}<span style="font-size:12px;color:var(--ink-3);">/100</span></strong>
            </div>
            <div class="mono" style="font-size:12px;color:var(--ink-3);word-break:break-all;margin-bottom:6px;">${escapeHtml(p.finalUrl)}</div>
            <div style="font-weight:600;font-size:14.5px;margin-bottom:4px;">${escapeHtml(p.meta.title || '(Missing title)')}</div>
            <div style="font-size:12.5px;color:var(--ink-2);">${escapeHtml(p.meta.description || 'No meta description')}</div>
          </div>
        `).join('')}
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Head-to-Head Metrics</h2>
        </div>
        <div class="grid-2" style="gap:20px 28px;">
          ${renderCompareBar(cmp.pageA.host, cmp.pageB.host, cmp.pageA.content.wordCount, cmp.pageB.content.wordCount, (v) => `${v.toLocaleString()} words`)}
          ${renderCompareBar(cmp.pageA.host, cmp.pageB.host, cmp.pageA.headings.total, cmp.pageB.headings.total, (v) => `${v} headings`)}
          ${renderCompareBar(cmp.pageA.host, cmp.pageB.host, cmp.pageA.links.internalCount, cmp.pageB.links.internalCount, (v) => `${v} internal links`)}
          ${renderCompareBar(cmp.pageA.host, cmp.pageB.host, cmp.pageA.links.externalCount, cmp.pageB.links.externalCount, (v) => `${v} external links`)}
          ${renderCompareBar(cmp.pageA.host, cmp.pageB.host, cmp.pageA.images.total, cmp.pageB.images.total, (v) => `${v} images`)}
          ${renderCompareBar(cmp.pageA.host, cmp.pageB.host, cmp.pageA.responseTimeMs || 1, cmp.pageB.responseTimeMs || 1, (v) => `${v} ms TTFB`)}
        </div>
      </div>

      <div class="grid-3">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Shared Terms</h3>
            <span class="badge badge-accent">${cmp.keywordGap.shared.length}</span>
          </div>
          <div class="term-cloud">
            ${cmp.keywordGap.shared.slice(0, 24).map((t) => `<span class="term-pill">${escapeHtml(t.term)} <span class="term-count">${t.countA}/${t.countB}</span></span>`).join('') || '<span style="color:var(--ink-3);font-size:12.5px;">No overlapping top terms</span>'}
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Only on URL A</h3>
            <span class="badge badge-ok">${cmp.keywordGap.onlyA.length}</span>
          </div>
          <div class="term-cloud">
            ${cmp.keywordGap.onlyA.slice(0, 24).map((t) => `<span class="term-pill">${escapeHtml(t.term)} <span class="term-count">${t.countA}</span></span>`).join('') || '<span style="color:var(--ink-3);font-size:12.5px;">None unique in top terms</span>'}
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Gap (Only on URL B)</h3>
            <span class="badge badge-warn">${cmp.keywordGap.onlyB.length}</span>
          </div>
          <div class="term-cloud">
            ${cmp.keywordGap.onlyB.slice(0, 24).map((t) => `<span class="term-pill">${escapeHtml(t.term)} <span class="term-count">${t.countB}</span></span>`).join('') || '<span style="color:var(--ink-3);font-size:12.5px;">No gaps detected</span>'}
          </div>
        </div>
      </div>
    `}
  `;

  root.querySelectorAll('[data-cmp-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.mode = btn.dataset.cmpMode;
      ui.error = '';
      renderCompareView(root, ctx);
    });
  });

  root.querySelector('#cmp-load-sample')?.addEventListener('click', () => {
    ctx.state.compareResult = SAMPLE_COMPARE;
    ui.error = '';
    renderCompareView(root, ctx);
    ctx.toast('Loaded sample comparison');
  });

  root.querySelector('#cmp-html-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const htmlA = root.querySelector('#cmp-html-a').value;
    const htmlB = root.querySelector('#cmp-html-b').value;
    if (!htmlA.trim() || !htmlB.trim()) {
      ui.error = 'Paste HTML for both Page A and Page B to compare.';
      renderCompareView(root, ctx);
      return;
    }
    ui.htmlA = htmlA;
    ui.htmlB = htmlB;
    ui.error = '';
    const pageA = analyzeHtmlInBrowser(htmlA, 'https://page-a.example/');
    const pageB = analyzeHtmlInBrowser(htmlB, 'https://page-b.example/');
    ctx.state.compareResult = compareAnalyses(pageA, pageB);
    renderCompareView(root, ctx);
    ctx.toast('HTML comparison complete', 'ok');
  });

  root.querySelector('#cmp-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const urlA = root.querySelector('#cmp-a').value.trim();
    const urlB = root.querySelector('#cmp-b').value.trim();
    if (!urlA || !urlB) return;
    if (!ctx.state.serverOnline) {
      ui.mode = 'html';
      ui.error = 'Live URL comparison requires running node server.mjs locally. On the hosted site, switch to Compare Pasted HTML or explore the pre-loaded sample comparison!';
      renderCompareView(root, ctx);
      return;
    }
    ui.urlA = urlA;
    ui.urlB = urlB;
    ui.loading = true;
    ui.error = '';
    renderCompareView(root, ctx);

    try {
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urlA, urlB })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      ctx.state.compareResult = json;
      ctx.toast('Comparison complete', 'ok');
    } catch (err) {
      ui.error = err.message;
    } finally {
      ui.loading = false;
      renderCompareView(root, ctx);
    }
  });
}
