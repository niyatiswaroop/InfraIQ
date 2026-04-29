# InfraIQ Guide

This guide explains how InfraIQ works end-to-end: upload flow, retrieval flow, major modules, and runtime behavior.

## 1) System Overview

InfraIQ follows a standard RAG pipeline:

1. Parse uploaded industrial documents.
2. Split text into overlapping chunks.
3. Convert chunks to vector embeddings.
4. Store vectors + metadata in ChromaDB.
5. At question time, retrieve similar chunks.
6. Send retrieved context to Groq.
7. Return grounded answer with citations.

### High-Level Architecture Diagram

```mermaid
flowchart LR
    U[User] --> F[Frontend React App]
    F -->|POST /api/upload| B[Backend Express API]
    F -->|POST /api/chat| B
    B --> P[Parser Service]
    B --> C[Chunker Service]
    B --> E[Embedder Xenova MiniLM]
    E --> V[(ChromaDB)]
    B --> G[Groq LLM llama3-70b-8192]
    V --> B
    G --> B
    B --> F
    F --> U
```

## 2) Component Breakdown

## Frontend (`frontend/`)

- `src/App.jsx`
  - Main layout and page shell.
  - Holds global UI state:
    - `uploadedDocs`
    - `messages`
    - `toast`

- `src/components/UploadPanel.jsx`
  - Handles file upload (select + drag/drop).
  - Sends `multipart/form-data` to `/api/upload`.
  - Tracks upload progress state and document list.

- `src/components/ChatBox.jsx`
  - Handles prompt input and chat timeline.
  - Sends question payload to `/api/chat`.
  - Renders markdown answer and citation cards.

- `src/components/CitationCard.jsx`
  - Displays source metadata:
    - filename
    - page
    - chunk preview

- `vite.config.js`
  - Dev proxy for `/api` → `http://localhost:5000`.

## Backend (`backend/`)

- `index.js`
  - Express bootstrap.
  - Registers routes and middleware.

- `routes/upload.js`
  - Receives files via `multer` (memory storage).
  - Calls parser and chunk/embed/store services.

- `routes/chat.js`
  - Embeds user question.
  - Queries Chroma top matches.
  - Calls Groq with retrieved context.

- `services/parser.js`
  - PDF parsing via `pdf-parse`.
  - DOCX parsing via `mammoth`.

- `services/chunker.js`
  - Chunking strategy: 500 words, 50-word overlap.

- `services/embedder.js`
  - Loads Xenova feature extraction pipeline once.
  - Generates normalized mean-pooled vectors.

- `services/chromaClient.js`
  - Creates/reuses Chroma collection `infraiq_knowledge`.

- `services/groq.js`
  - Sends context + question to Groq chat completions endpoint.
  - Uses required system prompt constraints.

## 3) Upload Flow (Detailed)

When a document is uploaded:

1. Frontend sends `POST /api/upload` with form field `file`.
2. Backend validates file presence/type.
3. Parser extracts raw text:
   - PDF: text from `pdf-parse` output
   - DOCX: text from `mammoth.extractRawText`
4. Chunker splits each page/body text into overlapping chunks.
5. Embedder converts each chunk into a vector.
6. Chroma `add()` stores:
   - `ids`: UUID per chunk
   - `documents`: chunk text
   - `metadatas`: `{ filename, page }`
   - `embeddings`: vector arrays
7. API returns success response with stored chunk count.

### Upload Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    participant UI as Frontend (UploadPanel)
    participant API as Backend /api/upload
    participant Parser as parser.js
    participant Chunker as chunker.js
    participant Embedder as embedder.js
    participant Chroma as ChromaDB

    UI->>API: multipart/form-data (file)
    API->>Parser: parseFile(file)
    Parser-->>API: parsed pages/text
    API->>Chunker: chunkText(text, 500, 50)
    Chunker-->>API: chunks[]
    API->>Embedder: embedMany(chunks)
    Embedder-->>API: vectors[]
    API->>Chroma: add(ids, documents, metadatas, embeddings)
    Chroma-->>API: ok
    API-->>UI: success + chunksStored
```

## 4) Chat Flow (Detailed)

When a user asks a question:

1. Frontend sends `POST /api/chat` with `{ question }`.
2. Backend embeds the question.
3. Chroma similarity search returns top 5 nearest chunks.
4. Backend builds context string with source labels:
   - `[Source 1] ...`
   - `[Source 2] ...`
5. Groq receives:
   - system prompt with strict grounding rules
   - user prompt containing context + question
6. Groq returns the answer.
7. Backend returns:
   - `answer`
   - `sources` array with filename/page/chunk text
8. Frontend renders answer markdown + citation cards.

### Chat Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    participant UI as Frontend (ChatBox)
    participant API as Backend /api/chat
    participant Embedder as embedder.js
    participant Chroma as ChromaDB
    participant Groq as Groq API

    UI->>API: POST /api/chat { question }
    API->>Embedder: embedText(question)
    Embedder-->>API: queryVector
    API->>Chroma: query(topK=5)
    Chroma-->>API: docs + metadatas
    API->>Groq: system prompt + contexts + question
    Groq-->>API: grounded answer
    API-->>UI: { answer, sources[] }
```

## 5) Grounding and Safety Behavior

The system prompt enforces:

- Answer only from provided context.
- Cite sources as `[Source n]`.
- If context is missing:
  - `Not available in uploaded documents.`
- For safety questions, append:
  - `⚠️ Contact your safety officer.`

## 6) Data and State Notes

- Vector storage is persistent in ChromaDB.
- Uploaded doc list in UI is client-side state.
- `GET /api/upload/documents` currently returns in-memory server session data.
- Restarting backend resets that in-memory list (vectors remain in Chroma unless cleared externally).

## 7) Local Development Lifecycle

Typical loop:

1. Start Chroma server.
2. Run backend (`npm run dev`).
3. Run frontend (`npm run dev`).
4. Upload docs.
5. Ask domain-specific questions.
6. Verify citation relevance.

## 8) Troubleshooting

- **Groq 401 / invalid key**
  - Check `GROQ_API_KEY` in `backend/.env`.

- **Cannot connect to Chroma**
  - Confirm Chroma is running on `http://localhost:8000`.

- **No answer from docs**
  - Ensure documents were uploaded successfully.
  - Ask narrower questions with terminology from the docs.

- **Upload fails for format**
  - Only `.pdf` and `.docx` are supported.

- **Slow first request**
  - Expected: Xenova model load happens on first embedding call.

## 9) Extension Ideas

- Add streaming chat responses.
- Add per-document filters at query time.
- Add collection reset endpoint for dev/testing.
- Add citation highlighting and scroll-to-source UX.
- Add conversation persistence in local storage or DB.
