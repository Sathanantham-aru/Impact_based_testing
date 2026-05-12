"""
analyzer.py
-----------
Local impact analysis engine.
Uses sentence-transformers (all-MiniLM-L6-v2) for semantic similarity —
no cloud, no API keys required.

Flow:
  1. Read user story from file
  2. Load manual test cases from testcases/*.csv
  3. Load automation framework files from sample_framework/
  4. Compute cosine similarity between story and each asset
  5. Classify HIGH / MEDIUM impact
  6. Generate specific update guidance per file type
  7. Suggest new test cases and new scripts for uncovered areas
"""

import csv
import pathlib
import re
from typing import List, Dict, Any, Optional

# ── Thresholds ────────────────────────────────────────────────────────────────
HIGH_THRESHOLD   = 0.42
MEDIUM_THRESHOLD = 0.25

# ── Stopwords filtered out before keyword extraction ─────────────────────────
_STOPWORDS = {
    'the','a','an','and','or','but','in','on','at','to','for','of','with',
    'by','from','as','is','was','are','were','be','been','being','have','has',
    'had','do','does','did','will','would','could','should','may','might',
    'shall','can','user','users','need','needs','want','wants','able','when',
    'then','so','that','this','i','we','they','it','its','also','if','not',
    'page','click','enter','verify','ensure','must','without','new','existing',
    'current','after','before','which','their','them','there','these','those',
    'some','any','all','both','each','more','most','other','into','through',
    'during','show','shows','shown','using','via','per','than','while','where',
    'what','who','how','such','same','your','about','above','across','add',
    'added','allow','allows','create','update','make','give','take','get',
    'set','put','use','used','like','our','feature','option','form','field',
    'required','available','complete','include','selected','appear','continue',
    'return','redirect','display','provide','offer','allow','already','still',
}

# ── Lazy-loaded model ─────────────────────────────────────────────────────────
_model = None

def _get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        print("[analyzer] Loading sentence-transformers model...")
        _model = SentenceTransformer('all-MiniLM-L6-v2')
        print("[analyzer] Model ready.")
    return _model


def _cosine_fallback(t1: str, t2: str) -> float:
    """Keyword-overlap fallback when sentence-transformers is unavailable."""
    w1 = set(t1.lower().split()) - _STOPWORDS
    w2 = set(t2.lower().split()) - _STOPWORDS
    if not w1 or not w2:
        return 0.0
    return len(w1 & w2) / len(w1 | w2)


def _batch_similarity(query: str, texts: List[str]) -> List[float]:
    if not texts:
        return []
    try:
        from sentence_transformers import util
        m = _get_model()
        q_vec = m.encode(query, convert_to_tensor=True)
        t_vecs = m.encode(texts, convert_to_tensor=True, show_progress_bar=False)
        scores = util.cos_sim(q_vec, t_vecs)[0]
        return [float(s) for s in scores]
    except Exception as e:
        print(f"[analyzer] sentence-transformers error ({e}), using keyword fallback")
        return [_cosine_fallback(query, t) for t in texts]


def _classify(score: float) -> Optional[str]:
    if score >= HIGH_THRESHOLD:
        return 'HIGH'
    if score >= MEDIUM_THRESHOLD:
        return 'MEDIUM'
    return None


def _extract_keywords(text: str) -> List[str]:
    words = re.findall(r'\b[a-zA-Z][a-zA-Z0-9_-]{2,}\b', text)
    seen, result = set(), []
    for w in words:
        lw = w.lower()
        if lw not in _STOPWORDS and lw not in seen:
            seen.add(lw)
            result.append(lw)
    return result[:25]


# ── Loaders ───────────────────────────────────────────────────────────────────

def load_user_story(path: str) -> str:
    return pathlib.Path(path).read_text(encoding='utf-8', errors='ignore').strip()


def load_test_cases(folder: str) -> List[Dict]:
    cases = []
    p = pathlib.Path(folder)
    if not p.exists():
        return cases
    for csv_file in sorted(p.glob('*.csv')):
        try:
            with open(csv_file, newline='', encoding='utf-8-sig', errors='ignore') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    # Normalise column names: "TC ID" → "tc_id", "Test Steps" → "test_steps"
                    norm = {
                        k.strip().lower().replace(' ', '_'): (v or '').strip()
                        for k, v in row.items()
                    }
                    tc = {
                        'source_file': csv_file.name,
                        'tc_id':    norm.get('tc_id',    norm.get('id', '')),
                        'title':    norm.get('title',    norm.get('test_title', '')),
                        'steps':    norm.get('test_steps', norm.get('steps', '')),
                        'actual':   norm.get('actual', ''),
                        'expected': norm.get('expected_test_result', norm.get('expected', '')),
                    }
                    if tc['tc_id'] or tc['title']:
                        cases.append(tc)
        except Exception as e:
            print(f"[analyzer] Error reading {csv_file}: {e}")
    return cases


