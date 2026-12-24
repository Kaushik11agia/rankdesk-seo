import { renderOverviewView } from './views/overview.js';
import { renderKeywordsView } from './views/keywords.js';
import { renderAuditView } from './views/audit.js';
import { renderCompareView } from './views/compare.js';
import { renderLabView } from './views/lab.js';
import { renderGscView, parseCsv } from './views/gsc.js';
import { renderVaultView } from './views/vault.js';
import { SAMPLE_KEYWORDS, SAMPLE_AUDIT, SAMPLE_COMPARE, SAMPLE_GSC_CSV } from './sample-data.js';

const VIEWS = {
  overview: {
    title: 'Overview',
    subtitle: 'SEO command center, quick research launcher & opportunity highlights',
    render: renderOverviewView
  },
  keywords: {
    title: 'Keyword Explorer',
    subtitle: 'Keyword expansion, search intent tagging & automatic topic clusters',
    render: renderKeywordsView
  },
  audit: {
    title: 'On-Page Audit',
    subtitle: 'Deep HTML inspection for meta tags, headings, links, images & schema',
    render: renderAuditView
  },
  compare: {
    title: 'Compare Pages',
    subtitle: 'Side-by-side SEO benchmark & competitor keyword gap analysis',
    render: renderCompareView
  },
  lab: {
    title: 'SERP & Schema Lab',
    subtitle: 'Live snippet pixel-width simulator, Open Graph preview & JSON-LD generator',
    render: renderLabView
  },
  gsc: {
    title: 'CSV Quick Wins',
    subtitle: 'Import Search Console, Ahrefs, or Semrush CSVs to find striking-distance pages',
    render: renderGscView
  },
  vault: {
    title: 'Saved Vault',
    subtitle: 'Your persisted keywords, page audit snapshots & research notes',
    render: renderVaultView
  }
};

const LOCAL_VAULT_KEY = 'rankdesk_vault_v1';
const IS_LOCAL_HOST = ['localhost', '127.0.0.1'].includes(location.hostname);

function buildSampleGsc() {
  const rows = parseCsv(SAMPLE_GSC_CSV).slice(1).map((cols) => {
    const clicks = Number(cols[1]);
    const impressions = Number(cols[2]);
    const ctr = Number(cols[3].replace('%', ''));
    const position = Number(cols[4]);
    const isQuickWin = position >= 4 && position <= 20 && ctr < 5;
    return {
      query: cols[0],
      clicks,
      impressions,
      ctr,
      position,
      isQuickWin,
      upsideClicks: isQuickWin ? Math.max(0, Math.round(impressions * 0.045 - clicks)) : 0
    };
  });
  return { sourceName: 'Sample GSC Export', rows, hasPosition: true, hasCtr: true };
}

const state = {
  activeView: 'overview',
  serverOnline: false,
  keywordResults: SAMPLE_KEYWORDS,
  auditResult: SAMPLE_AUDIT,
  compareResult: SAMPLE_COMPARE,
  gscData: buildSampleGsc(),
  labData: null,
  vault: { keywords: [], audits: [], notes: '', updatedAt: null }
};

function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type === 'ok' ? 'ok' : type === 'err' ? 'err' : ''}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function updateVaultBadge() {
  const count = (state.vault.keywords?.length || 0) + (state.vault.audits?.length || 0);
  const badge = document.getElementById('vault-count-badge');
  if (badge) badge.textContent = String(count);
}

async function loadVault() {
  if (state.serverOnline) {
    try {
      const res = await fetch('/api/vault');
      if (res.ok) {
        state.vault = await res.json();
        updateVaultBadge();
        return;
      }
    } catch { /* fallback below */ }
  }
  try {
    const cached = localStorage.getItem(LOCAL_VAULT_KEY);
    if (cached) {
      state.vault = JSON.parse(cached);
    } else {
      // Seed 3 starter keywords on brand-new visit so the vault feels welcoming
      state.vault = {
        keywords: SAMPLE_KEYWORDS.keywords.slice(0, 4).map((k) => ({
          keyword: k.keyword,
          intent: k.intent,
          cluster: 'Starter Research',
          estDifficulty: k.estDifficulty,
          opportunity: k.opportunity,
          savedAt: new Date().toISOString()
        })),
        audits: [{ ...SAMPLE_AUDIT, savedAt: new Date().toISOString() }],
        notes: '# SEO Research Notes\n\n- Audit hero landing page title pixel width\n- Expand striking-distance queries in Search Console CSV\n- Add FAQPage JSON-LD schema to top guides',
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(LOCAL_VAULT_KEY, JSON.stringify(state.vault));
    }
  } catch { /* ignore */ }
  updateVaultBadge();
}

async function persistVault() {
  state.vault.updatedAt = new Date().toISOString();
  try { localStorage.setItem(LOCAL_VAULT_KEY, JSON.stringify(state.vault)); } catch { /* ignore */ }
  updateVaultBadge();
  if (!state.serverOnline) return;
  try {
    await fetch('/api/vault', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.vault)
    });
  } catch { /* already saved locally */ }
}

