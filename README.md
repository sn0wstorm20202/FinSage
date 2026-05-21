# FinSage — Intelligent Investment Advisory Expert System

> A **rule-based expert system** using SWI-Prolog inference, Node.js/Express backend, and a modern fintech-style dashboard frontend.

---

## 🏗️ Project Structure

```
FinSage/
├── frontend/
│   ├── index.html      ← Dashboard UI (Tailwind CSS + Chart.js)
│   ├── style.css       ← Custom animations, glassmorphism, dark theme
│   └── script.js       ← API calls, Chart.js rendering, ticker
│
├── backend/
│   ├── server.js       ← Express API + Prolog bridge
│   ├── investment.pl   ← SWI-Prolog knowledge base (expert system)
│   └── package.json
│
└── README.md
```

---

## 🚀 Quick Start

### 1. Install Node.js Dependencies

```bash
cd backend
npm install
```

### 2. Install SWI-Prolog *(optional but recommended)*

| OS | Command |
|----|---------|
| **Windows** | Download from [https://www.swi-prolog.org/download/stable](https://www.swi-prolog.org/download/stable) and add to PATH |
| **macOS** | `brew install swi-prolog` |
| **Ubuntu/Debian** | `sudo apt install swi-prolog` |

> **Without SWI-Prolog**: The system automatically falls back to an equivalent JavaScript inference engine. The UI and all features still work perfectly — the engine badge in the UI will show "JS Inference Fallback".

### 3. Start the Backend Server

```bash
cd backend
npm start
```

Server starts at **http://localhost:5000**

### 4. Open the Frontend

- The Express server serves the frontend automatically.
- Open **http://localhost:5000** in your browser.
- Or open `frontend/index.html` directly (note: API calls won't work without the server).

---

## 🧠 How the Expert System Works

```
User Input (8 parameters)
        ↓
  Express.js API  (/analyze)
        ↓
  SWI-Prolog consult(investment.pl)
        ↓
  ┌─────────────────────────────┐
  │  risk_score/2               │ ← Calculates 0-100 score
  │  investor_type/2            │ ← Classifies investor
  │  portfolio_allocation/2     │ ← Asset allocation rules
  │  sector_recommendations/2   │ ← Sector inference
  │  generate_warnings/2        │ ← Risk warnings
  │  generate_explanation/2     │ ← Reasoning engine
  └─────────────────────────────┘
        ↓
  JSON Response → Frontend → Charts
```

---

## 📊 Investor Classification

| Score Range | Type | Description |
|-------------|------|-------------|
| 0 – 30 | **Conservative** | Bonds, gold, blue-chips |
| 31 – 52 | **Balanced** | Mix of equity & fixed income |
| 53 – 72 | **Growth** | Equity-heavy, ETFs |
| 73 – 100 | **Aggressive** | High-growth stocks, emerging markets |

---

## 💼 Portfolio Allocations

| Asset | Conservative | Balanced | Growth | Aggressive |
|-------|:-----------:|:--------:|:------:|:----------:|
| Stocks | 10% | 25% | 40% | 55% |
| ETFs | 10% | 15% | 20% | 25% |
| Mutual Funds | 20% | 20% | 20% | 10% |
| Bonds | 35% | 20% | 10% | 5% |
| Gold | 15% | 10% | 5% | 3% |
| Cash | 10% | 10% | 5% | 2% |

---

## 🔌 API Reference

### `POST /analyze`

**Request Body:**
```json
{
  "risk_appetite": "medium",
  "investment_horizon": "long_term",
  "monthly_income": "from_60_to_100k",
  "investment_goal": "wealth_accumulation",
  "sector_interest": "technology",
  "volatility_tolerance": "medium",
  "experience_level": "intermediate",
  "preferred_type": "balanced"
}
```

**Response:**
```json
{
  "success": true,
  "prolog_used": true,
  "data": {
    "score": 57,
    "investor_type": "Growth",
    "allocation": { "Stocks": 40, "ETFs": 20, ... },
    "sectors": ["Mid-cap Growth Stocks", ...],
    "warnings": [],
    "explanations": ["Your risk score is 57/100 ..."]
  }
}
```

### `GET /health`

Returns server and Prolog availability status.

---

## 🧩 Prolog Knowledge Base (`investment.pl`)

The knowledge base contains **50+ rules** across 7 sections:

| Section | Predicates | Purpose |
|---------|-----------|---------|
| Score Engine | `risk_score/2` | Calculates weighted risk score |
| Classification | `investor_type/2` | Maps score → investor category |
| Allocation | `portfolio_allocation/2` | Asset % by investor type |
| Sectors | `sector_recommendations/2` | Sector inference from profile |
| Warnings | `generate_warnings/2` | Detects risky configurations |
| Explanation | `generate_explanation/2` | Natural language reasoning |
| Main | `analyze_investor/9` | Unified entry point |

---

## ✨ Features

- 🧠 **SWI-Prolog Expert System** — genuine rule-based inference
- ⚡ **JS Fallback** — works even without Prolog installed
- 📊 **Chart.js** — interactive pie chart + risk gauge
- 📈 **Live Market Ticker** — simulated real-time prices
- ⚠️ **Warning Engine** — detects risky profile mismatches
- 💡 **Explanation Engine** — tells you WHY each recommendation was made
- 📄 **Downloadable Report** — exports a text report
- 🌙 **Dark Fintech Theme** — glassmorphism, gradients, animations

---

## 🎓 Technologies

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, Tailwind CSS, Vanilla JS |
| Charts | Chart.js 4.x |
| Backend | Node.js 18+, Express 4.x |
| Expert System | SWI-Prolog 9.x |
| Communication | REST API (JSON) |

---

## ⚠️ Disclaimer

This project is built for **educational and demonstration purposes** (college viva / expert systems coursework). It does **not** constitute financial advice.
