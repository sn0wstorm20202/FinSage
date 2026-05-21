/**
 * FinSage Backend Server
 * Intelligent Investment Advisory Expert System
 * Express.js + SWI-Prolog Integration
 */

const express = require('express');
const cors    = require('cors');
const { exec } = require('child_process');
const path    = require('path');
const fs      = require('fs');

// ── Auto-detect SWI-Prolog location ──────────────────────────────────────────
const SWIPL_CANDIDATES = [
  'swipl',                                              // already on PATH
  'C:\\Program Files\\swipl\\bin\\swipl.exe',           // Windows default
  'C:\\Program Files (x86)\\swipl\\bin\\swipl.exe',
  `${process.env.LOCALAPPDATA}\\Programs\\swipl\\bin\\swipl.exe`,
];

function findSwipl() {
  for (const p of SWIPL_CANDIDATES) {
    if (p === 'swipl') continue;          // tested separately via PATH
    if (fs.existsSync(p)) return `"${p}"`;
  }
  return 'swipl';                         // rely on PATH
}

const SWIPL_CMD = findSwipl();
console.log(`[Prolog] Using: ${SWIPL_CMD}`);

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Path to the Prolog knowledge base
const PROLOG_FILE = path.join(__dirname, 'investment.pl');

// ── Utility: Run a Prolog Query ────────────────────────────────────────────────
/**
 * Runs a SWI-Prolog goal and returns raw stdout.
 * Uses `swipl -g Goal -t halt` pattern.
 */
