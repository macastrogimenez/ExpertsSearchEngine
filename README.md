# ExpertsSearchEngine

## 1. Backend: Python Backend and Whoosh BM25 engine

Build and run docker container

```Bash
docker build -t experts-backend ./backend
docker run --rm --name experts-backend -p 127.0.0.1:8000:8000 experts-backend
```

### Build Whoosh index

After running the above-mentioned commands this runs builds the Whoosh index locally in the
already running container.

```Bash
docker exec experts-backend python /app/search.py
```

### Semantic search through the Python API

With the Java semantic search service running, start or rebuild the Python API with
`docker compose up -d --build backend`. The frontend can call
`GET /semanticSearch?q=machine%20learning&limit=10` on port 8000, the same
backend it uses for BM25. The limit defaults to 10 and accepts 1–100. The
response contains `query` and the ranked `experts` list.

The Python API uses `SEMANTIC_SEARCH_URL` as the Java service base URL.
It defaults to `http://localhost:8080` when run locally. The root Compose
file defaults to `http://embedding-processor:8080` on the shared Docker
network. The Java service must use a Milvus collection with indexed documents
to return experts.

If you indexed the checked-in exports using [section 2.2.3](#223-evaluating-weights-with-the-checked-in-exports),
point the Python API at that search instance. If another container already
uses host port 8000, stop it before starting this backend.

```bash
SEMANTIC_SEARCH_URL=http://experts-export-search:8080 docker compose up -d --build backend
curl --get 'http://localhost:8000/semanticSearch' \
  --data-urlencode 'q=machine learning' \
  --data-urlencode 'limit=3'
```

## 2. Backend: Semantic Search Engine (and document-to-embedding service)

This Java application has two functions:

- Pulling relevant data, generating documents, vectorising them and storing them in Milvus.
- Serving as a Semantic Search Engine to the Python Backend.

### 2.1 Generating vector database

The processor is a batch job that reads PostgreSQL documents, generates embeddings
with Ollama, writes them to Milvus, and exits. Its Dockerfile builds the Gradle
application with Java 21 and copies the application and dependencies into a Java
21 runtime image. Integration tests are not run during the image build.

Run these commands from the repository root. First load the PostgreSQL settings
(`DB_HOST`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`) from your local `env.sh`. 
The script and `.env` files are excluded from the image build context.
For further information on how to load the `env.sh` file, check the following [Notion page](https://app.notion.com/p/Embedding-processor-3f9863b9ac2e80eb8c56e037aa1dac32?source=copy_link#3f9863b9ac2e809ea85cfd0d9c501171)

```Bash
set -a
source embeddingProcessor/env.sh
set +a

docker compose build embedding-processor
docker compose -f milvus/docker-compose.yml up -d --wait
docker compose up -d ollama
docker compose exec ollama ollama pull nomic-embed-text
docker compose run --rm --build embedding-processor embeddingGen
```

### 2.2 Running semantic search engine

```Bash
set -a
source embeddingProcessor/env.sh
set +a

docker compose -f milvus/docker-compose.yml up -d --wait

docker compose up -d ollama
docker compose exec ollama ollama pull nomic-embed-text

docker compose up -d --build embedding-processor
```

Milvus runs in its existing separate Compose stack. On Docker Desktop, the
processor uses `http://host.docker.internal:19530` to reach Milvus through its
published port. Override `MILVUS_URL` and `MILVUS_TOKEN` if using another server.
Inside the processor container, `localhost` refers to the processor itself. If
PostgreSQL runs on your Mac, set `DB_HOST=host.docker.internal` before running it.

#### 2.2.1 Semantic Search API: Documentation

The app listens on port 8080 and exposes document and expert search endpoints.

##### GET /semanticDocumentSearch

Which takes two parameters:

- (String) query: user query.
- (int) K: number of results to be returned.
  
##### GET /semanticSearchFiltered

Which takes two parameters:

- (String) query: user query.
- (String) filter: valid values are either 'paper', 'project' or 'course'

The endpoint retrieves up to 47 papers, 5 projects, or 13 courses, using the
85th percentile of the document count per expert from KAN-117.

##### GET /semanticSearch

Pass `query` and optionally `limit` (default 10, range 1–100). The endpoint
retrieves the same document types and limits as filtered search. It sums the
cosine scores of each expert's distinct matched documents with weights of
**2 for papers, 3 for projects, and 1 for courses**. The response contains the
query and a ranked `experts` list with up to three supporting documents per expert.
Compose supplies the person export for name lookup. A contributor absent from
the export has a null name.

`/semanticExpertSearch` also serves the ranked expert response.

##### Document search response

Responses are a List of VectorSearchResult, which have the following structure:

```Java
public record VectorSearchResult(
        String documentType,
        String documentId,
        String title,
        String snippet,
        List<String> contributors,
        float score
) {}
```

#### 2.2.2 Testing semantic search

Run this test from any terminal to check the semantic search is running:

```Bash
curl --get 'http://localhost:8080/semanticDocumentSearch' \
  --data-urlencode 'query=machine learning in agriculture' \
  --data-urlencode 'K=5'
```

```Bash
curl --get 'http://localhost:8080/semanticSearchFiltered' \
  --data-urlencode 'query=ai in agriculture' \
  --data-urlencode 'filter=paper'
```

```bash
curl --get 'http://localhost:8080/semanticSearch' \
  --data-urlencode 'query=Experts in machine learning and robotics'
```

#### 2.2.3 Evaluating weights with the checked-in exports

With the local Milvus and Ollama services running and `nomic-embed-text`
installed, start a separate search instance and index the exports.

```bash
docker compose run -d --build --name experts-export-search \
  -p 127.0.0.1:8081:8080 -e MILVUS_COLLECTION=academic_documents_exports \
  embedding-processor search
python3 testing/index_semantic_exports.py
python3 testing/evaluate_semantic_weights.py --url http://localhost:8081 \
  --output testing/semantic_weight_results_exports
```

The import uses the mapped Pure paper and project CSVs and the LearnIT course
CSV. It includes papers and projects with a contributor UUID in the person
export and courses with a teacher name that uniquely matches a person. The
results measure performance on this export corpus.

### 2.4 Starting and testing the embedding model (NOT NEEDED if you already run steps 2.1 and 2.2)

IMPORTANT: This is only add-on information to understand the model that is processing the text into embeddings, however,
it is NOT NECESSARY to run this separately, since the service will be initiated together with the rest of the containers 
and services that form part of the Semantic Search Engine.

This model turned our search documents into vectors, but it will also vectorise the user query.

The commands below mount the Ollama image and download the model into the running container:

```Bash
docker compose up -d ollama
docker compose exec ollama ollama pull nomic-embed-text
```

Run this test from any terminal to check the embedding model is running:

```Bash
curl http://localhost:11434/api/embed \
  -H "Content-Type: application/json" \
  -d '{
    "model": "nomic-embed-text",
    "input": "search_query: machine learning"
  }'
```

## Local LLM - Necessary for chat and RAG pipeline

### install Ollama and pull qwen
In your Mac terminal:

```bash
ollama pull qwen3.5:9b
```

Ollama normally starts its HTTP server automatically when its desktop application is running. If you are running Ollama manually instead, start it with:

```bash
OLLAMA_HOST=127.0.0.1:8081 ollama serve
```

To test it interactively:

```bash
ollama run qwen3.5:9b
```

Run the following example query:

```bash
curl -X POST http://localhost:8081/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "model": "qwen3.5:9b",
    "messages": [
      {
        "role": "user",
        "content": "What is Retrieval-Augmented Generation?"
      }
    ],
    "stream": false
  }'
```

By default, the endpoint is:
http://localhost:8081/api/chat
