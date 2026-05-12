"""
search.py
---------
Semantic search over the indexed test framework using ChromaDB.
Converts a query to an embedding and retrieves the most relevant files.
"""

import os
import chromadb
from dotenv import load_dotenv
from openai import AzureOpenAI

load_dotenv()

client = AzureOpenAI(
    azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),
    api_key=os.getenv("AZURE_OPENAI_API_KEY"),
    api_version=os.getenv("AZURE_OPENAI_API_VERSION", "2024-02-01"),
)
EMBED_MODEL = os.getenv("AZURE_EMBEDDING_DEPLOYMENT", "")
CHROMA_PATH = os.getenv("CHROMA_DB_PATH", "./chroma_db")
COLLECTION_NAME = "test_framework"

chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)


def get_embedding(text: str) -> list[float]:
    if EMBED_MODEL:
        resp = client.embeddings.create(input=text, model=EMBED_MODEL)
        return resp.data[0].embedding
    else:
        from sentence_transformers import SentenceTransformer
        model = SentenceTransformer("all-MiniLM-L6-v2")
        return model.encode(text).tolist()


def semantic_search(query: str, top_k: int = 15) -> list[dict]:
    """
    Search ChromaDB for files most relevant to the query.
    Returns a list of dicts with file metadata + similarity score.
    """
    collection = chroma_client.get_collection(COLLECTION_NAME)
    embedding = get_embedding(query)

    results = collection.query(
        query_embeddings=[embedding],
        n_results=min(top_k, collection.count()),
        include=["documents", "metadatas", "distances"],
    )

    hits = []
    for i in range(len(results["ids"][0])):
        distance = results["distances"][0][i]
        similarity = round(1 - distance, 4)  # cosine: 1=identical, 0=unrelated

        hits.append({
            "file_name":   results["metadatas"][0][i]["file_name"],
            "file_path":   results["metadatas"][0][i]["file_path"],
            "file_type":   results["metadatas"][0][i]["file_type"],
            "raw_snippet": results["metadatas"][0][i].get("raw_snippet", ""),
            "summary":     results["documents"][0][i],
            "similarity":  similarity,
        })

    # Sort by similarity descending
    hits.sort(key=lambda x: x["similarity"], reverse=True)
    return hits


def get_all_indexed_files() -> list[dict]:
    """Return all files in the index — useful for full coverage check."""
    collection = chroma_client.get_collection(COLLECTION_NAME)
    results = collection.get(include=["documents", "metadatas"])
    files = []
    for i in range(len(results["ids"])):
        files.append({
            "file_name": results["metadatas"][i]["file_name"],
            "file_path": results["metadatas"][i]["file_path"],
            "file_type": results["metadatas"][i]["file_type"],
            "summary":   results["documents"][i],
        })
    return files
