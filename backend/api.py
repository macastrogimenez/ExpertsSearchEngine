import asyncio
import json
import os
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import urlopen
import asyncio

import requests
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator

# there was an error here: the import line was from search import search_people, MAX_RESULTS -> search.py does not exist
from bm25_final import search_people
from chat import SearchServiceError, ask_qwen
from paper_url import get_papers_by_person
from projects import get_projects_by_person
from courses import get_courses_by_person
from persons import get_person_data

MAX_RESULTS = 40
SEMANTIC_SEARCH_URL = os.getenv("SEMANTIC_SEARCH_URL", "http://localhost:8080").rstrip("/")


app = FastAPI(
    title="Expert Search API",
    version="1.0.0",
    description="API for BM25 and semantic expert retrieval",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Change this in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- REQUEST MODEL ----------

class FileURLsRequest(BaseModel):
    papers: list[str]


class ChatRequest(BaseModel):
    query: str

    @field_validator("query")
    @classmethod
    def validate_query(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("query must not be empty")
        return value


# ---------- ROOT ----------

@app.get("/")
def root():
    return {
        "message": "Expert Search API is running",
        "search_endpoint": "/search?q=machine%20learning&limit=10",
        "semantic_search_endpoint": "/semanticSearch?q=machine%20learning&limit=10",
        "chat_endpoint": "/chat",
        "max_limit": MAX_RESULTS,
    }


# ---------- SEARCH ----------

@app.get("/search")
def search(
    q: str = Query(
        ...,
        min_length=1,
        description="Search query"
    ),
    limit: int = Query(
        10,
        ge=1,
        le=MAX_RESULTS,
        description="Maximum number of results"
    ),
):
    return search_people(q, limit=limit)


# ---------- CHAT ----------

@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        # Keep FastAPI's synchronous workers available for the tool's /search calls.
        answer = await asyncio.to_thread(ask_qwen, request.query)
    except SearchServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code, detail=str(exc)
        ) from exc
    except requests.exceptions.Timeout as exc:
        raise HTTPException(status_code=504, detail="Qwen request timed out") from exc
    except requests.exceptions.RequestException as exc:
        raise HTTPException(
            status_code=502,
            detail="Qwen request failed. Check the host Ollama service and QWEN_OLLAMA_URL.",
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return {"query": request.query, "answer": answer}


@app.get("/semanticSearch")
def semantic_search(
    q: str = Query(..., min_length=1, description="Search query"),
    limit: int = Query(10, ge=1, le=100, description="Maximum number of experts"),
):
    if not q.strip():
        raise HTTPException(status_code=422, detail="Search query cannot be blank")

    params = urlencode({"query": q, "limit": limit})
    try:
        with urlopen(f"{SEMANTIC_SEARCH_URL}/semanticSearch?{params}", timeout=60) as response:
            return json.load(response)
    except (OSError, ValueError) as exc:
        if isinstance(exc, TimeoutError) or (
            isinstance(exc, URLError) and isinstance(exc.reason, TimeoutError)
        ):
            raise HTTPException(status_code=504, detail="Semantic search timed out") from exc
        raise HTTPException(status_code=502, detail="Semantic search service failed") from exc


# ---------- CHAT ----------

@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        # Keep synchronous workers available for Qwen's requests to /search.
        answer = await asyncio.to_thread(ask_qwen, request.query)
    except SearchServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except requests.exceptions.Timeout as exc:
        raise HTTPException(status_code=504, detail="Qwen request timed out") from exc
    except requests.exceptions.RequestException as exc:
        raise HTTPException(
            status_code=502,
            detail="Qwen request failed. Check the host Ollama service and QWEN_OLLAMA_URL.",
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return {"query": request.query, "answer": answer}


# ---------- PAPER DATA ----------

@app.get("/papersByPerson")
def papers_by_person(person_uuid: str):
    return {
        "person_uuid": person_uuid,
        "papers": get_papers_by_person(person_uuid),
    }


# ---------- PROJECT DATA ----------

@app.get("/projectsByPerson")
def projects_by_person(person_uuid: str):
    return {
        "person_uuid": person_uuid,
        "projects": get_projects_by_person(person_uuid),
    }


# ---------- COURSE DATA ----------

@app.get("/coursesByPerson")
def courses_by_person(person_uuid: str):
    return {
        "person_uuid": person_uuid,
        "courses": get_courses_by_person(person_uuid),
    }


# ---------- PERSON DATA ----------

@app.get("/person")
def person_data(person_uuid: str):
    return {
        "person_uuid": person_uuid,
        "data": get_person_data(person_uuid),
    }
