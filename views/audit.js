import { escapeHtml, renderScoreRing, renderHeadingBars } from '../charts.js';
import { SAMPLE_AUDIT } from '../sample-data.js';
import { analyzeHtmlInBrowser } from '../browser-engine.js';

function safeHref(url = '') {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '#';
  } catch {
    return '#';
  }
}

export function renderAuditView(root, ctx) {
  const ui = ctx.state.auditUi || {
    url: '',
    inputMode: 'url',
    rawHtml: '',
    tab: 'issues',
    checkFilter: 'all',
    serpDevice: 'desktop',
    loading: false,
    error: ''
  };
  ctx.state.auditUi = ui;

  const audit = ctx.state.auditResult;
  const filteredChecks = audit?.checks?.filter((c) => ui.checkFilter === 'all' || c.status === ui.checkFilter) || [];

  root.innerHTML = `
    <div class="card">
      <div class="tabs" style="margin-bottom:14px;">
        <button type="button" class="tab ${ui.inputMode === 'url' ? 'active' : ''}" data-input-mode="url">Audit Live URL</button>
        <button type="button" class="tab ${ui.inputMode === 'html' ? 'active' : ''}" data-input-mode="html">Paste Raw HTML (Offline)</button>
      </div>

      ${ui.inputMode === 'url' ? `
        <form id="audit-form" class="search-bar">
          <input id="audit-url-input" class="input input-grow mono" type="text"
            placeholder="https://example.com/your-page" value="${escapeHtml(ui.url || (audit?.source !== 'sample-data' ? audit?.url : '') || '')}" required />
          <button class="btn btn-primary" type="submit" ${ui.loading ? 'disabled' : ''}>
            ${ui.loading ? '<span class="spinner"></span> Auditing…' : 'Run Audit'}
          </button>
        </form>
        <div style="margin-top:8px;font-size:12px;color:var(--ink-3);">
          Fetches HTML directly from your local server, checks redirects, meta tags, headings, links, images, JSON-LD schema, <code>robots.txt</code>, and <code>sitemap.xml</code>.
        </div>
      ` : `
        <form id="audit-html-form" style="display:flex;flex-direction:column;gap:10px;">
          <input id="audit-html-url" class="input mono" type="text" placeholder="Optional page URL for relative link resolution (e.g., https://mysite.com/post)" value="${escapeHtml(ui.url || '')}" />
          <textarea id="audit-raw-html" class="textarea" rows="6" placeholder="Paste full <!DOCTYPE html>… source here to audit without fetching over the network.">${escapeHtml(ui.rawHtml)}</textarea>
          <div style="display:flex;justify-content:flex-end;">
            <button class="btn btn-primary" type="submit" ${ui.loading ? 'disabled' : ''}>
              ${ui.loading ? '<span class="spinner"></span> Analyzing…' : 'Analyze HTML'}
            </button>
          </div>
        </form>
      `}
    </div>

    ${ui.error ? `<div class="notice notice-fail"><div><strong>Audit failed:</strong> ${escapeHtml(ui.error)}</div><button type="button" class="btn btn-sm" id="audit-load-sample">Load Sample Audit</button></div>` : ''}

    ${!audit ? `
      <div class="empty-state">
        <div class="empty-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
        </div>
        <h2 class="empty-title">Inspect any page's on-page SEO</h2>
        <p class="empty-desc">Enter a URL to inspect status codes, title pixel width, heading hierarchy, top keyword n-grams, alt text gaps, internal links, and structured data — or paste raw HTML for local drafts.</p>
        <div class="empty-actions">
          <button class="btn btn-primary btn-sm" type="button" id="audit-load-sample">Preview Sample Audit</button>
          <button class="btn btn-sm" type="button" data-input-mode="html">Paste Draft HTML</button>
        </div>
      </div>
    ` : `
      <!-- Summary Hero -->
      <div class="grid-main-side">
        <div class="card" style="display:flex;gap:22px;align-items:center;flex-wrap:wrap;">
          ${renderScoreRing(audit.score, 126, 'SEO Score')}
          <div style="flex:1;min-width:220px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <span class="badge ${audit.statusCode >= 200 && audit.statusCode < 300 ? 'badge-ok' : 'badge-fail'}">HTTP ${audit.statusCode}</span>
              ${audit.responseTimeMs ? `<span class="badge badge-neutral mono">${audit.responseTimeMs} ms</span>` : ''}
              <span class="badge ${audit.source === 'sample-data' ? 'badge-warn' : audit.source === 'client-html' ? 'badge-info' : 'badge-accent'}">${audit.source === 'sample-data' ? 'Sample Data' : audit.source === 'pasted-html' || audit.source === 'client-html' ? 'Analyzed HTML' : 'Live Fetch'}</span>
            </div>
            <div class="mono" style="font-size:12.5px;color:var(--ink-2);word-break:break-all;margin-bottom:10px;">
              ${escapeHtml(audit.finalUrl || audit.url)}
            </div>
            <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:13px;">
              <span><strong style="color:var(--fail);" class="tabular">${audit.summary.critical}</strong> critical</span>
              <span><strong style="color:var(--warn);" class="tabular">${audit.summary.warnings}</strong> warnings</span>
              <span><strong style="color:var(--ok);" class="tabular">${audit.summary.passed}</strong> passed</span>
            </div>
            <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-sm" type="button" id="audit-save-vault">Save to Vault</button>
              <button class="btn btn-sm" type="button" id="audit-send-lab">Edit in SERP Lab</button>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header" style="margin-bottom:10px;">
            <h2 class="card-title">SERP Snippet Preview</h2>
            <div class="chip-row">
              <button type="button" class="chip ${ui.serpDevice === 'desktop' ? 'active' : ''}" data-serp-dev="desktop">Desktop</button>
              <button type="button" class="chip ${ui.serpDevice === 'mobile' ? 'active' : ''}" data-serp-dev="mobile">Mobile</button>
            </div>
          </div>
          <div class="serp-preview ${ui.serpDevice === 'mobile' ? 'mobile' : ''}">
            <div class="serp-site-row">
              <div class="serp-favicon">${escapeHtml((audit.host || 'S')[0].toUpperCase())}</div>
              <div>
                <div class="serp-site-name">${escapeHtml(audit.host || 'website')}</div>
                <div class="serp-url">${escapeHtml(audit.finalUrl || audit.url)}</div>
              </div>
            </div>
            <div class="serp-title">${escapeHtml(audit.meta.title || '(Missing title tag)')}</div>
            <p class="serp-desc">${escapeHtml(audit.meta.description || 'No meta description found. Search engines will generate a snippet automatically from visible page copy.')}</p>
          </div>
          <div style="margin-top:10px;display:flex;gap:14px;font-size:12px;color:var(--ink-3);flex-wrap:wrap;">
            <span>Title: <strong class="mono">${audit.meta.titleLength}</strong> chars (~${audit.meta.titlePx} px)</span>
            <span>Description: <strong class="mono">${audit.meta.descriptionLength}</strong> chars (~${audit.meta.descriptionPx} px)</span>
          </div>
        </div>
      </div>

      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Word Count</div>
          <div class="stat-value">${audit.content.wordCount.toLocaleString()}</div>
          <div class="stat-note">~${audit.content.readingTimeMin} min read · ${audit.content.textToHtmlRatio}% ratio</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Headings</div>
          <div class="stat-value">${audit.headings.total}</div>
          <div class="stat-note">${audit.headings.counts.h1} H1 · ${audit.headings.counts.h2} H2 · ${audit.headings.counts.h3} H3</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Links</div>
          <div class="stat-value">${audit.links.internalCount + audit.links.externalCount}</div>
          <div class="stat-note">${audit.links.internalCount} internal · ${audit.links.externalCount} external</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Images</div>
          <div class="stat-value" style="${audit.images.missingAlt > 0 ? 'color:var(--fail);' : ''}">${audit.images.total}</div>
          <div class="stat-note">${audit.images.missingAlt} missing alt · ${audit.images.lazyLoaded} lazy</div>
        </div>
      </div>

      <!-- Detail Tabs -->
      <div class="card">
        <div class="tabs" style="margin-bottom:16px;">
          <button type="button" class="tab ${ui.tab === 'issues' ? 'active' : ''}" data-audit-tab="issues">Audit Checks (${audit.checks.length})</button>
          <button type="button" class="tab ${ui.tab === 'headings' ? 'active' : ''}" data-audit-tab="headings">Headings (${audit.headings.total})</button>
          <button type="button" class="tab ${ui.tab === 'keywords' ? 'active' : ''}" data-audit-tab="keywords">Content & Keywords</button>
          <button type="button" class="tab ${ui.tab === 'links' ? 'active' : ''}" data-audit-tab="links">Links & Images</button>
          <button type="button" class="tab ${ui.tab === 'technical' ? 'active' : ''}" data-audit-tab="technical">Meta, Schema & Files</button>
        </div>

        ${ui.tab === 'issues' ? `
          <div class="chip-row" style="margin-bottom:12px;">
            ${[
              ['all', `All (${audit.checks.length})`],
              ['fail', `Critical (${audit.summary.critical})`],
              ['warn', `Warnings (${audit.summary.warnings})`],
              ['pass', `Passed (${audit.summary.passed})`]
            ].map(([val, label]) => `
              <button type="button" class="chip ${ui.checkFilter === val ? 'active' : ''}" data-check-filter="${val}">${label}</button>
            `).join('')}
          </div>
          <div class="check-list">
            ${filteredChecks.length ? filteredChecks.map((c) => `
              <div class="check-item">
                <div class="check-dot ${c.status}">${c.status === 'pass' ? '✓' : c.status === 'warn' ? '!' : '×'}</div>
                <div class="check-body">
                  <div class="check-head">
                    <span class="check-title">${escapeHtml(c.title)}</span>
                    <span class="badge badge-neutral">${escapeHtml(c.category)}</span>
                  </div>
                  <div class="check-detail">${escapeHtml(c.detail)}</div>
                  <div class="check-rec">${escapeHtml(c.recommendation)}</div>
                </div>
              </div>
            `).join('') : `<div style="color:var(--ink-3);padding:20px;text-align:center;">No checks in this category.</div>`}
          </div>
        ` : ''}

        ${ui.tab === 'headings' ? `
          <div class="grid-main-side">
            <div class="heading-tree">
              ${audit.headings.items.length ? audit.headings.items.map((h) => `
                <div class="heading-node" style="margin-left:${Math.min(5, h.level - 1) * 18}px;">
                  <span class="h-tag h-tag-${h.level}">${h.tag.toUpperCase()}</span>
                  <span>${escapeHtml(h.text)}</span>
                </div>
              `).join('') : `<div style="color:var(--ink-3);">No headings found on this page.</div>`}
            </div>
            <div class="card" style="background:var(--surface-2);align-self:start;">
              <h3 class="card-title" style="margin-bottom:12px;">Heading Distribution</h3>
              ${renderHeadingBars(audit.headings.counts)}
              ${audit.headings.skippedLevels > 0 ? `<div class="notice notice-warn" style="margin-top:14px;">Skipped ${audit.headings.skippedLevels} heading level jump(s). Keep hierarchy sequential for accessibility and structure.</div>` : ''}
            </div>
          </div>
        ` : ''}

        ${ui.tab === 'keywords' ? `
          <div class="grid-3">
            <div>
              <h3 class="card-title" style="margin-bottom:10px;">Top 1-Word Terms</h3>
              <div class="table-wrap"><table><thead><tr><th>Term</th><th class="num">Count</th><th class="num">Density</th></tr></thead><tbody>
                ${audit.content.ngrams.unigrams.slice(0, 12).map((g) => `<tr><td>${escapeHtml(g.term)}</td><td class="num mono">${g.count}</td><td class="num mono">${g.density}%</td></tr>`).join('') || '<tr><td colspan="3" style="color:var(--ink-3);">Not enough text</td></tr>'}
              </tbody></table></div>
            </div>
            <div>
              <h3 class="card-title" style="margin-bottom:10px;">Top 2-Word Phrases</h3>
              <div class="table-wrap"><table><thead><tr><th>Phrase</th><th class="num">Count</th><th class="num">Density</th></tr></thead><tbody>
                ${audit.content.ngrams.bigrams.slice(0, 12).map((g) => `<tr><td>${escapeHtml(g.term)}</td><td class="num mono">${g.count}</td><td class="num mono">${g.density}%</td></tr>`).join('') || '<tr><td colspan="3" style="color:var(--ink-3);">No repeated bigrams</td></tr>'}
              </tbody></table></div>
            </div>
            <div>
              <h3 class="card-title" style="margin-bottom:10px;">Top 3-Word Phrases</h3>
              <div class="table-wrap"><table><thead><tr><th>Phrase</th><th class="num">Count</th><th class="num">Density</th></tr></thead><tbody>
                ${audit.content.ngrams.trigrams.slice(0, 12).map((g) => `<tr><td>${escapeHtml(g.term)}</td><td class="num mono">${g.count}</td><td class="num mono">${g.density}%</td></tr>`).join('') || '<tr><td colspan="3" style="color:var(--ink-3);">No repeated trigrams</td></tr>'}
              </tbody></table></div>
            </div>
          </div>
        ` : ''}

        ${ui.tab === 'links' ? `
          <div style="display:flex;flex-direction:column;gap:18px;">
            <div>
              <h3 class="card-title" style="margin-bottom:8px;">Images (${audit.images.total}) — ${audit.images.missingAlt} missing alt, ${audit.images.missingDims} missing dimensions</h3>
              <div class="table-wrap"><table><thead><tr><th>Source</th><th>Alt Text</th><th>Loading</th><th>Status</th></tr></thead><tbody>
                ${audit.images.items.slice(0, 25).map((img) => `
                  <tr>
                    <td class="mono" style="font-size:11.5px;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(img.src)}">${escapeHtml(img.src)}</td>
                    <td style="font-size:12.5px;">${img.hasAlt ? (img.alt ? escapeHtml(img.alt) : '<span style="color:var(--ink-3);">empty decorative</span>') : '<span style="color:var(--fail);">Missing</span>'}</td>
                    <td class="mono" style="font-size:11.5px;">${escapeHtml(img.loading || 'default')}</td>
                    <td><span class="badge ${img.hasAlt ? 'badge-ok' : 'badge-fail'}">${img.hasAlt ? 'OK' : 'No Alt'}</span></td>
                  </tr>
                `).join('') || '<tr><td colspan="4" style="color:var(--ink-3);text-align:center;">No images detected.</td></tr>'}
              </tbody></table></div>
            </div>

            <div class="grid-2">
              <div>
                <h3 class="card-title" style="margin-bottom:8px;">Internal Links (${audit.links.internalCount})</h3>
                <div class="table-wrap"><table><thead><tr><th>Anchor</th><th>URL</th></tr></thead><tbody>
                  ${audit.links.internal.slice(0, 20).map((l) => `
                    <tr>
                      <td style="font-size:12.5px;">${escapeHtml(l.anchor)}</td>
                      <td class="mono" style="font-size:11.5px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><a href="${escapeHtml(safeHref(l.href))}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.href)}</a></td>
                    </tr>
                  `).join('') || '<tr><td colspan="2" style="color:var(--ink-3);">None found</td></tr>'}
                </tbody></table></div>
              </div>
              <div>
                <h3 class="card-title" style="margin-bottom:8px;">External Links (${audit.links.externalCount})</h3>
                <div class="table-wrap"><table><thead><tr><th>Anchor</th><th>URL</th></tr></thead><tbody>
                  ${audit.links.external.slice(0, 20).map((l) => `
                    <tr>
                      <td style="font-size:12.5px;">${escapeHtml(l.anchor)} ${l.nofollow ? '<span class="badge badge-neutral">nofollow</span>' : ''}</td>
                      <td class="mono" style="font-size:11.5px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><a href="${escapeHtml(safeHref(l.href))}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.href)}</a></td>
                    </tr>
                  `).join('') || '<tr><td colspan="2" style="color:var(--ink-3);">None found</td></tr>'}
                </tbody></table></div>
              </div>
            </div>
          </div>
        ` : ''}

        ${ui.tab === 'technical' ? `
          <div class="grid-2">
            <div>
              <h3 class="card-title" style="margin-bottom:10px;">Meta & Technical Tags</h3>
              <div class="table-wrap"><table><tbody>
                <tr><th style="width:140px;">Canonical</th><td class="mono" style="font-size:12px;word-break:break-all;">${escapeHtml(audit.meta.canonical || 'Missing')}</td></tr>
                <tr><th>Robots Meta</th><td class="mono" style="font-size:12px;">${escapeHtml(audit.meta.robots || 'Not specified (defaults to index, follow)')}</td></tr>
                <tr><th>X-Robots-Tag</th><td class="mono" style="font-size:12px;">${escapeHtml(audit.meta.xRobotsTag || 'None')}</td></tr>
                <tr><th>Viewport</th><td class="mono" style="font-size:12px;">${escapeHtml(audit.meta.viewport || 'Missing')}</td></tr>
                <tr><th>HTML Lang</th><td class="mono" style="font-size:12px;">${escapeHtml(audit.meta.lang || 'Missing')}</td></tr>
                <tr><th>HTML Size</th><td class="mono" style="font-size:12px;">${audit.content.htmlSizeKb} KB</td></tr>
                <tr><th>Redirects</th><td class="mono" style="font-size:12px;">${audit.redirectChain?.length || 0} hop(s)</td></tr>
                <tr><th>OG Title</th><td style="font-size:12px;">${escapeHtml(audit.meta.og?.['og:title'] || 'Missing')}</td></tr>
                <tr><th>Twitter Card</th><td class="mono" style="font-size:12px;">${escapeHtml(audit.meta.twitter?.['twitter:card'] || 'Missing')}</td></tr>
              </tbody></table></div>
            </div>

            <div style="display:flex;flex-direction:column;gap:14px;">
              <div>
                <h3 class="card-title" style="margin-bottom:8px;">Structured Data (JSON-LD)</h3>
                ${audit.schemas.length ? audit.schemas.map((s) => `
                  <div style="margin-bottom:10px;">
                    <div style="display:flex;gap:6px;margin-bottom:6px;">
                      <span class="badge ${s.valid ? 'badge-ok' : 'badge-fail'}">${s.valid ? 'Valid JSON' : 'Invalid JSON'}</span>
                      ${s.types.map((t) => `<span class="badge badge-info">${escapeHtml(t)}</span>`).join('')}
                    </div>
                    <pre class="code-box" style="max-height:170px;">${escapeHtml(s.raw)}</pre>
                  </div>
                `).join('') : `<div class="notice">No JSON-LD structured data detected on this page.</div>`}
              </div>

              ${audit.techFiles ? `
                <div>
                  <h3 class="card-title" style="margin-bottom:8px;">Site Files</h3>
                  <div style="display:flex;flex-direction:column;gap:8px;">
                    <div class="card" style="padding:10px 12px;background:var(--surface-2);">
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                        <strong class="mono" style="font-size:12px;">/robots.txt</strong>
                        <span class="badge ${audit.techFiles.robots.exists ? 'badge-ok' : 'badge-warn'}">${audit.techFiles.robots.exists ? `HTTP ${audit.techFiles.robots.status}` : 'Not found'}</span>
                      </div>
                      ${audit.techFiles.robots.preview ? `<pre class="code-box" style="max-height:100px;font-size:11px;">${escapeHtml(audit.techFiles.robots.preview)}</pre>` : ''}
                    </div>
                    <div class="card" style="padding:10px 12px;background:var(--surface-2);">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong class="mono" style="font-size:12px;">/sitemap.xml</strong>
                        <span class="badge ${audit.techFiles.sitemap.exists ? 'badge-ok' : 'badge-warn'}">${audit.techFiles.sitemap.exists ? `HTTP ${audit.techFiles.sitemap.status} (${Math.round((audit.techFiles.sitemap.sizeBytes || 0) / 1024)} KB)` : 'Not found'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        ` : ''}
      </div>
    `}
  `;

  // Wire events
  root.querySelectorAll('[data-input-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.inputMode = btn.dataset.inputMode;
      ui.error = '';
      renderAuditView(root, ctx);
    });
  });

  root.querySelector('#audit-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = root.querySelector('#audit-url-input').value.trim();
    if (!url) return;
    ui.url = url;
    ui.loading = true;
    ui.error = '';
    renderAuditView(root, ctx);
    try {
      if (!ctx.state.serverOnline) {
        ui.inputMode = 'html';
        ui.error = 'Live cross-origin URL fetching requires the local Node server (node server.mjs). On the hosted site, paste any page HTML below for instant full auditing!';
        return;
      }
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, includeTechFiles: true })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      ctx.state.auditResult = json;
      ui.tab = 'issues';
      ctx.toast(`Audited ${json.host} — Score ${json.score}/100`, 'ok');
    } catch (err) {
      ui.error = err.message;
    } finally {
      ui.loading = false;
      renderAuditView(root, ctx);
    }
  });

  root.querySelector('#audit-html-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rawHtml = root.querySelector('#audit-raw-html').value;
    const url = root.querySelector('#audit-html-url').value.trim();
    if (!rawHtml.trim()) return;
    ui.rawHtml = rawHtml;
    ui.url = url;
    ui.loading = true;
    ui.error = '';
    renderAuditView(root, ctx);
    try {
      if (ctx.state.serverOnline) {
        const res = await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rawHtml, url: url || 'https://example.com/' })
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
        ctx.state.auditResult = json;
      } else {
        ctx.state.auditResult = analyzeHtmlInBrowser(rawHtml, url || 'https://example.com/');
      }
      ui.tab = 'issues';
      ctx.toast(`Analyzed pasted HTML — Score ${ctx.state.auditResult.score}/100`, 'ok');
    } catch (err) {
      ui.error = err.message;
    } finally {
      ui.loading = false;
      renderAuditView(root, ctx);
    }
  });

  root.querySelector('#audit-load-sample')?.addEventListener('click', () => {
    ctx.state.auditResult = SAMPLE_AUDIT;
    ui.error = '';
    renderAuditView(root, ctx);
    ctx.toast('Loaded sample page audit');
  });

  root.querySelectorAll('[data-audit-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.tab = btn.dataset.auditTab;
      renderAuditView(root, ctx);
    });
  });

  root.querySelectorAll('[data-check-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.checkFilter = btn.dataset.checkFilter;
      renderAuditView(root, ctx);
    });
  });

  root.querySelectorAll('[data-serp-dev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.serpDevice = btn.dataset.serpDev;
      renderAuditView(root, ctx);
    });
  });

  root.querySelector('#audit-save-vault')?.addEventListener('click', () => {
    if (audit) ctx.saveAudit(audit);
  });

  root.querySelector('#audit-send-lab')?.addEventListener('click', () => {
    if (audit) {
      ctx.state.labData = {
        ...ctx.state.labData,
        title: audit.meta.title || '',
        description: audit.meta.description || '',
        url: audit.finalUrl || audit.url || '',
        siteName: audit.host || ''
      };
      ctx.navigate('lab');
      ctx.toast('Loaded page metadata into SERP & Schema Lab');
    }
  });
}
