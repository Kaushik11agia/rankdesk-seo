// Lightweight inline SVG chart helpers (zero dependencies)

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function scoreColor(score) {
  if (score >= 80) return 'var(--ok)';
  if (score >= 55) return 'var(--warn)';
  return 'var(--fail)';
}

export function renderScoreRing(score, size = 128, label = 'SEO Score') {
  const stroke = 11;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const offset = circ - (clamped / 100) * circ;
  const color = scoreColor(clamped);

  return `
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${escapeHtml(label)} ${clamped} out of 100">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-hover)" stroke-width="${stroke}" />
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
          stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}"
          transform="rotate(-90 ${size / 2} ${size / 2})" />
        <text x="50%" y="48%" dominant-baseline="central" text-anchor="middle"
          fill="var(--ink)" font-size="${Math.round(size * 0.25)}" font-weight="700" font-family="var(--font-sans)">${clamped}</text>
        <text x="50%" y="67%" dominant-baseline="central" text-anchor="middle"
          fill="var(--ink-3)" font-size="${Math.round(size * 0.095)}" font-weight="500">${escapeHtml(label)}</text>
      </svg>
    </div>
  `;
}

export function renderStackedBar(segments = []) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const bars = segments
    .filter((x) => x.value > 0)
    .map((x) => {
      const pct = (x.value / total) * 100;
      return `<div style="width:${pct}%;background:${x.color};height:100%;" title="${escapeHtml(x.label)}: ${x.value} (${Math.round(pct)}%)"></div>`;
    })
    .join('');

  const legend = segments
    .map((x) => {
      const pct = Math.round((x.value / total) * 100);
      return `
        <span style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--ink-2);">
          <span style="width:9px;height:9px;border-radius:2px;background:${x.color};display:inline-block;"></span>
          <span>${escapeHtml(x.label)}</span>
          <strong class="tabular" style="color:var(--ink);">${x.value}</strong>
          <span style="color:var(--ink-3);">(${pct}%)</span>
        </span>
      `;
    })
    .join('');

  return `
    <div style="display:flex;flex-direction:column;gap:10px;">
      <div style="display:flex;height:12px;border-radius:999px;overflow:hidden;background:var(--surface-hover);gap:1px;">
        ${bars}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px 16px;">
        ${legend}
      </div>
    </div>
  `;
}

