# Impact-Based Testing Analyzer

Analyses a user story against your existing test cases and automation framework to instantly identify what needs to be updated — no cloud, no API keys, fully local.

---

## What It Does

When you add a new user story and click **Analyse Impact**, the tool scans:

| What is scanned | What you get back |
|---|---|
| Manual test cases (`testcases/*.csv`) | Which TCs need updating and what to change |
| Page Object Model files (`pages/*.js`) | Which page methods / locators to add |
| Test scripts (`tests/*.spec.js`) | Which specs need new test cases |
| Object repository (`objects/*.json`) | Which selectors are missing |

It also suggests **new test cases** and **new automation scripts** for scenarios not yet covered.

---

## Prerequisites

| Tool | Version | Check |
|---|---|---|
| Python | 3.10 or higher | `python --version` |
| Node.js | 18 or higher | `node --version` |
| npm | 9 or higher | `npm --version` |
| Git | any | `git --version` |

> No Azure account, no API keys, no internet connection needed after first run.

---

## Project Structure

```
impact-based-testing/
│
├── userstory/                  ← Drop your user story .txt / .md files here
│   ├── google_sso_login.txt
│   ├── coupon_auto_apply.txt
│   └── guest_checkout.txt
│
├── testcases/                  ← Manual test cases in CSV format
│   ├── login_test_cases.csv
│   ├── checkout_test_cases.csv
│   └── cart_test_cases.csv
│
├── sample_framework/           ← Your automation framework (scan target)
│   ├── objects/
│   │   └── locators.json       ← Object repository (CSS / XPath selectors)
│   ├── pages/                  ← Page Object Model files
│   │   ├── LoginPage.js
│   │   ├── CartPage.js
│   │   ├── CheckoutPage.js
│   │   ├── ProductPage.js
│   │   └── UserProfilePage.js
│   └── tests/                  ← Playwright test specs
│       ├── login.spec.js
│       ├── cart.spec.js
│       ├── checkout.spec.js
│       └── profile.spec.js
│
├── backend/
│   ├── analyzer.py             ← Core analysis engine (sentence-transformers)
│   ├── agent.py                ← (legacy — not used in local mode)
│   ├── indexer.py              ← (legacy — not used in local mode)
│   └── search.py               ← (legacy — not used in local mode)
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx             ← React UI
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── main.py                     ← FastAPI backend server
├── requirements.txt            ← Python dependencies
├── .env.template               ← Optional config overrides
└── README.md
```

---

## Setup & Run — Step by Step

### Step 1 — Clone the repository

```bash
git clone https://git.tigeranalytics.com/sathanantham.aru/impact-based-testing.git
cd impact-based-testing
```

---

### Step 2 — Set up the Python backend

**2a. Create a virtual environment**

```bash
# Windows
python -m venv .venv
.venv\Scripts\activate

# Mac / Linux
python3 -m venv .venv
source .venv/bin/activate
```

**2b. Install Python dependencies**

```bash
pip install -r requirements.txt
```

> First install downloads the `all-MiniLM-L6-v2` model (~90 MB). This happens once.

**2c. Start the backend server**

```bash
python main.py
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8001 (Press CTRL+C to quit)
INFO:     Started reloader process
```

Backend API is now live at **http://localhost:8001**

---

### Step 3 — Set up the React frontend

Open a **second terminal** in the same project folder:

```bash
cd frontend
npm install
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
```

Frontend is now live at **http://localhost:5173**

---

### Step 4 — Use the application

1. Open **http://localhost:5173** in your browser
2. The story dropdown auto-loads all files from the `userstory/` folder
3. Select a story from the dropdown
4. Click **Analyse Impact**
5. Review the 4 sections in the report:

| Section | What it shows |
|---|---|
| **Impacted Test Cases** | Existing CSV rows that need updating, with specific suggestions |
| **Impacted Framework Files** | Page objects, locators, test scripts to change, with guidance |
| **New Test Cases Required** | Suggested TC IDs, steps, and expected results to write |
| **New Scripts Required** | Suggested new page object or test spec files to create |

---

## Adding Your Own Content

### Add a new user story

1. Create a plain text file in the `userstory/` folder:
   ```
   userstory/my_new_feature.txt
   ```
2. Write the story in plain English (acceptance criteria, business rules, etc.)
3. Click **↻ Refresh** in the UI — it appears in the dropdown immediately
4. Select it and click **Analyse Impact**

### Add your test cases

Edit or add CSV files in the `testcases/` folder.  
**Required columns (exact names):**

```
TC ID, Title, Test Steps, Actual, Expected Test Result
```

Example row:
```csv
TC_LOGIN_001, Valid login, "1. Go to login page\n2. Enter credentials\n3. Click Login", , User is redirected to homepage
```

### Point to your own automation framework

By default the tool scans `sample_framework/`. To point it at your real framework, either:

- **Option A** — Copy your framework files into `sample_framework/`
- **Option B** — Set the path in a `.env` file:
  ```
  FRAMEWORK_PATH=C:/path/to/your/framework
  ```

Supported file types: `.js`, `.ts`, `.json`, `.py`

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `GET` | `/userstories` | List all story files in `userstory/` |
| `POST` | `/analyse` | Run impact analysis for a story file |

**POST /analyse — request body:**
```json
{
  "story_file": "google_sso_login.txt"
}
```

Interactive API docs: **http://localhost:8001/docs**

---

## Impact Levels

| Level | Meaning |
|---|---|
| **HIGH** | Directly related to the story — must be reviewed / updated |
| **MEDIUM** | Indirectly related — should be reviewed |

The similarity score (0.0 – 1.0) shown next to each result indicates how closely the file matches the story semantically.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `WinError 10013` on backend start | Port in use — the app uses port 8001 by default |
| `ENOENT package.json` on npm install | You are in the wrong folder — `cd frontend` first |
| Model download slow on first run | One-time download (~90 MB) — wait for it to complete |
| Story file not appearing in dropdown | Click **↻ Refresh** after adding the file |
| No test cases showing as impacted | Lower similarity thresholds or enrich your story with more specific keywords |

---

## Technology Stack

| Component | Technology |
|---|---|
| Backend API | Python, FastAPI, Uvicorn |
| Analysis engine | sentence-transformers (`all-MiniLM-L6-v2`) |
| Frontend | React 18, Vite |
| Test framework (sample) | Playwright, Page Object Model |
| Data format | CSV (test cases), plain text (user stories) |

> No Azure, no ChromaDB, no internet required after setup.
