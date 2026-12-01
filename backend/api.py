import json
import os
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import urlopen

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# there was an error here: the import line was from search import search_people, MAX_RESULTS -> search.py does not exist
from bm25_final import search_people
from paper_url import get_papers_by_person
from projects import get_projects_by_person
from courses import get_courses_by_person
from persons import get_person_data

MAX_RESULTS = 20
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


# ---------- ROOT ----------

@app.get("/")
def root():
    return {
        "message": "Expert Search API is running",
        "search_endpoint": "/search?q=machine%20learning&limit=10",
        "semantic_search_endpoint": "/semanticSearch?q=machine%20learning&limit=10",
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