function runPrologQuery(goal) {
  return new Promise((resolve, reject) => {
    const escapedGoal = goal.replace(/"/g, '\\"');
    const cmd = `${SWIPL_CMD} -q -g "consult('${PROLOG_FILE.replace(/\\/g, '/')}'), ${escapedGoal}" -t halt`;

    exec(cmd, { timeout: 15000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      if (error && !stdout) {
        console.error('[Prolog Error]', stderr || error.message);
        reject(new Error(stderr || error.message));
        return;
      }
      resolve(stdout.trim());
    });
  });
}

// ── Utility: Parse Prolog term output into JS object ──────────────────────────
function parsePrologResult(raw) {
  // Clean up Prolog atoms and build a structured object
  const result = {
    score: 0,
    investor_type: 'Balanced',
    allocation: {},
    sectors: [],
    warnings: [],
    explanations: []
  };

  try {
    // Extract score
    const scoreMatch = raw.match(/SCORE:(\d+)/);
    if (scoreMatch) result.score = parseInt(scoreMatch[1]);

    // Extract investor type
    const typeMatch = raw.match(/TYPE:([^\n|]+)/);
    if (typeMatch) result.investor_type = typeMatch[1].trim();

    // Extract allocation
    const allocSection = raw.match(/ALLOC_START([\s\S]*?)ALLOC_END/);
    if (allocSection) {
      const lines = allocSection[1].split('\n').filter(Boolean);
      lines.forEach(line => {
        const parts = line.split(':');
        if (parts.length === 2) {
          const asset = parts[0].trim().replace(/_/g, ' ');
          const pct   = parseInt(parts[1].trim());
          if (!isNaN(pct)) result.allocation[asset] = pct;
        }
      });
    }

    // Extract sectors
    const sectorSection = raw.match(/SECTORS_START([\s\S]*?)SECTORS_END/);
    if (sectorSection) {
      result.sectors = sectorSection[1].split('\n').filter(Boolean).map(s => s.trim());
    }

    // Extract warnings
    const warnSection = raw.match(/WARN_START([\s\S]*?)WARN_END/);
    if (warnSection) {
      result.warnings = warnSection[1].split('|||').filter(w => w.trim()).map(w => w.trim());
    }

    // Extract explanations
    const explSection = raw.match(/EXPL_START([\s\S]*?)EXPL_END/);
    if (explSection) {
      result.explanations = explSection[1].split('|||').filter(e => e.trim()).map(e => e.trim());
    }
  } catch (err) {
    console.error('[Parse Error]', err);
  }

  return result;
}

// ── Build the Prolog print goal ────────────────────────────────────────────────
function buildPrologGoal(data) {
  const {
    risk_appetite,
    investment_horizon,
    monthly_income,
    investment_goal,
    sector_interest,
    volatility_tolerance,
    experience_level,
    preferred_type
  } = data;

  // Map frontend values to Prolog atoms
  const toAtom = v => String(v).toLowerCase().replace(/-/g, '_').replace(/\s+/g, '_');

  const ra  = toAtom(risk_appetite);
  const ih  = toAtom(investment_horizon);
  const mi  = toAtom(monthly_income);
  const ig  = toAtom(investment_goal);
  const si  = toAtom(sector_interest);
  const vt  = toAtom(volatility_tolerance);
  const el  = toAtom(experience_level);
  const pt  = toAtom(preferred_type);

  // Build a structured Prolog query that prints delimited output
  const goal = `
    Profile = [
      risk_appetite=${ra},
      investment_horizon=${ih},
      monthly_income=${mi},
      investment_goal=${ig},
      sector_interest=${si},
      volatility_tolerance=${vt},
      experience_level=${el},
      preferred_type=${pt}
    ],
    risk_score(Profile, Score),
    investor_type(Score, InvType),
    portfolio_allocation(InvType, Alloc),
    sector_recommendations(Profile, Sectors),
    generate_warnings(Profile, Warnings),
    generate_explanation(Profile, Explanations),
    type_label(InvType, TypeLabel),
    format("SCORE:~w~n", [Score]),
    format("TYPE:~w~n", [TypeLabel]),
    format("ALLOC_START~n"),
    forall(member(A=P, Alloc), format("~w:~w~n", [A, P])),
    format("ALLOC_END~n"),
    format("SECTORS_START~n"),
    forall(member(S, Sectors), format("~w~n", [S])),
    format("SECTORS_END~n"),
    format("WARN_START~n"),
    atomic_list_concat(Warnings, '|||', WStr),
    format("~w~n", [WStr]),
    format("WARN_END~n"),
    format("EXPL_START~n"),
    atomic_list_concat(Explanations, '|||', EStr),
    format("~w~n", [EStr]),
    format("EXPL_END~n")
  `.replace(/\n\s+/g, ', ').trim().replace(/^,\s*/, '').replace(/,\s*$/, '');

  return goal;
}

// ── Fallback: Pure JS inference (when SWI-Prolog is not installed) ─────────────
function fallbackAnalysis(data) {
  const {
    risk_appetite, investment_horizon, monthly_income,
    investment_goal, sector_interest, volatility_tolerance,
    experience_level, preferred_type
  } = data;

  // Score calculation (mirrors Prolog logic)
  const riskMap   = { low: 5, medium: 12, high: 20 };
  const horizMap  = { short_term: 3, medium_term: 10, long_term: 20 };
  const incMap    = { below_30k: 3, from_30_to_60k: 7, from_60_to_100k: 10, above_100k: 15 };
  const goalMap   = { capital_preservation: 3, regular_income: 6, wealth_accumulation: 10, aggressive_growth: 15 };
  const voltMap   = { low: 3, medium: 8, high: 15 };
  const expMap    = { beginner: 2, intermediate: 5, experienced: 10 };
  const typeMap   = { safe: 1, balanced: 3, aggressive: 5 };

  const toKey = v => String(v).toLowerCase().replace(/-/g, '_').replace(/\s+/g, '_');

  const score = Math.min(100, Math.max(0,
    (riskMap[toKey(risk_appetite)] || 10) +
    (horizMap[toKey(investment_horizon)] || 10) +
    (incMap[toKey(monthly_income)] || 7) +
    (goalMap[toKey(investment_goal)] || 8) +
    (voltMap[toKey(volatility_tolerance)] || 8) +
    (expMap[toKey(experience_level)] || 5) +
    (typeMap[toKey(preferred_type)] || 3)
  ));

  // Investor type
  let invType;
  if (score <= 30) invType = 'Conservative';
  else if (score <= 52) invType = 'Balanced';
  else if (score <= 72) invType = 'Growth';
  else invType = 'Aggressive';

  // Allocations
  const allocations = {
    Conservative: { Stocks: 10, ETFs: 10, 'Mutual Funds': 20, Bonds: 35, Gold: 15, Cash: 10 },
    Balanced:     { Stocks: 25, ETFs: 15, 'Mutual Funds': 20, Bonds: 20, Gold: 10, Cash: 10 },
    Growth:       { Stocks: 40, ETFs: 20, 'Mutual Funds': 20, Bonds: 10, Gold: 5,  Cash: 5  },
    Aggressive:   { Stocks: 55, ETFs: 25, 'Mutual Funds': 10, Bonds: 5,  Gold: 3,  Cash: 2  }
  };

  // Base sectors by type
  const sectorMap = {
    Conservative: ['Government Bonds', 'Blue-chip Equities', 'Dividend Stocks'],
    Balanced:     ['Large-cap Stocks', 'Index Funds', 'REITs'],
    Growth:       ['Mid-cap Growth Stocks', 'Technology Sector ETFs', 'Healthcare Sector'],
    Aggressive:   ['Small-cap Stocks', 'Emerging Markets', 'High-growth Tech', 'Crypto-adjacent ETFs']
  };

  // Add sector-specific recommendations
  const sectorExtras = {
    technology:  ['Technology ETFs', 'Cloud Computing Stocks'],
    healthcare:  ['Pharma & Biotech', 'Medical Device Stocks'],
    energy:      ['Renewable Energy ETFs', 'Oil & Gas Sector'],
    finance:     ['Banking Stocks', 'Insurance Sector'],
    real_estate: ['REITs', 'Infrastructure Funds'],
    commodities: ['Gold ETFs', 'Commodity Futures Funds']
  };

  const sectorKey = toKey(sector_interest);
  const sectors = [
    ...(sectorMap[invType] || []),
    ...(sectorExtras[sectorKey] || [])
  ];

  // Warnings
  const warnings = [];
  const raKey  = toKey(risk_appetite);
  const ihKey  = toKey(investment_horizon);
  const elKey  = toKey(experience_level);
  const igKey  = toKey(investment_goal);
  const miKey  = toKey(monthly_income);
  const vtKey  = toKey(volatility_tolerance);

  if (elKey === 'beginner' && raKey === 'high')
    warnings.push('High risk appetite detected for a beginner investor. Consider starting with balanced or conservative instruments to build experience before venturing into high-risk assets.');
  if (ihKey === 'short_term' && raKey === 'high')
    warnings.push('Short investment horizon combined with high risk appetite is a dangerous mismatch. High-risk assets require time to recover from downturns. Consider either extending your horizon or reducing risk exposure.');
  if (igKey === 'capital_preservation' && raKey === 'high')
    warnings.push('Goal mismatch detected: Capital preservation goals are incompatible with high risk appetite. Aggressive assets can lead to significant capital loss. Recommend re-evaluating your risk parameters.');
  if (miKey === 'below_30k' && raKey === 'high')
    warnings.push('Limited income with high risk exposure detected. Ensure you have an emergency fund (3-6 months expenses) before investing in high-risk instruments. Protect your financial safety net first.');
  if (vtKey === 'low' && igKey === 'aggressive_growth')
    warnings.push('Contradictory profile: Low volatility tolerance with aggressive growth goal. Aggressive growth assets are inherently volatile. You may experience significant stress during market corrections.');

  // Explanations
  const explanations = [
    `Your overall risk score is ${score}/100. Based on your ${risk_appetite} risk appetite and ${investment_horizon.replace(/_/g,' ')} investment horizon, you have been classified as a ${invType} investor.`,
    getTypeExplanation(invType),
    `Investment Goal: ${getGoalExplanation(igKey)}`,
    `Experience Level: ${getExpExplanation(elKey)}`,
    `Diversification: Your ${invType} portfolio spans ${Object.keys(allocations[invType]).length} asset classes, achieving an Excellent diversification rating.`
  ];

  return { score, investor_type: invType, allocation: allocations[invType], sectors, warnings, explanations, fallback: true };
}

function getTypeExplanation(type) {
  const m = {
    Conservative: 'Conservative portfolios emphasize capital preservation through government bonds, blue-chip equities, and gold. These assets provide stability with moderate returns (6-9% annually) and protect against significant downturns.',
    Balanced:     'Balanced portfolios distribute risk across growth assets and stable instruments. This strategy targets 9-13% annual returns while maintaining diversification across asset classes.',
    Growth:       'Growth portfolios favor equities and ETFs to maximize long-term capital appreciation. With a longer time horizon, temporary volatility can be absorbed, targeting 13-18% annual returns.',
    Aggressive:   'Aggressive portfolios concentrate in high-growth stocks and emerging market ETFs. This approach accepts high short-term volatility in exchange for potential 18%+ annual returns over extended periods.'
  };
  return m[type] || '';
}

function getGoalExplanation(goal) {
  const m = {
    capital_preservation: 'Your goal of capital preservation prioritizes protecting your principal over growth. Lower-risk instruments have been weighted accordingly.',
    regular_income:       'Your regular income goal is addressed by including dividend stocks, bonds, and income-generating instruments in your portfolio.',
    wealth_accumulation:  'Wealth accumulation over time is best served by diversified equity exposure with reinvestment of dividends and capital gains.',
    aggressive_growth:    'Aggressive growth targets maximum capital appreciation. Your portfolio is weighted heavily towards high-beta equities and growth ETFs.'
  };
  return m[goal] || 'Your goal has been factored into the portfolio recommendation.';
}

function getExpExplanation(exp) {
  const m = {
    beginner:     'As a beginner, the system has included more index funds and ETFs which provide instant diversification and are easier to manage than individual stocks.',
    intermediate: 'Your intermediate experience level allows for a mix of ETFs and selected individual equities. Consider learning technical analysis to enhance stock selection.',
    experienced:  'Your experience allows for more sophisticated instruments including sector ETFs, individual growth stocks, and tactical allocation shifts.'
  };
  return m[exp] || 'Your experience level has been factored into the recommendation.';
}

// ── POST /analyze ─────────────────────────────────────────────────────────────
app.post('/analyze', async (req, res) => {
  try {
    const data = req.body;

    // Validate required fields
    const required = [
      'risk_appetite', 'investment_horizon', 'monthly_income',
      'investment_goal', 'sector_interest', 'volatility_tolerance',
      'experience_level', 'preferred_type'
    ];
    for (const field of required) {
      if (!data[field]) {
        return res.status(400).json({ error: `Missing required field: ${field}` });
      }
    }

    // Try Prolog first, fall back to JS logic
    let result;
    let usedProlog = false;

    try {
      const goal    = buildPrologGoal(data);
      const rawOut  = await runPrologQuery(goal);
      result        = parsePrologResult(rawOut);
      usedProlog    = true;
      console.log('[Prolog] Analysis complete. Score:', result.score, '| Type:', result.investor_type);
    } catch (prologErr) {
      console.warn('[Prolog] Not available or failed, using JS fallback:', prologErr.message);
      result = fallbackAnalysis(data);
    }

    res.json({ success: true, prolog_used: usedProlog, data: result });

  } catch (err) {
    console.error('[Server Error]', err);
    res.status(500).json({ error: 'Internal server error', message: err.message });
  }
});

// ── GET /health ───────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  // Check if swipl is available
  exec(`${SWIPL_CMD} --version`, (err, stdout) => {
    res.json({
      status: 'ok',
      prolog_available: !err,
      prolog_version: err ? 'Not installed' : stdout.trim().split('\n')[0],
      timestamp: new Date().toISOString()
    });
  });
});

// ── Serve frontend ────────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// ── Start server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 FinSage Server running at http://localhost:${PORT}`);
  console.log(`📊 Expert System: Intelligent Investment Advisory`);
  console.log(`🧠 Logic Engine: SWI-Prolog (with JS fallback)`);
  console.log(`📁 Prolog KB: ${PROLOG_FILE}\n`);
});
