/**
 * FinSage – Intelligent Investment Advisory Expert System
 * Frontend Script: API calls, Chart.js rendering, UI logic
 */

'use strict';

// ── Config ─────────────────────────────────────────────────────────────────
const API_BASE = 'http://localhost:5000';

// ── State ──────────────────────────────────────────────────────────────────
let portfolioChart = null;
let riskMeterChart = null;
let lastResult     = null;

// ── Asset colours ─────────────────────────────────────────────────────────
const ASSET_COLORS = {
  'Stocks':       { fill: '#6366f1', text: '#a5b4fc' },
  'ETFs':         { fill: '#8b5cf6', text: '#c4b5fd' },
  'Mutual Funds': { fill: '#06b6d4', text: '#67e8f9' },
  'Bonds':        { fill: '#10b981', text: '#6ee7b7' },
  'Gold':         { fill: '#f59e0b', text: '#fcd34d' },
  'Cash':         { fill: '#64748b', text: '#94a3b8' },
};

// ── Loading Screen ─────────────────────────────────────────────────────────
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loading-screen').classList.add('hidden');
  }, 1800);
  initTicker();
  checkServerHealth();
});

// ── Market Ticker ──────────────────────────────────────────────────────────
const TICKERS = [
  { sym: 'NIFTY 50',   base: 22450 },
  { sym: 'SENSEX',     base: 73800 },
  { sym: 'RELIANCE',   base: 2940  },
  { sym: 'TCS',        base: 3870  },
  { sym: 'HDFC BANK',  base: 1640  },
  { sym: 'INFY',       base: 1455  },
  { sym: 'WIPRO',      base: 487   },
  { sym: 'ADANI ENT',  base: 2350  },
  { sym: 'GOLD',       base: 72300 },
  { sym: 'SILVER',     base: 88500 },
  { sym: 'USD/INR',    base: 83.42 },
  { sym: 'NIFTY BANK', base: 48300 },
];

function initTicker() {
  const track = document.getElementById('ticker-track');
  // Render twice for seamless loop
  for (let pass = 0; pass < 2; pass++) {
    TICKERS.forEach(t => {
      const change = (Math.random() * 3 - 1.5).toFixed(2);
      const price  = (t.base + t.base * change / 100).toFixed(2);
      const cls    = change >= 0 ? 'up' : 'down';
      const arrow  = change >= 0 ? '▲' : '▼';
      const item   = document.createElement('span');
      item.className = 'ticker-item';
      item.innerHTML = `<span class="symbol">${t.sym}</span> <span>${price}</span> <span class="${cls}">${arrow} ${Math.abs(change)}%</span>`;
      track.appendChild(item);
    });
  }
  // Refresh prices every 4 seconds
  setInterval(refreshTicker, 4000);
}

function refreshTicker() {
  document.querySelectorAll('.ticker-item').forEach((el, i) => {
    const t = TICKERS[i % TICKERS.length];
    const change = (Math.random() * 3 - 1.5).toFixed(2);
    const price  = (t.base + t.base * change / 100).toFixed(2);
    const cls    = change >= 0 ? 'up' : 'down';
    const arrow  = change >= 0 ? '▲' : '▼';
    el.innerHTML = `<span class="symbol">${t.sym}</span> <span>${price}</span> <span class="${cls}">${arrow} ${Math.abs(change)}%</span>`;
  });
}

// ── Server Health Check ────────────────────────────────────────────────────
async function checkServerHealth() {
  const el = document.getElementById('prolog-status');
  try {
    const res  = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(4000) });
    const data = await res.json();
    if (data.prolog_available) {
      el.textContent = 'SWI-Prolog Active';
      el.classList.add('text-green-400');
    } else {
      el.textContent = 'JS Fallback Mode';
      el.classList.add('text-yellow-400');
    }
  } catch {
    el.textContent = 'Server Offline';
    el.classList.add('text-red-400');
  }
}

// ── Scroll helpers ─────────────────────────────────────────────────────────
function scrollToForm() {
  document.getElementById('assessment-form').scrollIntoView({ behavior: 'smooth' });
}

// ── Form Data Collection ──────────────────────────────────────────────────
function collectFormData() {
  const form = document.getElementById('invest-form');

  const getRadio = name => {
    const checked = form.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : null;
  };
  const getSelect = id => document.getElementById(id).value;

  return {
    risk_appetite:        getRadio('risk_appetite'),
    investment_horizon:   getRadio('investment_horizon'),
    monthly_income:       getSelect('monthly-income'),
    investment_goal:      getSelect('investment-goal'),
    sector_interest:      getSelect('sector-interest'),
    volatility_tolerance: getRadio('volatility_tolerance'),
    experience_level:     getRadio('experience_level'),
    preferred_type:       getRadio('preferred_type'),
  };
}

