"""
agent.py
--------
The heart of the Impact-Based Testing Agent.
5 chained Azure OpenAI calls that understand a story, find impacted files,
analyse each deeply, generate guided fixes, and validate updates.
"""

import os
import json
from pathlib import Path
from dotenv import load_dotenv
from openai import AzureOpenAI
from backend.search import semantic_search

load_dotenv()

client = AzureOpenAI(
    azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),
    api_key=os.getenv("AZURE_OPENAI_API_KEY"),
    api_version=os.getenv("AZURE_OPENAI_API_VERSION", "2024-02-01"),
)
DEPLOYMENT = os.getenv("AZURE_OPENAI_DEPLOYMENT")


def _llm(system: str, user: str, temperature: float = 0.1) -> str:
    """Helper — single LLM call, returns text."""
    response = client.chat.completions.create(
        model=DEPLOYMENT,
        messages=[
            {"role": "system", "content": system},
            {"role": "user",   "content": user},
        ],
        max_tokens=1500,
        temperature=temperature,
    )
    return response.choices[0].message.content.strip()


# ─────────────────────────────────────────────────────────────────────────────
# CALL 1 — Understand the Story
# ─────────────────────────────────────────────────────────────────────────────
def understand_story(story_text: str) -> dict:
    """
    Extract structured intent from a user story or PR description.
    Returns: feature_area, ui_components, api_endpoints, business_rules, user_flows
    """
    system = """You are an expert QA analyst. Extract testing-relevant information from user stories.
Always respond with valid JSON only — no markdown, no explanation."""

    user = f"""Analyse this user story and extract all testable aspects:

STORY:
{story_text}

Respond with this exact JSON structure:
{{
  "feature_area": "short name like 'Authentication' or 'Checkout'",
  "summary": "one sentence summary of what changed",
  "ui_components": ["list of UI elements, pages, or components affected"],
  "api_endpoints": ["list of API routes that may be impacted"],
  "business_rules": ["list of business rules or validations affected"],
  "user_flows": ["list of end-to-end flows that touch this change"],
  "search_query": "a 10-15 word description optimised for searching a test framework"
}}"""

    raw = _llm(system, user)
    # Strip any markdown code fences if present
    raw = raw.replace("```json", "").replace("```", "").strip()
    return json.loads(raw)


# ─────────────────────────────────────────────────────────────────────────────
# CALL 2 — Re-rank Search Results
# ─────────────────────────────────────────────────────────────────────────────
def rerank_results(story_intent: dict, candidates: list[dict]) -> list[dict]:
    """
    Re-rank ChromaDB results using LLM reasoning.
    Returns each file with impact level: HIGH / MEDIUM / LOW / NONE
    """
    system = """You are a QA automation expert. Assess which test framework files need attention 
after a code change. Respond with valid JSON only."""

    candidates_text = "\n".join([
        f"{i+1}. [{c['file_type']}] {c['file_name']}: {c['summary'][:200]}"
        for i, c in enumerate(candidates)
    ])

    user = f"""Story intent:
{json.dumps(story_intent, indent=2)}

Candidate files found in our test framework:
{candidates_text}

For each file, assign an impact level:
- HIGH: Directly covers the changed feature — MUST be updated
- MEDIUM: Indirectly related — SHOULD be reviewed
- LOW: Minor dependency — can likely skip
- NONE: Completely unrelated

Respond with JSON array:
[
  {{
    "file_name": "filename.js",
    "impact": "HIGH|MEDIUM|LOW|NONE",
    "reason": "one sentence explaining why this impact level"
  }}
]"""

    raw = _llm(system, user)
    raw = raw.replace("```json", "").replace("```", "").strip()
    rankings = json.loads(raw)

    # Merge rankings back into candidate objects
    ranking_map = {r["file_name"]: r for r in rankings}
    result = []
    for c in candidates:
        rank = ranking_map.get(c["file_name"], {"impact": "LOW", "reason": "Not ranked"})
        result.append({**c, "impact": rank["impact"], "reason": rank["reason"]})

    # Sort: HIGH → MEDIUM → LOW → NONE
    order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2, "NONE": 3}
    result.sort(key=lambda x: order.get(x["impact"], 4))
    return [r for r in result if r["impact"] != "NONE"]


# ─────────────────────────────────────────────────────────────────────────────
# CALL 3 — Deep File Analysis
# ─────────────────────────────────────────────────────────────────────────────
def analyse_file(story_intent: dict, file_info: dict) -> dict:
    """
    Read the actual file content and identify exactly what needs to change.
    Returns specific lines, missing elements, and change type.
    """
    file_content = file_info.get("raw_snippet", "")
    if not file_content:
        try:
            file_content = Path(file_info["file_path"]).read_text(encoding="utf-8")[:3000]
        except Exception:
            file_content = file_info.get("summary", "")

    system = """You are a senior QA automation engineer. Analyse test framework files and 
identify exactly what needs to change. Be specific about line references and code elements."""

    user = f"""Story intent: {json.dumps(story_intent, indent=2)}

File: {file_info['file_name']} ({file_info['file_type']})
Content:
{file_content}

Analyse what specifically needs to change in this file due to the story.
Respond with JSON:
{{
  "change_type": "UPDATE|ADD|REVIEW",
  "missing_elements": ["list of specific locators, methods, or test cases that are missing"],
  "lines_to_change": ["describe specific areas/lines that need updating"],
  "new_elements_needed": ["new locators, methods, or test steps to add"],
  "risk_if_not_updated": "what could break in testing if this file is not updated"
}}"""

    raw = _llm(system, user)
    raw = raw.replace("```json", "").replace("```", "").strip()
    return json.loads(raw)


