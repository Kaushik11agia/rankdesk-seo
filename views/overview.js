import { escapeHtml, renderScoreRing, renderStackedBar, renderOpportunityScatter, scoreColor } from '../charts.js';

function scoreGrade(score) {
  if (score >= 90) return { label: 'Grade A · Excellent', cls: 'badge-ok' };
  if (score >= 78) return { label: 'Grade B · Strong', cls: 'badge-accent' };
  if (score >= 60) return { label: 'Grade C · Needs Polish', cls: 'badge-warn' };
  return { label: 'Grade D · Critical Fixes', cls: 'badge-fail' };
}

export function renderOverviewView(root, ctx) {
  const kwData = ctx.state.keywordResults;
  const audit = ctx.state.auditResult;
  const gsc = ctx.state.gscData;
  const vault = ctx.state.vault;

  const kwCount = kwData?.total || 0;
  const quickWins = gsc?.rows?.filter((r) => r.isQuickWin) || [];
  const totalUpside = quickWins.reduce((s, r) => s + r.upsideClicks, 0);
  const savedTotal = (vault.keywords?.length || 0) + (vault.audits?.length || 0);
  const auditScore = audit?.score ?? 0;
  const grade = scoreGrade(auditScore);
  const intent = kwData?.intentBreakdown || {};
  const topOpportunities = (kwData?.keywords || []).slice(0, 5);
  const topWins = [...quickWins].sort((a, b) => b.upsideClicks - a.upsideClicks).slice(0, 4);

  root.innerHTML = `
    <!-- Hero Command Banner -->
    <section class="hero-banner">
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="hero-content">
        <div class="hero-eyebrow">
          <span class="pulse-dot"></span>
          <span>${ctx.state.serverOnline ? 'Connected to Local Live Engine' : 'Instant Browser Mode · Zero Setup'}</span>
        </div>
        <h2 class="hero-title">Research sharper keywords, audit every tag, and uncover fast ranking wins.</h2>
        <p class="hero-sub">Drop in a topic to cluster intent, paste a URL or HTML snapshot to score on-page health, or upload Search Console CSVs to spot striking-distance upside.</p>
        <form id="hero-command-form" class="hero-search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:rgba(255,255,255,0.7);flex-shrink:0;"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input id="hero-input" type="text" placeholder="Type a seed keyword (e.g. technical seo) or paste a URL (https://…)" autocomplete="off" />
          <button type="submit" class="btn hero-btn">Run Research →</button>
        </form>
        <div class="hero-pills">
          <span style="opacity:0.75;font-size:12px;">Quick try:</span>
          <button type="button" class="hero-chip" data-hero-seed="content marketing strategy">content marketing strategy</button>
          <button type="button" class="hero-chip" data-hero-seed="saas seo checklist">saas seo checklist</button>
          <button type="button" class="hero-chip" data-hero-nav="gsc">CSV Quick Wins</button>
          <button type="button" class="hero-chip" data-hero-nav="lab">SERP Simulator</button>
        </div>
      </div>
      <div class="hero-score-card">
        ${renderScoreRing(auditScore, 118, 'Audit Score')}
        <span class="badge ${grade.cls}" style="margin-top:4px;">${grade.label}</span>
        <div style="font-size:11.5px;color:var(--ink-3);margin-top:6px;text-align:center;">
          ${audit ? escapeHtml(audit.host || 'sample page') : 'No audit loaded'}
        </div>
        <button type="button" class="btn btn-sm" style="margin-top:10px;width:100%;" data-hero-nav="audit">Open Audit Report</button>
      </div>
    </section>

    <!-- KPI Row -->
    <section class="grid-4">
      <button type="button" class="stat-card stat-card-interactive" data-hero-nav="keywords">
        <div class="stat-label">
          <span>Keyword Ideas</span>
          <span class="badge ${kwData?.isLive ? 'badge-ok' : 'badge-neutral'}">${kwData?.isLive ? 'Live' : 'Active'}</span>
        </div>
        <div class="stat-value">${kwCount}</div>
        <div class="stat-note">${kwData?.clusters?.length || 0} topic clusters · "${escapeHtml(kwData?.seed || '—')}"</div>
      </button>

      <button type="button" class="stat-card stat-card-interactive" data-hero-nav="gsc">
        <div class="stat-label">
          <span>Striking-Distance Wins</span>
          <span class="badge badge-accent">Pos 4–20</span>
        </div>
        <div class="stat-value" style="color:var(--accent-text);">${quickWins.length}</div>
        <div class="stat-note">low-CTR pages ready to lift</div>
      </button>

      <button type="button" class="stat-card stat-card-interactive" data-hero-nav="gsc">
        <div class="stat-label">
          <span>Est. Click Upside</span>
          <span class="badge badge-ok">Opportunity</span>
        </div>
        <div class="stat-value" style="color:var(--ok);">+${totalUpside.toLocaleString()}</div>
        <div class="stat-note">monthly clicks at 4.5% CTR</div>
      </button>

      <button type="button" class="stat-card stat-card-interactive" data-hero-nav="vault">
        <div class="stat-label">
          <span>Saved Vault Items</span>
          <span class="badge badge-info">Persisted</span>
        </div>
        <div class="stat-value">${savedTotal}</div>
        <div class="stat-note">${vault.keywords?.length || 0} keywords · ${vault.audits?.length || 0} audits</div>
      </button>
    </section>

    <!-- Visual Insights Grid -->
    <section class="grid-main-side">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Search Console Opportunity Map</h3>
            <p class="card-desc">${escapeHtml(gsc?.sourceName || 'Sample export')} · Hover any bubble for query metrics</p>
          </div>
          <button type="button" class="btn btn-sm" data-hero-nav="gsc">Analyze CSV →</button>
        </div>
        ${renderOpportunityScatter(gsc?.rows || [])}
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:14px;">
        <div class="card-header" style="margin-bottom:0;">
          <div>
            <h3 class="card-title">Top Quick-Win Queries</h3>
            <p class="card-desc">Biggest click upside right now</p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:9px;flex:1;">
          ${topWins.length ? topWins.map((w) => `
            <div class="mini-win-row">
              <div style="min-width:0;">
                <div style="font-weight:600;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(w.query)}</div>
                <div style="font-size:11.5px;color:var(--ink-3);" class="mono">Pos ${w.position.toFixed(1)} · ${w.impressions.toLocaleString()} impr · ${w.ctr.toFixed(2)}% CTR</div>
              </div>
              <span class="badge badge-ok">+${w.upsideClicks.toLocaleString()}</span>
            </div>
          `).join('') : `<div style="color:var(--ink-3);font-size:13px;padding:16px 0;">Import a Search Console CSV to highlight your fastest wins.</div>`}
        </div>
        <button type="button" class="btn btn-ghost btn-sm" style="justify-content:flex-start;padding-left:0;" data-hero-nav="gsc">View all ${quickWins.length} striking-distance queries →</button>
      </div>
    </section>

    <!-- Bottom Grid: Intent Mix + Top Keyword Opportunities -->
    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Top Keyword Opportunities</h3>
            <p class="card-desc">Ranked by ease vs. commercial value</p>
          </div>
          <button type="button" class="btn btn-sm" data-hero-nav="keywords">Explore All →</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Keyword</th><th>Intent</th><th class="num">Est. KD</th><th class="num">Opp</th></tr>
            </thead>
            <tbody>
              ${topOpportunities.map((k) => `
                <tr>
                  <td style="font-weight:500;">${escapeHtml(k.keyword)}</td>
                  <td><span class="badge badge-neutral">${escapeHtml(k.intent)}</span></td>
                  <td class="num mono">${k.estDifficulty}</td>
                  <td class="num"><strong class="mono" style="color:var(--accent-text);">${k.opportunity}</strong></td>
                </tr>
              `).join('') || '<tr><td colspan="4" style="color:var(--ink-3);text-align:center;">No keywords loaded yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:14px;">
        <div class="card-header" style="margin-bottom:0;">
          <div>
            <h3 class="card-title">Intent Mix & Workspace Tools</h3>
            <p class="card-desc">Jump straight into any research workflow</p>
          </div>
        </div>
        ${renderStackedBar([
          { label: 'Informational', value: intent.Informational || 0, color: 'var(--info)' },
          { label: 'Commercial', value: intent.Commercial || 0, color: 'var(--warn)' },
          { label: 'Transactional', value: intent.Transactional || 0, color: 'var(--ok)' },
          { label: 'Navigational', value: intent.Navigational || 0, color: 'var(--nav)' }
        ])}
        <div class="toolkit-grid">
          <button type="button" class="toolkit-tile" data-hero-nav="audit">
            <span class="tile-dot" style="background:var(--ok);"></span>
            <div><strong>On-Page Audit</strong><span>Score meta, H1s & schema</span></div>
          </button>
          <button type="button" class="toolkit-tile" data-hero-nav="compare">
            <span class="tile-dot" style="background:var(--info);"></span>
            <div><strong>Compare Pages</strong><span>Find competitor term gaps</span></div>
          </button>
          <button type="button" class="toolkit-tile" data-hero-nav="lab">
            <span class="tile-dot" style="background:var(--warn);"></span>
            <div><strong>SERP & Schema Lab</strong><span>Pixel meter & JSON-LD</span></div>
          </button>
          <button type="button" class="toolkit-tile" data-hero-nav="vault">
            <span class="tile-dot" style="background:var(--accent-bright);"></span>
            <div><strong>Saved Vault</strong><span>Keywords, audits & notes</span></div>
          </button>
        </div>
      </div>
    </section>

    <div class="notice" style="justify-content:space-between;align-items:center;flex-wrap:wrap;">
      <span>
        <strong>Status:</strong> Pre-loaded with realistic <strong>sample research data</strong> so every chart is ready to explore.
        ${ctx.state.serverOnline ? 'Live URL fetching and Google/DDG autocomplete are active.' : 'Running in free static browser mode — paste HTML, expand any keyword, import CSVs, and persist locally in your browser.'}
      </span>
      <span class="badge ${audit ? (audit.source === 'sample-data' ? 'badge-warn' : 'badge-ok') : 'badge-neutral'}">
        Score ${auditScore}/100 · <span style="color:${scoreColor(auditScore)};margin-left:2px;">●</span>
      </span>
    </div>
  `;

  // Wire events
  root.querySelector('#hero-command-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = root.querySelector('#hero-input').value.trim();
    if (!raw) return;
    if (/^https?:\/\//i.test(raw) || /^[a-z0-9-]+\.[a-z]{2,}(\/|$)/i.test(raw)) {
      ctx.state.auditUi = { ...(ctx.state.auditUi || {}), url: raw, inputMode: 'url' };
      ctx.navigate('audit');
      setTimeout(() => document.querySelector('#audit-form')?.requestSubmit(), 30);
    } else {
      ctx.state.kwUi = { ...(ctx.state.kwUi || {}), seed: raw };
      ctx.navigate('keywords');
      setTimeout(() => document.querySelector('#kw-form')?.requestSubmit(), 30);
    }
  });

  root.querySelectorAll('[data-hero-seed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const seed = btn.dataset.heroSeed;
      ctx.state.kwUi = { ...(ctx.state.kwUi || {}), seed };
      ctx.navigate('keywords');
      setTimeout(() => document.querySelector('#kw-form')?.requestSubmit(), 30);
    });
  });

  root.querySelectorAll('[data-hero-nav]').forEach((btn) => {
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.heroNav));
  });
}
