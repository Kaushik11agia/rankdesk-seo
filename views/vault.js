import { escapeHtml, scoreColor } from '../charts.js';

function exportVaultJson(vault) {
  const blob = new Blob([JSON.stringify(vault, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `seo-vault-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function renderVaultView(root, ctx) {
  const vault = ctx.state.vault;
  const ui = ctx.state.vaultUi || { tab: 'keywords', filter: '' };
  ctx.state.vaultUi = ui;

  const keywords = (vault.keywords || []).filter((k) =>
    !ui.filter || k.keyword.toLowerCase().includes(ui.filter.toLowerCase()) || (k.cluster || '').toLowerCase().includes(ui.filter.toLowerCase())
  );
  const audits = vault.audits || [];

  root.innerHTML = `
    <div class="grid-3">
      <div class="stat-card">
        <div class="stat-label">Saved Keywords</div>
        <div class="stat-value">${(vault.keywords || []).length}</div>
        <div class="stat-note">persisted locally</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Saved Page Audits</div>
        <div class="stat-value">${audits.length}</div>
        <div class="stat-note">snapshot history</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Last Saved</div>
        <div class="stat-value" style="font-size:18px;">${vault.updatedAt ? new Date(vault.updatedAt).toLocaleDateString() : 'Never'}</div>
        <div class="stat-note">${vault.updatedAt ? new Date(vault.updatedAt).toLocaleTimeString() : 'Save items to sync to disk'}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="tabs" style="border-bottom:0;">
          <button type="button" class="tab ${ui.tab === 'keywords' ? 'active' : ''}" data-vtab="keywords">Keywords (${(vault.keywords || []).length})</button>
          <button type="button" class="tab ${ui.tab === 'audits' ? 'active' : ''}" data-vtab="audits">Audits (${audits.length})</button>
          <button type="button" class="tab ${ui.tab === 'notes' ? 'active' : ''}" data-vtab="notes">Research Notes</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="vault-export-json">Export JSON</button>
          <button type="button" class="btn btn-sm btn-danger" id="vault-clear-all">Clear Vault</button>
        </div>
      </div>

      ${ui.tab === 'keywords' ? `
        <div style="margin-bottom:12px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <input id="vault-filter" class="input" type="search" placeholder="Filter saved keywords or clusters…" value="${escapeHtml(ui.filter)}" style="max-width:280px;" />
          <form id="vault-add-form" style="display:flex;gap:8px;">
            <input id="vault-add-input" class="input" type="text" placeholder="Quick-add keyword…" style="width:220px;" />
            <button type="submit" class="btn btn-primary btn-sm">Add</button>
          </form>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Keyword</th>
                <th>Intent</th>
                <th>Cluster / Tag</th>
                <th class="num">Est. KD</th>
                <th class="num">Opp</th>
                <th class="num">Remove</th>
              </tr>
            </thead>
            <tbody>
              ${keywords.length ? keywords.map((k) => `
                <tr>
                  <td style="font-weight:500;">${escapeHtml(k.keyword)}</td>
                  <td><span class="badge badge-neutral">${escapeHtml(k.intent || '—')}</span></td>
                  <td><span style="font-size:12px;color:var(--ink-2);">${escapeHtml(k.cluster || 'General')}</span></td>
                  <td class="num mono">${k.estDifficulty ?? '—'}</td>
                  <td class="num mono">${k.opportunity ?? '—'}</td>
                  <td class="num"><button type="button" class="btn btn-ghost btn-xs" data-del-kw="${escapeHtml(k.keyword)}">Remove</button></td>
                </tr>
              `).join('') : `<tr><td colspan="6" style="text-align:center;color:var(--ink-3);padding:28px;">No saved keywords yet. Save ideas from Keyword Explorer or CSV Quick Wins.</td></tr>`}
            </tbody>
          </table>
        </div>
      ` : ''}

      ${ui.tab === 'audits' ? `
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${audits.length ? audits.map((a, idx) => `
            <div class="check-item" style="align-items:center;">
              <strong class="mono" style="font-size:18px;color:${scoreColor(a.score)};width:46px;text-align:center;">${a.score}</strong>
              <div class="check-body">
                <div class="check-title">${escapeHtml(a.meta?.title || a.host || a.url)}</div>
                <div class="mono" style="font-size:11.5px;color:var(--ink-3);word-break:break-all;">${escapeHtml(a.finalUrl || a.url)}</div>
                <div style="font-size:12px;color:var(--ink-3);margin-top:3px;">
                  ${a.content?.wordCount?.toLocaleString() || 0} words · ${a.summary?.critical || 0} critical · ${a.summary?.warnings || 0} warnings · saved ${a.savedAt ? new Date(a.savedAt).toLocaleString() : ''}
                </div>
              </div>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-sm" data-open-audit="${idx}">Open</button>
                <button type="button" class="btn btn-ghost btn-sm" data-del-audit="${idx}">Delete</button>
              </div>
            </div>
          `).join('') : `<div style="text-align:center;color:var(--ink-3);padding:28px;">No saved audits yet. Click "Save to Vault" after auditing any page.</div>`}
        </div>
      ` : ''}

      ${ui.tab === 'notes' ? `
        <div style="display:flex;flex-direction:column;gap:10px;">
          <p class="card-desc">Scratchpad for content briefs, target URLs, outreach ideas, or technical fixes — saved directly to ${ctx.state.serverOnline ? 'your local <code>data/vault.json</code>' : 'your browser (persisted locally)'}.</p>
          <textarea id="vault-notes" class="textarea" rows="12" style="font-family:var(--font-sans);font-size:13.5px;" placeholder="- Content gap ideas\n- Pages needing title rewrites\n- Internal link opportunities">${escapeHtml(vault.notes || '')}</textarea>
          <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="btn btn-primary btn-sm" id="vault-save-notes">Save Notes</button>
          </div>
        </div>
      ` : ''}
    </div>
  `;

  root.querySelectorAll('[data-vtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.tab = btn.dataset.vtab;
      renderVaultView(root, ctx);
    });
  });

  const filterInput = root.querySelector('#vault-filter');
  if (filterInput) {
    filterInput.addEventListener('input', () => {
      ui.filter = filterInput.value;
      const pos = filterInput.selectionStart;
      renderVaultView(root, ctx);
      const next = root.querySelector('#vault-filter');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });
  }

  root.querySelector('#vault-add-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = root.querySelector('#vault-add-input').value.trim();
    if (!val) return;
    ctx.saveKeywords([{ keyword: val, intent: 'Informational', estDifficulty: 40, opportunity: 70, cluster: 'Manual' }]);
    renderVaultView(root, ctx);
  });

  root.querySelectorAll('[data-del-kw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.delKw.toLowerCase();
      ctx.state.vault.keywords = (ctx.state.vault.keywords || []).filter((k) => k.keyword.toLowerCase() !== target);
      ctx.persistVault();
      renderVaultView(root, ctx);
    });
  });

  root.querySelectorAll('[data-open-audit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = audits[Number(btn.dataset.openAudit)];
      if (item) {
        ctx.state.auditResult = item;
        ctx.navigate('audit');
      }
    });
  });

  root.querySelectorAll('[data-del-audit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.delAudit);
      ctx.state.vault.audits.splice(idx, 1);
      ctx.persistVault();
      renderVaultView(root, ctx);
    });
  });

  root.querySelector('#vault-save-notes')?.addEventListener('click', () => {
    ctx.state.vault.notes = root.querySelector('#vault-notes').value;
    ctx.persistVault();
    ctx.toast('Notes saved locally', 'ok');
  });

  root.querySelector('#vault-export-json')?.addEventListener('click', () => {
    exportVaultJson(ctx.state.vault);
    ctx.toast('Exported vault JSON', 'ok');
  });

  root.querySelector('#vault-clear-all')?.addEventListener('click', () => {
    if (!confirm('Clear all saved keywords, audits, and notes from your Vault?')) return;
    ctx.state.vault = { keywords: [], audits: [], notes: '', updatedAt: new Date().toISOString() };
    ctx.persistVault();
    renderVaultView(root, ctx);
    ctx.toast('Vault cleared');
  });
}