// ── Main Analyze Function ──────────────────────────────────────────────────
async function analyzePortfolio() {
  const btn  = document.getElementById('analyze-btn');
  const data = collectFormData();

  // Validate
  const missing = Object.entries(data).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) {
    showToast(`Please fill in: ${missing.map(k => k.replace(/_/g, ' ')).join(', ')}`, 'error');
    return;
  }

  // Show loading state
  btn.disabled = true;
  btn.innerHTML = '<span class="btn-spinner"></span> Consulting Prolog…';

  try {
    const res = await fetch(`${API_BASE}/analyze`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(data),
      signal:  AbortSignal.timeout(20000),
    });

    if (!res.ok) throw new Error(`Server error: ${res.status}`);
    const json = await res.json();

    if (!json.success) throw new Error(json.error || 'Analysis failed');

    lastResult = json.data;
    renderResults(json.data, json.prolog_used);

    document.getElementById('results-section').classList.remove('hidden');
    setTimeout(() => {
      document.getElementById('results-section').scrollIntoView({ behavior: 'smooth' });
    }, 100);

    showToast('Analysis complete!', 'success');
  } catch (err) {
    showToast(`Error: ${err.message}`, 'error');
    console.error(err);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '🧠 Analyze with Prolog Expert System';
  }
}

// ── Render Results ─────────────────────────────────────────────────────────
function renderResults(data, prologUsed) {
  renderRiskPanel(data, prologUsed);
  renderAllocation(data.allocation);
  renderSectors(data.sectors);
  renderWarnings(data.warnings);
  renderExplanations(data.explanations);
}

// ── Risk Panel ─────────────────────────────────────────────────────────────
function renderRiskPanel(data, prologUsed) {
  const score = data.score;
  const type  = (data.investor_type || 'Balanced').toLowerCase();

  // Score badge
  const badge = document.getElementById('score-badge');
  const scoreColor = score <= 30 ? '#10b981' : score <= 52 ? '#06b6d4' : score <= 72 ? '#f59e0b' : '#ef4444';
  badge.textContent = score;
  badge.style.cssText = `background: ${scoreColor}22; color: ${scoreColor}; border: 2px solid ${scoreColor}44;`;

  // Risk meter (gauge chart)
  if (riskMeterChart) riskMeterChart.destroy();
  const ctx = document.getElementById('riskMeterChart').getContext('2d');
  riskMeterChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [score, 100 - score],
        backgroundColor: [scoreColor, '#1a1d27'],
        borderWidth: 0,
        circumference: 180,
        rotation: -90,
      }]
    },
    options: {
      responsive: false,
      cutout: '75%',
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
    }
  });

  // Type badge and emoji
  const typeEmojis = { conservative: '🛡️', balanced: '⚖️', growth: '📈', aggressive: '🔥' };
  const typeDescs  = {
    conservative: 'Capital preservation with steady, low-risk returns',
    balanced:     'Balanced mix of safety and growth instruments',
    growth:       'Growth-focused with equity and ETF exposure',
    aggressive:   'Maximum growth, high volatility, long horizon needed',
  };
  document.getElementById('type-emoji').textContent = typeEmojis[type] || '⚖️';
  const typeBadge = document.getElementById('type-badge');
  typeBadge.textContent = data.investor_type;
  typeBadge.className = `type-badge type-${type}`;
  document.getElementById('type-desc').textContent = typeDescs[type] || '';

  // Diversification score
  const numAssets = Object.keys(data.allocation).length;
  const divScore  = numAssets >= 5 ? 'Excellent' : numAssets >= 3 ? 'Good' : 'Fair';
  document.getElementById('div-score').textContent = divScore;

  // Engine badge
  const eng = document.getElementById('engine-badge');
  if (prologUsed) {
    eng.textContent = '🧠 SWI-Prolog Engine';
    eng.className = 'text-xs px-3 py-1 rounded-full border border-green-500/30 text-green-400';
  } else {
    eng.textContent = '⚙️ JS Inference Fallback';
    eng.className = 'text-xs px-3 py-1 rounded-full border border-yellow-500/30 text-yellow-400';
  }
}