def load_framework_files(framework_path: str) -> List[Dict]:
    files = []
    base = pathlib.Path(framework_path)
    if not base.exists():
        return files
    for f in sorted(base.rglob('*')):
        if f.suffix.lower() not in ('.js', '.ts', '.json', '.py'):
            continue
        try:
            content = f.read_text(encoding='utf-8', errors='ignore')
            rel = f.relative_to(base).as_posix()
            rel_lower = rel.lower()

            if 'pages' in rel_lower:
                ftype = 'Page Object Model'
            elif 'tests' in rel_lower or 'spec' in rel_lower:
                ftype = 'Test Script'
            elif 'objects' in rel_lower or 'locator' in rel_lower or 'selector' in rel_lower:
                ftype = 'Object Repository'
            elif 'utils' in rel_lower or 'helper' in rel_lower:
                ftype = 'Utility'
            else:
                ftype = 'Other'

            files.append({
                'file_name': f.name,
                'rel_path':  rel,
                'abs_path':  str(f),
                'file_type': ftype,
                'content':   content,
            })
        except Exception as e:
            print(f"[analyzer] Error reading {f}: {e}")
    return files


# ── Guidance generators ───────────────────────────────────────────────────────

def _missing_in(keywords: List[str], text: str) -> List[str]:
    tl = text.lower()
    return [k for k in keywords if k not in tl]


def _tc_update_suggestion(story_kws: List[str], tc: Dict) -> str:
    tc_text = f"{tc['title']} {tc['steps']} {tc['expected']}"
    missing = _missing_in(story_kws, tc_text)
    if missing:
        return f"Add / update test steps to cover: {', '.join(missing[:5])}"
    return "Review test steps and expected results for compatibility with the new story"


def _framework_guidance(ftype: str, content: str, story_kws: List[str]) -> Dict:
    missing = _missing_in(story_kws, content)

    if ftype == 'Page Object Model':
        if missing:
            return {
                'action': 'UPDATE',
                'missing_elements': [f"'{k}' locator + page method" for k in missing[:4]],
                'guidance': f"Add locators and methods for: {', '.join(missing[:5])}",
            }
        return {
            'action': 'REVIEW',
            'missing_elements': [],
            'guidance': 'Review existing methods for compatibility with the new story flow',
        }

    if ftype == 'Test Script':
        if missing:
            return {
                'action': 'ADD_TEST',
                'missing_elements': [f"Test case for '{k}' scenario" for k in missing[:4]],
                'guidance': f"Add new test cases covering: {', '.join(missing[:5])}",
            }
        return {
            'action': 'UPDATE_TEST',
            'missing_elements': [],
            'guidance': 'Update existing test cases to validate the new story behaviour',
        }

    if ftype == 'Object Repository':
        if missing:
            return {
                'action': 'ADD_LOCATORS',
                'missing_elements': [f"'{k}_button' or '{k}_field' selector" for k in missing[:4]],
                'guidance': f"Add CSS / XPath selectors for: {', '.join(missing[:5])}",
            }
        return {
            'action': 'REVIEW_LOCATORS',
            'missing_elements': [],
            'guidance': 'Review existing selectors — some may need renaming or additions',
        }

    return {
        'action': 'REVIEW',
        'missing_elements': [],
        'guidance': 'Review file for compatibility with the new story',
    }


# ── Suggestion generators ─────────────────────────────────────────────────────

def _suggest_new_tcs(story_kws: List[str], existing: List[Dict]) -> List[Dict]:
    existing_text = ' '.join(
        f"{tc['title']} {tc['steps']} {tc['expected']}" for tc in existing
    ).lower()

    uncovered = [k for k in story_kws if k not in existing_text]
    if not uncovered:
        return []

    suggestions = []
    next_num = len(existing) + 1
    for i in range(0, min(len(uncovered), 9), 3):
        batch = uncovered[i:i + 3]
        title_part = ' and '.join(batch[:2])
        suggestions.append({
            'suggested_tc_id': f"TC_NEW_{next_num:03d}",
            'title':           f"Verify {title_part} functionality",
            'suggested_steps': (
                f"1. Navigate to the relevant page\n"
                f"2. Perform action related to {batch[0]}\n"
                f"3. Verify {', '.join(batch[1:])} behaviour"
            ),
            'expected_result': (
                f"System correctly handles {', '.join(batch)} per story requirements"
            ),
            'reason': (
                f"Story mentions '{', '.join(batch)}' — not covered by any existing test case"
            ),
        })
        next_num += 1
    return suggestions


