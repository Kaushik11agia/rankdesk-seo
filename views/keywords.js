import { escapeHtml, renderStackedBar } from '../charts.js';
import { SAMPLE_KEYWORDS } from '../sample-data.js';
import { expandKeywordsInBrowser } from '../browser-engine.js';

const INTENT_BADGE = {
  Informational: 'badge-info',
  Commercial: 'badge-warn',
  Transactional: 'badge-ok',
  Navigational: 'badge-nav'
};

function difficultyColor(kd) {
  if (kd <= 35) return 'var(--ok)';
  if (kd <= 60) return 'var(--warn)';
  return 'var(--fail)';
}

function downloadCsv(rows, filename) {
  const header = ['Keyword', 'Intent', 'Est. Difficulty', 'Value Index', 'Opportunity', 'Cluster', 'Source Group'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [
    header.map(esc).join(','),
    ...rows.map((r) => [r.keyword, r.intent, r.estDifficulty, r.valueScore, r.opportunity, r.cluster || '', r.sourceGroup || ''].map(esc).join(','))
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function renderKeywordsView(root, ctx) {
  const ui = ctx.state.kwUi || {
    seed: '',
    gl: 'us',
    mode: 'standard',
    intentFilter: 'All',
    clusterFilter: null,
    filterText: '',
    sortBy: 'opportunity',
    sortDir: 'desc',
    loading: false,
    error: ''
  };
  ctx.state.kwUi = ui;

  const data = ctx.state.keywordResults;
  const savedSet = new Set((ctx.state.vault.keywords || []).map((k) => k.keyword.toLowerCase()));

  // Build keyword -> cluster lookup
  const clusterMap = new Map();
  if (data?.clusters) {
    for (const c of data.clusters) {
      for (const kw of c.keywords) clusterMap.set(kw.toLowerCase(), c.topic);
    }
  }

  let filtered = [];
  if (data?.keywords) {
    filtered = data.keywords
      .map((k) => ({ ...k, cluster: clusterMap.get(k.keyword.toLowerCase()) || 'Core / General' }))
      .filter((k) => {
        if (ui.intentFilter !== 'All' && k.intent !== ui.intentFilter) return false;
        if (ui.clusterFilter && k.cluster !== ui.clusterFilter) return false;
        if (ui.filterText && !k.keyword.toLowerCase().includes(ui.filterText.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => {
        const dir = ui.sortDir === 'asc' ? 1 : -1;
        if (ui.sortBy === 'keyword') return a.keyword.localeCompare(b.keyword) * dir;
        if (ui.sortBy === 'intent') return a.intent.localeCompare(b.intent) * dir;
        return ((a[ui.sortBy] ?? 0) - (b[ui.sortBy] ?? 0)) * dir;
      });
  }

  const intentCounts = data?.intentBreakdown || {};
  const avgDiff = data?.keywords?.length
    ? Math.round(data.keywords.reduce((s, k) => s + k.estDifficulty, 0) / data.keywords.length)
    : 0;
  const easyCount = data?.keywords?.filter((k) => k.estDifficulty <= 38).length || 0;

  root.innerHTML = `
    <div class="card">
      <form id="kw-form" class="search-bar">
        <input id="kw-seed-input" class="input input-grow" type="text"
          placeholder="Enter a seed keyword (e.g., technical seo, standing desk, coffee grinder)…"
          value="${escapeHtml(ui.seed || data?.seed || '')}" required />
        <select id="kw-gl" class="select select-compact" aria-label="Country">
          <option value="us" ${ui.gl === 'us' ? 'selected' : ''}>US (EN)</option>
          <option value="gb" ${ui.gl === 'gb' ? 'selected' : ''}>UK (EN)</option>
          <option value="in" ${ui.gl === 'in' ? 'selected' : ''}>India (EN)</option>
          <option value="ca" ${ui.gl === 'ca' ? 'selected' : ''}>Canada (EN)</option>
          <option value="au" ${ui.gl === 'au' ? 'selected' : ''}>Australia (EN)</option>
        </select>
        <select id="kw-mode" class="select select-compact" aria-label="Expansion depth">
          <option value="standard" ${ui.mode === 'standard' ? 'selected' : ''}>Standard (~10 modifiers)</option>
          <option value="deep" ${ui.mode === 'deep' ? 'selected' : ''}>Deep (+A–Z & templates)</option>
        </select>
        <button class="btn btn-primary" type="submit" ${ui.loading ? 'disabled' : ''}>
          ${ui.loading ? '<span class="spinner"></span> Researching…' : 'Explore Keywords'}
        </button>
      </form>
      <div style="margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--ink-3);">
        <span>Queries live autocomplete suggestions, classifies search intent, groups topic clusters, and scores heuristic difficulty.</span>
        ${data ? `<span class="badge ${data.isLive ? 'badge-ok' : data.isClientExpanded ? 'badge-info' : 'badge-warn'}">${data.isLive ? `Live · ${escapeHtml(data.sources.join(', '))}` : data.isClientExpanded ? 'Client Expansion' : data.isSample ? 'Sample Data' : 'Offline'}</span>` : ''}
      </div>
    </div>

    ${ui.error ? `<div class="notice notice-fail"><div><strong>Lookup notice:</strong> ${escapeHtml(ui.error)}</div><button class="btn btn-sm" id="kw-load-sample" type="button">Load Sample Data</button></div>` : ''}

    ${!data ? `
      <div class="empty-state">
        <div class="empty-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </div>
        <h2 class="empty-title">Start with a seed topic</h2>
        <p class="empty-desc">Pull real question and modifier suggestions from autocomplete, automatically group them into content clusters, and save the best opportunities to your Vault.</p>
        <div class="empty-actions">
          <button class="btn btn-primary btn-sm" type="button" data-quick-seed="technical seo">Try "technical seo"</button>
          <button class="btn btn-sm" type="button" data-quick-seed="nextjs performance">Try "nextjs performance"</button>
          <button class="btn btn-sm" type="button" id="kw-load-sample">Preview Sample Dataset</button>
        </div>
      </div>
    ` : `
      <div class="notice notice-accent">
        <div>
          <strong>Note on metrics:</strong> Suggestions come live from public search autocomplete when online. <strong>Est. Difficulty</strong>, <strong>Value Index</strong>, and <strong>Opportunity</strong> are transparent heuristic scores based on query length, specificity, and intent — not paid clickstream search volumes. Import a Search Console CSV in <em>CSV Quick Wins</em> for real impression & click data.
        </div>
      </div>

      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Keyword Ideas</div>
          <div class="stat-value">${data.total}</div>
          <div class="stat-note">for "${escapeHtml(data.seed)}"</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Topic Clusters</div>
          <div class="stat-value">${data.clusters.length}</div>
          <div class="stat-note">grouped by root terms</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Low-Difficulty Wins</div>
          <div class="stat-value" style="color:var(--ok);">${easyCount}</div>
          <div class="stat-note">est. difficulty ≤ 38</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Avg. Difficulty</div>
          <div class="stat-value">${avgDiff}<span style="font-size:15px;color:var(--ink-3);font-weight:500;">/100</span></div>
          <div class="stat-note">heuristic competition</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:10px;">
          <h2 class="card-title">Search Intent Distribution</h2>
          <span style="font-size:12px;color:var(--ink-3);">Click a filter pill below to isolate intent</span>
        </div>
        ${renderStackedBar([
          { label: 'Informational', value: intentCounts.Informational || 0, color: 'var(--info)' },
          { label: 'Commercial', value: intentCounts.Commercial || 0, color: 'var(--warn)' },
          { label: 'Transactional', value: intentCounts.Transactional || 0, color: 'var(--ok)' },
          { label: 'Navigational', value: intentCounts.Navigational || 0, color: 'var(--nav)' }
        ])}
      </div>

      <div class="grid-side-main">
        <div class="card" style="align-self:start;">
          <div class="card-header">
            <div>
              <h2 class="card-title">Topic Clusters</h2>
              <p class="card-desc">Filter ideas by sub-topic</p>
            </div>
            ${ui.clusterFilter ? `<button class="btn btn-ghost btn-xs" id="kw-clear-cluster" type="button">Reset</button>` : ''}
          </div>
          <div class="cluster-list">
            <button type="button" class="cluster-item ${!ui.clusterFilter ? 'active' : ''}" data-cluster="">
              <div>
                <div class="cluster-name">All Keywords</div>
                <div class="cluster-meta">${data.total} terms</div>
              </div>
              <span class="badge badge-neutral">${data.total}</span>
            </button>
            ${data.clusters.map((c) => `
              <button type="button" class="cluster-item ${ui.clusterFilter === c.topic ? 'active' : ''}" data-cluster="${escapeHtml(c.topic)}">
                <div style="min-width:0;">
                  <div class="cluster-name" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(c.topic)}</div>
                  <div class="cluster-meta">Avg KD ${c.avgDifficulty} · Opp ${c.avgOpportunity}</div>
                </div>
                <span class="badge badge-neutral">${c.count}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="chip-row">
              ${['All', 'Informational', 'Commercial', 'Transactional', 'Navigational'].map((intent) => `
                <button type="button" class="chip ${ui.intentFilter === intent ? 'active' : ''}" data-intent="${intent}">${intent}</button>
              `).join('')}
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <input id="kw-filter-text" class="input" type="search" placeholder="Filter table…" value="${escapeHtml(ui.filterText)}" style="width:170px;padding:6px 10px;font-size:12.5px;" />
              <button type="button" class="btn btn-sm" id="kw-export-csv">Export CSV</button>
              <button type="button" class="btn btn-sm" id="kw-save-all">Save Filtered</button>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th class="sortable" data-sort="keyword">Keyword ${ui.sortBy === 'keyword' ? (ui.sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                  <th class="sortable" data-sort="intent">Intent ${ui.sortBy === 'intent' ? (ui.sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                  <th>Cluster</th>
                  <th class="num sortable" data-sort="estDifficulty">Est. KD ${ui.sortBy === 'estDifficulty' ? (ui.sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                  <th class="num sortable" data-sort="opportunity">Opportunity ${ui.sortBy === 'opportunity' ? (ui.sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                  <th class="num">Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length ? filtered.map((k) => {
                  const isSaved = savedSet.has(k.keyword.toLowerCase());
                  return `
                    <tr>
                      <td>
                        <div style="font-weight:500;">${escapeHtml(k.keyword)}</div>
                        <div style="font-size:11.5px;color:var(--ink-3);">${k.wordCount} words · ${escapeHtml(k.sourceGroup || 'Seed')}</div>
                      </td>
                      <td><span class="badge ${INTENT_BADGE[k.intent] || 'badge-neutral'}">${escapeHtml(k.intent)}</span></td>
                      <td><span style="font-size:12px;color:var(--ink-2);">${escapeHtml(k.cluster)}</span></td>
                      <td class="num">
                        <div class="inline-meter">
                          <div class="meter-track"><div class="meter-fill" style="width:${k.estDifficulty}%;background:${difficultyColor(k.estDifficulty)};"></div></div>
                          <span class="mono" style="width:24px;">${k.estDifficulty}</span>
                        </div>
                      </td>
                      <td class="num">
                        <strong class="mono" style="color:${k.opportunity >= 75 ? 'var(--accent-text)' : 'var(--ink)'};">${k.opportunity}</strong>
                      </td>
                      <td class="num" style="white-space:nowrap;">
                        <button type="button" class="btn btn-xs ${isSaved ? 'btn-ghost' : ''}" data-save-kw="${escapeHtml(k.keyword)}" ${isSaved ? 'disabled' : ''}>
                          ${isSaved ? 'Saved' : '+ Save'}
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('') : `<tr><td colspan="6" style="text-align:center;color:var(--ink-3);padding:24px;">No keywords match the current filter.</td></tr>`}
              </tbody>
            </table>
          </div>
          <div style="margin-top:10px;font-size:12px;color:var(--ink-3);">Showing ${filtered.length} of ${data.total} keywords.</div>
        </div>
      </div>
    `}
  `;

  // Wire events
  const runSearch = async (seedText) => {
    const seed = String(seedText ?? root.querySelector('#kw-seed-input')?.value ?? '').trim();
    if (!seed) return;
    ui.seed = seed;
    ui.gl = root.querySelector('#kw-gl')?.value || ui.gl;
    ui.mode = root.querySelector('#kw-mode')?.value || ui.mode;
    ui.loading = true;
    ui.error = '';
    ui.clusterFilter = null;
    ui.intentFilter = 'All';
    renderKeywordsView(root, ctx);

    try {
      if (ctx.state.serverOnline) {
        const qs = new URLSearchParams({ seed, gl: ui.gl, hl: 'en', mode: ui.mode });
        const res = await fetch(`/api/keywords?${qs}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
        ctx.state.keywordResults = json;
        if (!json.isLive) {
          ctx.state.keywordResults = expandKeywordsInBrowser(seed, ui.gl, ui.mode);
          ctx.toast(`Expanded ${ctx.state.keywordResults.total} keywords locally (autocomplete unreachable)`, 'info');
        } else {
          ctx.toast(`Found ${json.total} live keyword ideas via ${json.sources.join(', ')}`, 'ok');
        }
      } else {
        ctx.state.keywordResults = expandKeywordsInBrowser(seed, ui.gl, ui.mode);
        ctx.toast(`Generated ${ctx.state.keywordResults.total} clustered keywords for "${seed}"`, 'ok');
      }
    } catch (err) {
      ctx.state.keywordResults = expandKeywordsInBrowser(seed, ui.gl, ui.mode);
      ctx.toast(`Used client keyword engine (${err.message})`);
    } finally {
      ui.loading = false;
      renderKeywordsView(root, ctx);
    }
  };

  root.querySelector('#kw-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    runSearch();
  });

  root.querySelectorAll('[data-quick-seed]').forEach((btn) => {
    btn.addEventListener('click', () => runSearch(btn.dataset.quickSeed));
  });

  root.querySelectorAll('#kw-load-sample').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.state.keywordResults = SAMPLE_KEYWORDS;
      ui.seed = SAMPLE_KEYWORDS.seed;
      ui.error = '';
      renderKeywordsView(root, ctx);
      ctx.toast('Loaded sample keyword dataset');
    });
  });

  root.querySelectorAll('[data-intent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.intentFilter = btn.dataset.intent;
      renderKeywordsView(root, ctx);
    });
  });

  root.querySelectorAll('[data-cluster]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.clusterFilter = btn.dataset.cluster || null;
      renderKeywordsView(root, ctx);
    });
  });

  root.querySelector('#kw-clear-cluster')?.addEventListener('click', () => {
    ui.clusterFilter = null;
    renderKeywordsView(root, ctx);
  });

  const filterInput = root.querySelector('#kw-filter-text');
  if (filterInput) {
    filterInput.addEventListener('input', () => {
      ui.filterText = filterInput.value;
      const pos = filterInput.selectionStart;
      renderKeywordsView(root, ctx);
      const next = root.querySelector('#kw-filter-text');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });
  }

  root.querySelectorAll('th.sortable').forEach((th) => {
    th.addEventListener('click', () => {
      const col = th.dataset.sort;
      if (ui.sortBy === col) ui.sortDir = ui.sortDir === 'asc' ? 'desc' : 'asc';
      else {
        ui.sortBy = col;
        ui.sortDir = col === 'keyword' || col === 'intent' ? 'asc' : 'desc';
      }
      renderKeywordsView(root, ctx);
    });
  });

  root.querySelectorAll('[data-save-kw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kwText = btn.dataset.saveKw;
      const item = filtered.find((k) => k.keyword === kwText);
      if (item) {
        ctx.saveKeywords([item]);
        renderKeywordsView(root, ctx);
      }
    });
  });

  root.querySelector('#kw-save-all')?.addEventListener('click', () => {
    if (filtered.length) {
      ctx.saveKeywords(filtered);
      renderKeywordsView(root, ctx);
    }
  });

  root.querySelector('#kw-export-csv')?.addEventListener('click', () => {
    if (filtered.length) {
      downloadCsv(filtered, `keywords-${(data.seed || 'export').replace(/[^a-z0-9]+/gi, '-')}.csv`);
      ctx.toast(`Exported ${filtered.length} keywords to CSV`, 'ok');
    }
  });
}