// ── Portfolio Chart + Bars ─────────────────────────────────────────────────
function renderAllocation(allocation) {
  const labels  = Object.keys(allocation);
  const values  = Object.values(allocation);
  const colors  = labels.map(l => (ASSET_COLORS[l] || { fill: '#6366f1' }).fill);

  if (portfolioChart) portfolioChart.destroy();
  const ctx = document.getElementById('portfolioChart').getContext('2d');
  portfolioChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: colors,
        borderColor: '#0a0b0f',
        borderWidth: 3,
        hoverOffset: 10,
      }]
    },
    options: {
      responsive: false,
      cutout: '60%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 }, padding: 16, boxWidth: 14 }
        },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.raw}%`
          },
          backgroundColor: '#1a1d27',
          titleColor: '#f1f5f9',
          bodyColor: '#94a3b8',
          borderColor: 'rgba(255,255,255,0.07)',
          borderWidth: 1,
        }
      },
      animation: { animateRotate: true, duration: 1000 }
    }
  });

  // Allocation bars
  const barsEl = document.getElementById('allocation-bars');
  barsEl.innerHTML = '';
  labels.forEach((label, i) => {
    const pct   = values[i];
    const color = colors[i];
    const textColor = (ASSET_COLORS[label] || { text: '#a5b4fc' }).text;

    barsEl.innerHTML += `
      <div>
        <div class="flex justify-between items-center mb-2">
          <span class="text-sm font-medium" style="color:${textColor}">${label}</span>
          <span class="text-sm font-bold" style="color:${textColor}">${pct}%</span>
        </div>
        <div class="alloc-bar-bg">
          <div class="alloc-bar-fill" style="width:0%; background:${color}" data-target="${pct}"></div>
        </div>
      </div>`;
  });

  // Animate bars
  requestAnimationFrame(() => {
    document.querySelectorAll('.alloc-bar-fill').forEach(bar => {
      const target = bar.dataset.target;
      setTimeout(() => { bar.style.width = target + '%'; }, 100);
    });
  });
}

// ── Sector Tags ────────────────────────────────────────────────────────────
function renderSectors(sectors) {
  const el = document.getElementById('sector-tags');
  el.innerHTML = sectors.length
    ? sectors.map(s => `<span class="sector-tag">📌 ${s}</span>`).join('')
    : '<p class="text-slate-500">No specific sector recommendations.</p>';
}

// ── Warnings ───────────────────────────────────────────────────────────────
function renderWarnings(warnings) {
  const section = document.getElementById('warnings-section');
  const list    = document.getElementById('warnings-list');

  if (!warnings || warnings.length === 0) {
    section.classList.add('hidden');
    return;
  }
  section.classList.remove('hidden');
  list.innerHTML = warnings.map((w, i) => `
    <div class="warning-card" style="animation-delay:${i * 0.1}s">
      <div class="warning-icon">⚠️</div>
      <div>
        <p class="font-semibold text-red-300 mb-1">Warning ${i + 1}</p>
        <p class="text-sm text-slate-300 leading-relaxed">${w}</p>
      </div>
    </div>`).join('');
}

// ── Explanations ───────────────────────────────────────────────────────────
function renderExplanations(explanations) {
  const list = document.getElementById('explanations-list');
  const icons = ['🔍', '📊', '🎯', '🧑‍🎓', '🌐', '💼'];
  list.innerHTML = explanations.map((e, i) => `
    <div class="expl-card" style="animation-delay:${i * 0.12}s">
      <div class="expl-icon">${icons[i % icons.length]}</div>
      <div>
        <p class="text-sm text-slate-200 leading-relaxed">${e}</p>
      </div>
    </div>`).join('');
}

// ── Toast Notifications ────────────────────────────────────────────────────
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  const colors = { success: 'bg-green-900/80 border-green-500/40 text-green-200', error: 'bg-red-900/80 border-red-500/40 text-red-200', info: 'bg-indigo-900/80 border-indigo-500/40 text-indigo-200' };
  toast.className = `fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl border text-sm font-medium backdrop-blur-md ${colors[type]} transition-all duration-300`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// ── Download Report ────────────────────────────────────────────────────────
function downloadReport() {
  if (!lastResult) return showToast('Run an analysis first.', 'error');
  const d = lastResult;

  const allocLines = Object.entries(d.allocation)
    .map(([k, v]) => `  • ${k}: ${v}%`).join('\n');

  const sectorLines = (d.sectors || []).map(s => `  • ${s}`).join('\n');

  const warnLines = (d.warnings || []).length
    ? d.warnings.map((w, i) => `  Warning ${i+1}: ${w}`).join('\n')
    : '  No warnings detected.';

  const explLines = (d.explanations || []).map((e, i) => `  ${i+1}. ${e}`).join('\n');

  const report = `
╔══════════════════════════════════════════════════════╗
║         FINSAGE INVESTMENT ADVISORY REPORT           ║
║         Intelligent Expert System — Rule-Based       ║
╚══════════════════════════════════════════════════════╝

Generated : ${new Date().toLocaleString()}
Engine    : ${d.fallback ? 'JavaScript Inference (Prolog fallback)' : 'SWI-Prolog Expert System'}

──────────────────────────────────────────────────────
  RISK ANALYSIS
──────────────────────────────────────────────────────
  Risk Score     : ${d.score} / 100
  Investor Type  : ${d.investor_type}

──────────────────────────────────────────────────────
  PORTFOLIO ALLOCATION
──────────────────────────────────────────────────────
${allocLines}

──────────────────────────────────────────────────────
  SECTOR RECOMMENDATIONS
──────────────────────────────────────────────────────
${sectorLines}

──────────────────────────────────────────────────────
  RISK WARNINGS
──────────────────────────────────────────────────────
${warnLines}

──────────────────────────────────────────────────────
  EXPLANATION & REASONING
──────────────────────────────────────────────────────
${explLines}

──────────────────────────────────────────────────────
DISCLAIMER: This report is generated by a rule-based
expert system for educational/demo purposes only.
It does NOT constitute financial advice.
──────────────────────────────────────────────────────
`.trim();

  const blob = new Blob([report], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `FinSage_Report_${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Report downloaded!', 'success');
}