def _suggest_new_scripts(story_kws: List[str], fw_files: List[Dict]) -> List[Dict]:
    page_names = {f['file_name'].lower() for f in fw_files if f['file_type'] == 'Page Object Model'}
    test_names = {f['file_name'].lower() for f in fw_files if f['file_type'] == 'Test Script'}

    suggestions, seen = [], set()
    for kw in story_kws[:6]:
        has_page = any(kw in n for n in page_names)
        has_test = any(kw in n for n in test_names)

        if not has_page:
            name = f"{kw.capitalize()}Page.js"
            if name not in seen:
                seen.add(name)
                suggestions.append({
                    'file_type':      'Page Object Model',
                    'suggested_file': name,
                    'reason':         f"No page object found for '{kw}' feature mentioned in story",
                    'template_hint':  f"Create a page class with locators and methods for {kw} functionality",
                })

        if not has_test:
            name = f"{kw}.spec.js"
            if name not in seen:
                seen.add(name)
                suggestions.append({
                    'file_type':      'Test Script',
                    'suggested_file': name,
                    'reason':         f"No test spec found for '{kw}' feature mentioned in story",
                    'template_hint':  f"Create a test spec with test cases for {kw} functionality",
                })

    return suggestions[:6]


# ── Main entry point ──────────────────────────────────────────────────────────

def analyze(story_file_path: str, testcases_folder: str, framework_path: str) -> Dict[str, Any]:
    story_text = load_user_story(story_file_path)
    story_kws  = _extract_keywords(story_text)

    test_cases = load_test_cases(testcases_folder)
    fw_files   = load_framework_files(framework_path)

    print(f"[analyzer] Story keywords: {story_kws[:10]}")
    print(f"[analyzer] Test cases loaded: {len(test_cases)}")
    print(f"[analyzer] Framework files loaded: {len(fw_files)}")

    # ── Analyse manual test cases ─────────────────────────────────────────────
    impacted_tcs: List[Dict] = []
    if test_cases:
        tc_texts = [f"{tc['title']} {tc['steps']} {tc['expected']}" for tc in test_cases]
        tc_scores = _batch_similarity(story_text, tc_texts)
        for tc, score in zip(test_cases, tc_scores):
            level = _classify(score)
            if level:
                impacted_tcs.append({
                    **tc,
                    'impact':            level,
                    'similarity_score':  round(score, 3),
                    'update_suggestion': _tc_update_suggestion(story_kws, tc),
                })

    # ── Analyse framework files ───────────────────────────────────────────────
    impacted_fw: List[Dict] = []
    if fw_files:
        fw_texts  = [fw['content'][:2500] for fw in fw_files]
        fw_scores = _batch_similarity(story_text, fw_texts)
        for fw, score in zip(fw_files, fw_scores):
            level = _classify(score)
            if level:
                guidance = _framework_guidance(fw['file_type'], fw['content'], story_kws)
                impacted_fw.append({
                    'file_name':        fw['file_name'],
                    'file_path':        fw['rel_path'],
                    'file_type':        fw['file_type'],
                    'impact':           level,
                    'similarity_score': round(score, 3),
                    **guidance,
                })

    # Sort HIGH before MEDIUM, then by descending score
    _order = {'HIGH': 0, 'MEDIUM': 1}
    impacted_tcs.sort(key=lambda x: (_order.get(x['impact'], 2), -x['similarity_score']))
    impacted_fw.sort( key=lambda x: (_order.get(x['impact'], 2), -x['similarity_score']))

    new_tcs     = _suggest_new_tcs(story_kws, test_cases)
    new_scripts = _suggest_new_scripts(story_kws, fw_files)

    return {
        'story_file':     pathlib.Path(story_file_path).name,
        'story_text':     story_text,
        'story_keywords': story_kws,
        'summary': {
            'total_tcs_scanned':      len(test_cases),
            'impacted_tcs_count':     len(impacted_tcs),
            'high_tcs':               sum(1 for t in impacted_tcs if t['impact'] == 'HIGH'),
            'total_fw_files_scanned': len(fw_files),
            'impacted_fw_count':      len(impacted_fw),
            'high_fw':                sum(1 for f in impacted_fw if f['impact'] == 'HIGH'),
            'new_tcs_suggested':      len(new_tcs),
            'new_scripts_suggested':  len(new_scripts),
        },
        'impacted_test_cases':      impacted_tcs,
        'impacted_framework_files': impacted_fw,
        'new_test_cases_required':  new_tcs,
        'new_scripts_required':     new_scripts,
    }
