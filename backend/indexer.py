"""
indexer.py
----------
Reads all test framework files (POM, test scripts, locators, utils),
generates AI summaries using Azure OpenAI, and stores as vector embeddings
in ChromaDB for semantic search.

Run once before using the agent:
    python indexer.py
"""

import os
import json
import time
import chromadb
from pathlib import Path
from dotenv import load_dotenv
from openai import AzureOpenAI

load_dotenv()

# ── Azure OpenAI client ──────────────────────────────────────────────────────
client = AzureOpenAI(
    azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),
    api_key=os.getenv("AZURE_OPENAI_API_KEY"),
    api_version=os.getenv("AZURE_OPENAI_API_VERSION", "2024-02-01"),
)
DEPLOYMENT  = os.getenv("AZURE_OPENAI_DEPLOYMENT")
EMBED_MODEL = os.getenv("AZURE_EMBEDDING_DEPLOYMENT", "")

# ── ChromaDB setup ────────────────────────────────────────────────────────────
CHROMA_PATH    = os.getenv("CHROMA_DB_PATH", "./chroma_db")
FRAMEWORK_PATH = os.getenv("FRAMEWORK_PATH", "./sample_framework")
COLLECTION_NAME = "test_framework"

chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)

# ── File type labels ──────────────────────────────────────────────────────────
FILE_TYPE_MAP = {
    "pages":   "POM File (Page Object Model)",
    "tests":   "Test Script (Playwright/Selenium spec)",
    "objects": "Object Repository (Locators/Selectors)",
    "utils":   "Utility / Helper Module",
    "data":    "Test Data File",
}


def get_file_type(file_path: Path) -> str:
    for folder, label in FILE_TYPE_MAP.items():
        if folder in file_path.parts:
            return label
    return "General Framework File"


def summarize_file(file_path: Path, content: str) -> str:
    """Call Azure OpenAI to generate a rich summary of a test framework file."""
    file_type = get_file_type(file_path)

    prompt = f"""You are an expert QA automation engineer analysing a test framework file.

File: {file_path.name}
Type: {file_type}
Content:
{content[:4000]}

Generate a detailed technical summary (150-200 words) covering:
1. What page / feature / functionality this file covers
2. Key UI elements, locators, or selectors present
3. API endpoints or routes referenced
4. Business flows or test scenarios covered
5. Any dependencies on other framework files
6. Key methods, functions, or test case IDs

Be specific — mention actual element names, locator IDs, and test case identifiers.
Do NOT use bullet points. Write as a single paragraph."""

    response = client.chat.completions.create(
        model=DEPLOYMENT,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=300,
        temperature=0.1,
    )
    return response.choices[0].message.content.strip()


def get_embedding(text: str) -> list[float]:
    """Get vector embedding — Azure if configured, else sentence-transformers fallback."""
    if EMBED_MODEL:
        resp = client.embeddings.create(input=text, model=EMBED_MODEL)
        return resp.data[0].embedding
    else:
        # Local fallback using sentence-transformers
        from sentence_transformers import SentenceTransformer
        model = SentenceTransformer("all-MiniLM-L6-v2")
        return model.encode(text).tolist()


def collect_files(framework_path: str) -> list[Path]:
    """Walk framework directory and collect all relevant files."""
    extensions = {".js", ".ts", ".json", ".py", ".java", ".xml"}
    root = Path(framework_path)
    files = []
    for ext in extensions:
        files.extend(root.rglob(f"*{ext}"))
    return sorted(files)


def index_framework():
    """Main indexing function — reads, summarises, and stores all framework files."""
    print("\n🔍  Impact-Based Testing Agent — Indexer")
    print("=" * 50)

    # Drop and recreate collection for fresh index
    try:
        chroma_client.delete_collection(COLLECTION_NAME)
        print("♻️   Cleared existing index")
    except Exception:
        pass

    collection = chroma_client.create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )

    files = collect_files(FRAMEWORK_PATH)
    print(f"📁  Found {len(files)} files to index\n")

    indexed, failed = 0, 0

    for i, file_path in enumerate(files, 1):
        try:
            content = file_path.read_text(encoding="utf-8", errors="ignore")
            if not content.strip():
                continue

            print(f"[{i}/{len(files)}] Indexing: {file_path.name} ...", end=" ")

            # Generate AI summary
            summary = summarize_file(file_path, content)

            # Combine summary + raw content snippet for richer embedding
            embed_text = f"FILE: {file_path.name}\nTYPE: {get_file_type(file_path)}\n{summary}"

            # Get embedding
            embedding = get_embedding(embed_text)

            # Store in ChromaDB
            collection.add(
                ids=[str(file_path)],
                embeddings=[embedding],
                documents=[summary],
                metadatas=[{
                    "file_name":  file_path.name,
                    "file_path":  str(file_path),
                    "file_type":  get_file_type(file_path),
                    "raw_snippet": content[:2000],  # store first 2000 chars for agent access
                }],
            )

            indexed += 1
            print("✅")
            time.sleep(0.3)  # avoid rate limits

        except Exception as e:
            failed += 1
            print(f"❌  ERROR: {e}")

    print(f"\n{'='*50}")
    print(f"✅  Indexed:  {indexed} files")
    print(f"❌  Failed:   {failed} files")
    print(f"🗄️   Stored in ChromaDB at: {CHROMA_PATH}")
    print(f"\n🚀  Ready! Run the agent with: python main.py")


if __name__ == "__main__":
    index_framework()
