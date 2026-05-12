"""
main.py
-------
FastAPI server for the Impact Based Testing Analyzer.
No cloud dependencies — fully local using sentence-transformers.

Endpoints:
  GET  /              health check
  GET  /userstories   list .txt / .md files in the userstory/ folder
  POST /analyse       run impact analysis for a selected story file
"""

import os
import pathlib
import sys

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.analyzer import analyze

USERSTORY_FOLDER = os.getenv("USERSTORY_FOLDER", "./userstory")
TESTCASES_FOLDER = os.getenv("TESTCASES_FOLDER", "./testcases")
FRAMEWORK_PATH   = os.getenv("FRAMEWORK_PATH",   "./sample_framework")

app = FastAPI(
    title="Impact Based Testing Analyzer",
    description="Local impact analysis — no cloud required",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyseRequest(BaseModel):
    story_file: str


@app.get("/")
def root():
    return {
        "status":  "running",
        "version": "2.0.0",
        "mode":    "local — no cloud dependencies",
    }


@app.get("/userstories")
def list_user_stories():
    """Return all .txt and .md files found in the userstory/ folder."""
    folder = pathlib.Path(USERSTORY_FOLDER)
    if not folder.exists():
        return {"stories": []}
    stories = sorted(
        [f.name for f in folder.glob("*.txt")] +
        [f.name for f in folder.glob("*.md")]
    )
    return {"stories": stories}


@app.post("/analyse")
def analyse_story(req: AnalyseRequest):
    """
    Run full impact analysis for the given story file.
    Returns impacted test cases, impacted framework files,
    new test cases required, and new scripts required.
    """
    story_path = pathlib.Path(USERSTORY_FOLDER) / req.story_file
    if not story_path.exists():
        raise HTTPException(
            status_code=404,
            detail=f"Story file '{req.story_file}' not found in {USERSTORY_FOLDER}",
        )
    try:
        return analyze(str(story_path), TESTCASES_FOLDER, FRAMEWORK_PATH)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8001, reload=True)
