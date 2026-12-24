import { escapeHtml, renderOpportunityScatter } from '../charts.js';
import { SAMPLE_GSC_CSV } from '../sample-data.js';

// RFC-4180 aware CSV parser (handles quoted fields, commas, CRLF)
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length) {
    row.push(field.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
  }
  return rows;
}

function toNum(v) {
  if (v == null) return 0;
  const cleaned = String(v).replace(/[%,$\s,]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function parseSeoDataset(csvText, sourceName = 'Uploaded CSV') {
  const rawRows = parseCsv(csvText);
  if (rawRows.length < 2) throw new Error('CSV must include a header row and at least one data row.');
  const headers = rawRows[0].map((h) => h.toLowerCase());

  const findCol = (patterns) => headers.findIndex((h) => patterns.some((p) => p.test(h)));
  const qCol = findCol([/quer/, /keyword/, /term/, /^page$/, /url/]);
  const cCol = findCol([/click/, /traffic/]);
  const iCol = findCol([/impress/, /volume/, /search vol/]);
  const ctrCol = findCol([/\bctr\b/]);
  const pCol = findCol([/pos/, /rank/, /\bkd\b/, /difficulty/]);

  if (qCol === -1) throw new Error('Could not find a Query or Keyword column in the CSV header.');

  const rows = rawRows.slice(1).map((cols) => {
    const query = cols[qCol] || '';
    const clicks = cCol !== -1 ? toNum(cols[cCol]) : 0;
    const impressions = iCol !== -1 ? toNum(cols[iCol]) : 0;
    let ctr = ctrCol !== -1 ? toNum(cols[ctrCol]) : (impressions > 0 ? (clicks / impressions) * 100 : 0);
    // Normalize fraction CTR (e.g. 0.045 -> 4.5%)
    if (ctrCol !== -1 && !String(cols[ctrCol]).includes('%') && ctr > 0 && ctr < 1) {
      ctr = ctr * 100;
    }
    const position = pCol !== -1 ? toNum(cols[pCol]) : 0;
    // Quick win score: high impressions + striking distance (pos 4-20) + room to raise CTR
    const inStrike = position >= 4 && position <= 20;
    const isQuickWin = inStrike && impressions > 0 && ctr < 5;
    const upsideClicks = inStrike ? Math.max(0, Math.round(impressions * 0.045 - clicks)) : 0;

    return {
      query,
      clicks: Math.round(clicks),
      impressions: Math.round(impressions),
      ctr: Number(ctr.toFixed(2)),
      position: Number(position.toFixed(1)),
      isQuickWin,
      upsideClicks
    };
  }).filter((r) => r.query);

  return { sourceName, rows, hasPosition: pCol !== -1, hasCtr: ctrCol !== -1 };
}

export function renderGscView(root, ctx) {
  const ui = ctx.state.gscUi || {
    filter: 'all',
    search: '',
    sortBy: 'upsideClicks',
    sortDir: 'desc',
    error: ''
  };
  ctx.state.gscUi = ui;
  const ds = ctx.state.gscData;

  let filtered = [];
  if (ds?.rows) {
    filtered = ds.rows
      .filter((r) => {
        if (ui.filter === 'quick' && !r.isQuickWin) return false;
        if (ui.filter === 'top3' && !(r.position > 0 && r.position <= 3)) return false;
        if (ui.filter === 'lowctr' && !(r.impressions >= 1000 && r.ctr < 2)) return false;
        if (ui.search && !r.query.toLowerCase().includes(ui.search.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => {
        const dir = ui.sortDir === 'asc' ? 1 : -1;
        if (ui.sortBy === 'query') return a.query.localeCompare(b.query) * dir;
        return ((a[ui.sortBy] || 0) - (b[ui.sortBy] || 0)) * dir;
      });
  }

  const totalClicks = ds?.rows?.reduce((s, r) => s + r.clicks, 0) || 0;
  const totalImp = ds?.rows?.reduce((s, r) => s + r.impressions, 0) || 0;
  const avgCtr = totalImp > 0 ? ((totalClicks / totalImp) * 100).toFixed(2) : '0.00';
  const quickWins = ds?.rows?.filter((r) => r.isQuickWin) || [];
  const totalUpside = quickWins.reduce((s, r) => s + r.upsideClicks, 0);

  root.innerHTML = `
    <div class="card">
      <div class="dropzone" id="gsc-dropzone" role="button" tabindex="0">
        <div style="font-weight:600;font-size:14.5px;margin-bottom:4px;">Drop a Search Console, Ahrefs, or Semrush CSV here</div>
        <div style="font-size:12.5px;color:var(--ink-3);margin-bottom:14px;">Auto-detects Query/Keyword, Clicks/Traffic, Impressions/Volume, CTR, and Position columns. Processed 100% locally in your browser.</div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <label class="btn btn-primary btn-sm" style="cursor:pointer;">
            Choose CSV File
            <input type="file" id="gsc-file-input" accept=".csv,text/csv" hidden />
          </label>
          <button type="button" class="btn btn-sm" id="gsc-load-sample">Load Sample GSC Export</button>
        </div>
      </div>
    </div>

    ${ui.error ? `<div class="notice notice-fail"><div><strong>CSV error:</strong> ${escapeHtml(ui.error)}</div></div>` : ''}

    ${ds ? `
      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Total Clicks</div>
          <div class="stat-value">${totalClicks.toLocaleString()}</div>
          <div class="stat-note">${escapeHtml(ds.sourceName)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Impressions</div>
          <div class="stat-value">${totalImp.toLocaleString()}</div>
          <div class="stat-note">avg CTR ${avgCtr}%</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Quick Wins Found</div>
          <div class="stat-value" style="color:var(--accent-text);">${quickWins.length}</div>
          <div class="stat-note">position 4–20, CTR &lt; 5%</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Est. Click Upside</div>
          <div class="stat-value" style="color:var(--ok);">+${totalUpside.toLocaleString()}</div>
          <div class="stat-note">if quick wins hit 4.5% CTR</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:8px;">
          <div>
            <h2 class="card-title">Opportunity Map (Position vs Impressions)</h2>
            <p class="card-desc">Bubble size = clicks · Hover any point for details · Highlighted zone marks striking-distance queries (Pos 4–20)</p>
          </div>
        </div>
        ${renderOpportunityScatter(ds.rows)}
      </div>

      <div class="card">
        <div class="card-header">
          <div class="chip-row">
            <button type="button" class="chip ${ui.filter === 'all' ? 'active' : ''}" data-gsc-filter="all">All (${ds.rows.length})</button>
            <button type="button" class="chip ${ui.filter === 'quick' ? 'active' : ''}" data-gsc-filter="quick">Quick Wins (${quickWins.length})</button>
            <button type="button" class="chip ${ui.filter === 'lowctr' ? 'active' : ''}" data-gsc-filter="lowctr">Low CTR (&lt;2%)</button>
            <button type="button" class="chip ${ui.filter === 'top3' ? 'active' : ''}" data-gsc-filter="top3">Top 3</button>
          </div>
          <input id="gsc-search" class="input" type="search" placeholder="Filter queries…" value="${escapeHtml(ui.search)}" style="width:180px;padding:6px 10px;font-size:12.5px;" />
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th class="sortable" data-gsort="query">Query</th>
                <th class="num sortable" data-gsort="clicks">Clicks</th>
                <th class="num sortable" data-gsort="impressions">Impressions</th>
                <th class="num sortable" data-gsort="ctr">CTR</th>
                <th class="num sortable" data-gsort="position">Position</th>
                <th class="num sortable" data-gsort="upsideClicks">Est. Upside</th>
                <th class="num">Vault</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map((r) => `
                <tr>
                  <td>
                    <span style="font-weight:500;">${escapeHtml(r.query)}</span>
                    ${r.isQuickWin ? ' <span class="badge badge-accent">Quick Win</span>' : ''}
                  </td>
                  <td class="num mono">${r.clicks.toLocaleString()}</td>
                  <td class="num mono">${r.impressions.toLocaleString()}</td>
                  <td class="num mono">${r.ctr.toFixed(2)}%</td>
                  <td class="num mono">${r.position.toFixed(1)}</td>
                  <td class="num mono" style="color:${r.upsideClicks > 0 ? 'var(--ok)' : 'var(--ink-3)'};">${r.upsideClicks > 0 ? `+${r.upsideClicks.toLocaleString()}` : '—'}</td>
                  <td class="num"><button type="button" class="btn btn-xs" data-gsc-save="${escapeHtml(r.query)}">+ Save</button></td>
                </tr>
              `).join('') : `<tr><td colspan="7" style="text-align:center;color:var(--ink-3);padding:24px;">No rows match this filter.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}
  `;

  const ingestText = (text, name) => {
    try {
      ctx.state.gscData = parseSeoDataset(text, name);
      ui.error = '';
      renderGscView(root, ctx);
      ctx.toast(`Loaded ${ctx.state.gscData.rows.length} rows from ${name}`, 'ok');
    } catch (err) {
      ui.error = err.message;
      renderGscView(root, ctx);
    }
  };

  root.querySelector('#gsc-file-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => ingestText(txt, file.name));
  });

  const dz = root.querySelector('#gsc-dropzone');
  if (dz) {
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) file.text().then((txt) => ingestText(txt, file.name));
    });
  }

  root.querySelector('#gsc-load-sample')?.addEventListener('click', () => {
    ingestText(SAMPLE_GSC_CSV, 'Sample GSC Export');
  });

  root.querySelectorAll('[data-gsc-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.filter = btn.dataset.gscFilter;
      renderGscView(root, ctx);
    });
  });

  const searchInput = root.querySelector('#gsc-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      ui.search = searchInput.value;
      const pos = searchInput.selectionStart;
      renderGscView(root, ctx);
      const next = root.querySelector('#gsc-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });
  }

  root.querySelectorAll('th[data-gsort]').forEach((th) => {
    th.addEventListener('click', () => {
      const col = th.dataset.gsort;
      if (ui.sortBy === col) ui.sortDir = ui.sortDir === 'asc' ? 'desc' : 'asc';
      else { ui.sortBy = col; ui.sortDir = col === 'query' || col === 'position' ? 'asc' : 'desc'; }
      renderGscView(root, ctx);
    });
  });

  root.querySelectorAll('[data-gsc-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.saveKeywords([{
        keyword: btn.dataset.gscSave,
        intent: 'Commercial',
        estDifficulty: 45,
        opportunity: 80,
        cluster: 'GSC Quick Win'
      }]);
    });
  });
}