# ─────────────────────────────────────────────────────────────────────────────
# CALL 4 — Generate Implementation Guidance
# ─────────────────────────────────────────────────────────────────────────────
def generate_guidance(story_intent: dict, file_info: dict, analysis: dict) -> dict:
    """
    Generate concrete implementation guidance with code snippets.
    """
    system = """You are an expert QA automation engineer. Generate clear, copy-paste-ready 
implementation guidance for test framework updates."""

    user = f"""Story: {story_intent['summary']}
File: {file_info['file_name']} ({file_info['file_type']})
Analysis: {json.dumps(analysis, indent=2)}

Current file content (first 2000 chars):
{file_info.get('raw_snippet', '')[:2000]}

Generate implementation guidance. Respond with JSON:
{{
  "steps": [
    {{
      "step_number": 1,
      "action": "short verb phrase e.g. Add SSO button locator",
      "location": "where in the file e.g. after line 15, in constructor",
      "code_snippet": "actual code to add or modify",
      "explanation": "why this change is needed"
    }}
  ],
  "estimated_effort": "5 mins | 15 mins | 30 mins | 1 hour",
  "test_cases_to_add": ["list of new test case IDs and descriptions to create"]
}}"""

    raw = _llm(system, user, temperature=0.2)
    raw = raw.replace("```json", "").replace("```", "").strip()
    return json.loads(raw)


# ─────────────────────────────────────────────────────────────────────────────
# CALL 5 — Validate the Update
# ─────────────────────────────────────────────────────────────────────────────
def validate_update(story_intent: dict, file_path: str, original_analysis: dict) -> dict:
    """
    After QA implements the fix, re-read the file and confirm changes are complete.
    """
    try:
        updated_content = Path(file_path).read_text(encoding="utf-8")[:3000]
    except Exception:
        return {"status": "ERROR", "message": "Could not read updated file"}

    system = """You are a QA automation lead doing a final review. Check if all required 
changes have been correctly implemented."""

    user = f"""Story intent: {json.dumps(story_intent, indent=2)}

Required changes that were identified:
{json.dumps(original_analysis, indent=2)}

Updated file content:
{updated_content}

Validate if all required changes are present. Respond with JSON:
{{
  "status": "COMPLETE|INCOMPLETE|PARTIAL",
  "completed_items": ["list of changes that were correctly implemented"],
  "missing_items": ["list of changes still missing"],
  "feedback": "one sentence summary for the QA engineer"
}}"""

    raw = _llm(system, user)
    raw = raw.replace("```json", "").replace("```", "").strip()
    return json.loads(raw)


# ─────────────────────────────────────────────────────────────────────────────
# ORCHESTRATOR — Full pipeline
# ─────────────────────────────────────────────────────────────────────────────
def run_impact_analysis(story_text: str) -> dict:
    """
    Full end-to-end impact analysis pipeline.
    Returns complete impact report for the React frontend.
    """
    print("\n🤖  Running Impact Analysis...")

    # Step 1 — Understand
    print("  [1/3] Understanding story intent...")
    intent = understand_story(story_text)

    # Step 2 — Search + Re-rank
    print("  [2/3] Searching framework & ranking impact...")
    candidates = semantic_search(intent["search_query"], top_k=15)
    ranked = rerank_results(intent, candidates)

    # Step 3 — Deep analysis for HIGH/MEDIUM files only
    print("  [3/3] Deep analysis of impacted files...")
    impact_results = []
    for file_info in ranked[:8]:  # analyse top 8 to stay fast
        if file_info["impact"] in ("HIGH", "MEDIUM"):
            analysis = analyse_file(intent, file_info)
            guidance = generate_guidance(intent, file_info, analysis)
        else:
            analysis = {}
            guidance = {}

        impact_results.append({
            "file_name": file_info["file_name"],
            "file_path": file_info["file_path"],
            "file_type": file_info["file_type"],
            "impact":    file_info["impact"],
            "reason":    file_info["reason"],
            "analysis":  analysis,
            "guidance":  guidance,
            "summary":   file_info["summary"],
        })

    return {
        "story_intent": intent,
        "total_files_scanned": len(candidates),
        "impacted_files": impact_results,
        "high_count":   sum(1 for f in impact_results if f["impact"] == "HIGH"),
        "medium_count": sum(1 for f in impact_results if f["impact"] == "MEDIUM"),
        "low_count":    sum(1 for f in impact_results if f["impact"] == "LOW"),
    }