function saveKeywords(items) {
  const existing = new Set((state.vault.keywords || []).map((k) => k.keyword.toLowerCase()));
  let added = 0;
  for (const item of items) {
    const key = String(item.keyword || '').trim().toLowerCase();
    if (!key || existing.has(key)) continue;
    existing.add(key);
    state.vault.keywords.unshift({
      keyword: item.keyword.trim(),
      intent: item.intent || 'Informational',
      cluster: item.cluster || 'General',
      estDifficulty: item.estDifficulty ?? null,
      opportunity: item.opportunity ?? null,
      savedAt: new Date().toISOString()
    });
    added++;
  }
  if (added > 0) {
    persistVault();
    toast(`Saved ${added} keyword${added === 1 ? '' : 's'} to Vault`, 'ok');
  } else {
    toast('Already saved in Vault');
  }
}

function saveAudit(audit) {
  state.vault.audits = state.vault.audits || [];
  state.vault.audits.unshift({ ...audit, savedAt: new Date().toISOString() });
  persistVault();
  toast('Saved audit snapshot to Vault', 'ok');
}

function navigate(viewId) {
  if (!VIEWS[viewId]) return;
  state.activeView = viewId;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewId);
  });
  document.getElementById('topbar-title').textContent = VIEWS[viewId].title;
  document.getElementById('topbar-subtitle').textContent = VIEWS[viewId].subtitle;
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-backdrop').classList.remove('open');

  // Re-trigger smooth fade-in transition on the root container
  const root = document.getElementById('view-root');
  root.style.animation = 'none';
  void root.offsetWidth;
  root.style.animation = '';
  render();
  if (location.hash !== `#${viewId}`) {
    history.replaceState(null, '', `#${viewId}`);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function render() {
  const root = document.getElementById('view-root');
  VIEWS[state.activeView].render(root, {
    state,
    toast,
    navigate,
    saveKeywords,
    saveAudit,
    persistVault
  });
}

function initTheme() {
  const stored = localStorage.getItem('rankdesk_theme');
  if (stored === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  document.getElementById('theme-toggle').addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('rankdesk_theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('rankdesk_theme', 'dark');
    }
  });
}

async function checkServerHealth() {
  const pill = document.getElementById('connection-status');
  const label = document.getElementById('connection-label');
  // Avoid noisy 404 console error when deployed to static hosts like GitHub Pages
  if (!IS_LOCAL_HOST) {
    state.serverOnline = false;
    pill.className = 'mode-pill static';
    label.textContent = 'Browser mode (hosted)';
    return;
  }
  try {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error();
    state.serverOnline = true;
    pill.className = 'mode-pill online';
    label.textContent = 'Local server live';
  } catch {
    state.serverOnline = false;
    pill.className = 'mode-pill static';
    label.textContent = 'Browser mode';
  }
}

function loadSampleForCurrentView() {
  if (state.activeView === 'keywords') {
    state.keywordResults = SAMPLE_KEYWORDS;
    render();
    toast('Reloaded sample keyword dataset');
  } else if (state.activeView === 'audit') {
    state.auditResult = SAMPLE_AUDIT;
    render();
    toast('Reloaded sample page audit');
  } else if (state.activeView === 'compare') {
    state.compareResult = SAMPLE_COMPARE;
    render();
    toast('Reloaded sample comparison');
  } else if (state.activeView === 'gsc') {
    state.gscData = buildSampleGsc();
    render();
    toast('Reloaded sample Search Console export');
  } else {
    state.keywordResults = SAMPLE_KEYWORDS;
    state.auditResult = SAMPLE_AUDIT;
    state.compareResult = SAMPLE_COMPARE;
    state.gscData = buildSampleGsc();
    render();
    toast('Sample workspace refreshed', 'ok');
  }
}

async function boot() {
  initTheme();
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.view));
  });

  const menuBtn = document.getElementById('mobile-menu-btn');
  const backdrop = document.getElementById('sidebar-backdrop');
  menuBtn.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
    backdrop.classList.toggle('open');
  });
  backdrop.addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
    backdrop.classList.remove('open');
  });

  document.getElementById('load-demo-btn').addEventListener('click', loadSampleForCurrentView);

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      const input = document.querySelector('#view-root input[type="text"], #view-root input[type="search"]');
      input?.focus();
    }
  });

  await checkServerHealth();
  await loadVault();
  const initialHash = location.hash.replace('#', '');
  navigate(VIEWS[initialHash] ? initialHash : 'overview');
}

boot();