export function renderHeadingBars(counts = {}) {
  const tags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
  const maxVal = Math.max(1, ...tags.map((t) => counts[t] || 0));
  return `
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${tags.map((t) => {
        const val = counts[t] || 0;
        const pct = Math.round((val / maxVal) * 100);
        const barColor = t === 'h1' ? (val === 1 ? 'var(--ok)' : 'var(--warn)') : t === 'h2' ? 'var(--info)' : 'var(--accent-bright)';
        return `
          <div style="display:grid;grid-template-columns:36px 1fr 28px;align-items:center;gap:8px;font-size:12px;">
            <span class="mono" style="font-weight:600;color:var(--ink-2);text-transform:uppercase;">${t}</span>
            <div class="meter-track" style="height:9px;">
              <div class="meter-fill" style="width:${pct}%;background:${barColor};"></div>
            </div>
            <span class="mono" style="text-align:right;color:var(--ink-2);">${val}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// Opportunity scatter plot for Search Console CSV (Position vs Impressions, bubble = Clicks)
export function renderOpportunityScatter(rows = []) {
  if (!rows.length) {
    return `<div style="padding:30px;text-align:center;color:var(--ink-3);">No numeric rows available for scatter plot.</div>`;
  }
  const w = 680;
  const h = 290;
  const pad = { top: 20, right: 24, bottom: 38, left: 56 };
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;

  const sample = rows.slice(0, 120);
  const maxImp = Math.max(10, ...sample.map((r) => r.impressions || 0));
  const maxPos = Math.max(20, Math.min(60, Math.ceil(Math.max(...sample.map((r) => r.position || 1)) / 5) * 5));
  const maxClicks = Math.max(1, ...sample.map((r) => r.clicks || 0));

  const xScale = (pos) => pad.left + (Math.min(maxPos, Math.max(1, pos)) - 1) / Math.max(1, maxPos - 1) * innerW;
  const yScale = (imp) => pad.top + innerH - (imp / maxImp) * innerH;

  // Striking distance zone (pos 4 - 20)
  const zoneX1 = xScale(4);
  const zoneX2 = xScale(Math.min(20, maxPos));

  const xTicks = [1, 5, 10, 15, 20, 30, 40, 50, 60].filter((t) => t <= maxPos);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxImp * f));

  const dots = sample
    .map((r) => {
      const cx = xScale(r.position || 1).toFixed(1);
      const cy = yScale(r.impressions || 0).toFixed(1);
      const rad = (4.5 + Math.sqrt((r.clicks || 0) / maxClicks) * 11).toFixed(1);
      const isWin = r.position >= 4 && r.position <= 20 && r.impressions >= maxImp * 0.12;
      const color = isWin ? 'var(--accent-bright)' : r.position <= 3 ? 'var(--ok)' : 'var(--info)';
      const tip = `${r.query} — Pos ${Number(r.position).toFixed(1)}, ${r.impressions.toLocaleString()} impr, ${r.clicks.toLocaleString()} clicks`;
      return `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${color}" fill-opacity="0.65" stroke="${color}" stroke-width="1.2">
        <title>${escapeHtml(tip)}</title>
      </circle>`;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" role="img" aria-label="Search Console Opportunity Scatter Plot">
      <!-- Striking distance zone -->
      <rect x="${zoneX1}" y="${pad.top}" width="${Math.max(0, zoneX2 - zoneX1)}" height="${innerH}"
        fill="var(--accent-soft)" opacity="0.7" />
      <text x="${(zoneX1 + zoneX2) / 2}" y="${pad.top + 13}" text-anchor="middle"
        fill="var(--accent-text)" font-size="10.5" font-weight="600">Striking Distance (Pos 4–20)</text>

      <!-- Gridlines Y -->
      ${yTicks.map((t) => {
        const y = yScale(t).toFixed(1);
        return `
          <line x1="${pad.left}" x2="${w - pad.right}" y1="${y}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 3" />
          <text x="${pad.left - 8}" y="${Number(y) + 3.5}" text-anchor="end" fill="var(--ink-3)" font-size="10.5" font-family="var(--font-mono)">${t >= 1000 ? `${(t / 1000).toFixed(t % 1000 === 0 ? 0 : 1)}k` : t}</text>
        `;
      }).join('')}

      <!-- X axis ticks -->
      ${xTicks.map((t) => {
        const x = xScale(t).toFixed(1);
        return `
          <line x1="${x}" x2="${x}" y1="${pad.top + innerH}" y2="${pad.top + innerH + 4}" stroke="var(--border-strong)" />
          <text x="${x}" y="${pad.top + innerH + 17}" text-anchor="middle" fill="var(--ink-3)" font-size="10.5" font-family="var(--font-mono)">#${t}</text>
        `;
      }).join('')}

      <!-- Axis labels -->
      <text x="${pad.left + innerW / 2}" y="${h - 4}" text-anchor="middle" fill="var(--ink-2)" font-size="11" font-weight="500">Average Position (lower is better)</text>
      <text x="14" y="${pad.top + innerH / 2}" text-anchor="middle" fill="var(--ink-2)" font-size="11" font-weight="500" transform="rotate(-90 14 ${pad.top + innerH / 2})">Impressions</text>

      <!-- Points -->
      ${dots}
    </svg>
  `;
}

export function renderCompareBar(labelA, labelB, valA, valB, format = (v) => String(v)) {
  const maxVal = Math.max(1, valA, valB);
  const pA = Math.round((valA / maxVal) * 100);
  const pB = Math.round((valB / maxVal) * 100);
  return `
    <div style="display:flex;flex-direction:column;gap:5px;">
      <div style="display:grid;grid-template-columns:1fr auto;gap:8px;font-size:12px;">
        <span style="color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(labelA)}</span>
        <strong class="mono">${escapeHtml(format(valA))}</strong>
      </div>
      <div class="meter-track"><div class="meter-fill" style="width:${pA}%;background:var(--accent-bright);"></div></div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:8px;font-size:12px;margin-top:2px;">
        <span style="color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(labelB)}</span>
        <strong class="mono">${escapeHtml(format(valB))}</strong>
      </div>
      <div class="meter-track"><div class="meter-fill" style="width:${pB}%;background:var(--info);"></div></div>
    </div>
  `;
}
