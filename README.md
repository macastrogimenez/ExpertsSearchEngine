# ExpertsSearchEngine

## Development setup

Run the backend services from the repository root on the host. Open `frontend/`
in VS Code's devcontainer for frontend development. Both environments join the
external Docker network `experts-search-dev`; Milvus also joins it from its
separate Compose stack. Docker resolves service names on this network, so
container-to-container requests do not need published host ports.

| Caller | Destination | URL |
| --- | --- | --- |
| Browser | Vite | `http://localhost:5173` with relative `/api/...` requests |
| Vite, in the devcontainer or Compose | Python API | `http://backend:8000` |
| Python API | Java semantic search | `http://embedding-processor:8080` |
| Java, for document and query embeddings | Container Ollama | `http://ollama:11434` |
| Java | Milvus | `http://milvus:19530` |
| Python chat API | Host Ollama with Qwen | `http://host.docker.internal:8081/api/chat` |

The two Ollama services are independent. `OLLAMA_URL` is fixed in Compose for
the embedding processor. Chat uses `QWEN_OLLAMA_URL` and `QWEN_MODEL` instead.
The container Ollama is reachable from the host at `http://localhost:11435`;
host Qwen is reachable from the host at `http://localhost:8081`.

### Start the services from a host terminal

1. Manually create `env.sh` at the repository root using the data on [this Notion page](https://app.notion.com/p/Embedding-processor-3f9863b9ac2e80eb8c56e037aa1dac32?source=copy_link#3f9863b9ac2e809ea85cfd0d9c501171). Load the
   assignments into the same host terminal that will run Compose:

   ```bash
   set -a
   source ./env.sh
   set +a
   ```

   Both Python and Java read `DB_HOST`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`,
   and `DB_SSLMODE` from their process environments. Python reads these directly
   when connecting; there is no `DB_CONFIG` file or built-in database credential.
   `DB_SSLMODE` defaults to `prefer`; the backend also supports `DB_PORT`
   (default `5432`). `set -a` exports the assignments in `env.sh` so Compose can
   pass them into both containers. Compose does not automatically source shell
   scripts. `env.sh` is ignored by Git and is not copied into the service images.
   The frontend devcontainer does not need database credentials. For the shared
   network, leave `SEMANTIC_SEARCH_URL` and `MILVUS_URL` at the defaults above;
   an exported value from an older setup overrides those defaults.

   After creating `env.sh`, source it again and run
   `docker compose up -d --build backend embedding-processor` to apply the values.
   Restarting existing containers alone does not update their environment.

2. Start host Ollama on port 8081, accepting container connections:

   ```bash
   OLLAMA_HOST=0.0.0.0:8081 ollama serve
   ```

   If using the macOS Ollama app, use
   `launchctl setenv OLLAMA_HOST "0.0.0.0:8081"` and restart the app instead.
   Install or select the model on this instance with
   `OLLAMA_HOST=http://localhost:8081 ollama list` and
   `OLLAMA_HOST=http://localhost:8081 ollama pull <your-model-tag>`.
   See the [Ollama server configuration](https://docs.ollama.com/faq#how-do-i-configure-ollama-server).

3. Create the shared network and start the backend stack:

   ```bash
   sh frontend/.devcontainer/initialize-network.sh
   docker compose -f milvus/docker-compose.yml up -d --wait
   docker compose up -d ollama
   docker compose exec ollama ollama pull nomic-embed-text
   docker compose up -d --build backend embedding-processor
   ```

   The network script is idempotent and also runs automatically before VS Code
   creates the devcontainer. Existing Milvus containers must be updated with
   the command above to join the shared network. Existing volumes are retained.
   BM25 needs its final index and semantic search needs indexed documents;
   starting containers alone does not build either index.

4. Open `frontend/` in VS Code and run **Dev Containers: Rebuild and Reopen in
   Container** (or **Rebuild Container** if already inside it). Run `npm run dev`
   in its terminal. The browser uses `/api/search`, `/api/semanticSearch`,
   `/api/chat`, etc.; Vite removes `/api` and forwards the request to the Python
   API. Internal names such as `backend` belong in Vite's `SEARCH_API_TARGET`,
   not in browser JavaScript. See [frontend/README.md](frontend/README.md).

The optional Compose frontend is behind the `frontend` profile so a regular
`docker compose up` does not start a second Vite server. To use it instead of
the devcontainer, stop the devcontainer's Vite server and run
`docker compose --profile frontend up -d front-end`. If it was already running
before adopting profiles, stop it with `docker compose stop front-end` before
starting Vite in VS Code. Only one server should occupy host port 5173.

### Check connectivity

From the devcontainer terminal:

```bash
curl -f http://backend:8000/
curl -f 'http://localhost:5173/api/search?q=machine%20learning&limit=3'
curl -f 'http://localhost:5173/api/semanticSearch?q=machine%20learning&limit=3'
curl -f http://localhost:5173/api/chat \
  -H 'Content-Type: application/json' -d '{"query":"machine learning"}'
```

From the host, inspect attachment with
`docker network inspect experts-search-dev` and test host Qwen with
`curl -f http://localhost:8081/api/tags`. To check the backend-to-Qwen path:

```bash
docker compose exec backend python -c \
  'import os, requests; url = os.environ["QWEN_OLLAMA_URL"].removesuffix("/api/chat") + "/api/tags"; response = requests.get(url, timeout=10); response.raise_for_status(); print(response.text)'
```

When running Vite directly on the host, its default proxy target is
`http://localhost:8000`. For a devcontainer deliberately kept on another network,
override `SEARCH_API_TARGET=http://host.docker.internal:8000` when starting Vite;
this uses the backend's published host port. The shared network is the default.

## 1. Backend: Python Backend and Whoosh BM25 engine

Use the root Compose file so backend networking, environment variables, and
the persistent Whoosh volume match the development setup:

```Bash
docker compose up -d --build backend
```

### Build Whoosh index

Build the baseline first if the volume does not already contain it, then build
the final index. The baseline build requires the database settings above.

```Bash
docker compose exec backend python bm25_baseline.py build
docker compose exec backend python bm25_final.py build
docker compose exec backend python bm25_final.py validate
```

See [backend/README_BM25.md](backend/README_BM25.md) for index paths and details.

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
(`DB_HOST`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`) from the root `env.sh` shared
with the Python.
For further information on how to load the `env.sh` file, check the following [Notion page](https://app.notion.com/p/Embedding-processor-3f9863b9ac2e80eb8c56e037aa1dac32?source=copy_link#3f9863b9ac2e809ea85cfd0d9c501171)

```Bash
bash scripts/generate-embeddings.sh
```

The script loads and exports the root `env.sh` (or uses variables already
exported in the terminal), checks the required database settings, creates the
shared network, and waits for Milvus to become healthy before running the batch.
If Milvus startup fails, it prints the service status and recent Milvus logs
and stops before embedding generation.

An `UnknownHostException: milvus` from the processor can occur when the Milvus
container has exited and therefore has no active DNS address on the shared
network. Check `docker compose -f milvus/docker-compose.yml ps -a` and
`docker compose -f milvus/docker-compose.yml logs --tail 100 standalone` first.
The expected URL is `MILVUS_URL=http://milvus:19530`.

### 2.2 Running semantic search engine

```Bash
set -a
source ./env.sh
set +a

sh frontend/.devcontainer/initialize-network.sh
docker compose -f milvus/docker-compose.yml up -d --wait

docker compose up -d ollama
docker compose exec ollama ollama pull nomic-embed-text

docker compose up -d --build embedding-processor
```

Milvus runs in its separate Compose stack and joins `experts-search-dev` with
the alias `milvus`. The processor uses `http://milvus:19530` over that network.
Override `MILVUS_URL` and `MILVUS_TOKEN` if using another server.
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
  -p 127.0.0.1:8082:8080 -e MILVUS_COLLECTION=academic_documents_exports \
  embedding-processor search
python3 testing/index_semantic_exports.py
python3 testing/evaluate_semantic_weights.py --url http://localhost:8082 \
  --output testing/semantic_weight_results_exports
```

Host port 8082 keeps this evaluation service separate from Qwen on port 8081.
If an old `experts-export-search` container still publishes 8081, stop and
recreate that evaluation container with the command above before starting Qwen.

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
curl http://localhost:11435/api/embed \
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
