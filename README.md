# 🎯 Impact-Based Testing Agent
### Tiger Premier League — Agentic for Tech

AI agent that understands code changes, finds impacted test cases, and guides QA engineers to implement the right fixes.

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Azure OpenAI API credentials

---

### Step 1 — Clone & Setup

```bash
# Install Python dependencies
pip install -r requirements.txt

# Copy env template and fill in your Azure credentials
cp .env.template .env
# Edit .env and add your AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY, AZURE_OPENAI_DEPLOYMENT
```

---

### Step 2 — Index the Test Framework

```bash
python backend/indexer.py
```

This reads all files in `sample_framework/`, generates AI summaries, and stores them in ChromaDB.
You'll see output like:
```
✅ Indexed: 12 files
🗄️  Stored in ChromaDB at: ./chroma_db
🚀  Ready! Run the agent with: python main.py
```

---

### Step 3 — Start the Backend

```bash
python main.py
# Server running at http://localhost:8000
# API docs at  http://localhost:8000/docs
```

---

### Step 4 — Start the React Frontend

```bash
cd frontend
npm install
npm run dev
# UI at http://localhost:5173
```

---

## 🏗️ Project Structure

```
impact-testing-agent/
├── backend/
│   ├── indexer.py       ← Index all framework files into ChromaDB
│   ├── agent.py         ← 5-step Azure OpenAI reasoning pipeline
│   ├── search.py        ← Semantic search over ChromaDB
│   └── __init__.py
├── frontend/
│   └── src/
│       └── App.jsx      ← React UI (story input + impact dashboard)
├── sample_framework/
│   ├── pages/           ← POM files (LoginPage, CheckoutPage, etc.)
│   ├── tests/           ← Playwright test specs
│   ├── objects/         ← Locators / Object repository
│   └── utils/           ← Utility helpers
├── main.py              ← FastAPI server
├── .env.template        ← Credentials template
├── requirements.txt
└── README.md
```

---

## 🤖 How the Agent Works

| Step | LLM Call | What Happens |
|------|----------|--------------|
| 1 | Understand | Extracts feature area, UI components, API endpoints from story |
| 2 | Search | Converts story → vector, finds top 15 matching files in ChromaDB |
| 3 | Re-rank | LLM assigns HIGH / MEDIUM / LOW impact to each file with reasoning |
| 4 | Analyse | Deep reads HIGH/MEDIUM files, identifies exact lines to change |
| 5 | Guide | Generates copy-paste code snippets and implementation steps |
| 6 | Validate | After QA implements, re-reads file and confirms completeness |

---

## 🎬 Demo Scenario

Try this story in the UI:

> *"As a user, I want to log in using my Google account (SSO) alongside the existing username/password login, so that I have a faster and more secure login option."*

Expected impact:
- `LoginPage.js` → **HIGH** (missing SSO locators and methods)
- `login.spec.js` → **HIGH** (missing SSO test cases)
- `locators.json` → **HIGH** (missing SSO selectors)
- `checkout.spec.js` → **MEDIUM** (session dependency)
- `profile.spec.js` → **LOW** (indirect auth dependency)

---

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/status` | Check how many files are indexed |
| POST | `/index` | Re-index the entire test framework |
| POST | `/analyse` | Run full impact analysis on a story |
| POST | `/validate` | Validate a file update is complete |

---

## 💰 Cost

- **Azure OpenAI**: Already licensed by your company — ₹0 extra
- **ChromaDB**: Open source, runs locally — ₹0
- **sentence-transformers**: Open source fallback — ₹0

**Total demo cost = ₹0** 🎉
