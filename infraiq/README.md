# InfraIQ

InfraIQ is a Retrieval-Augmented Generation (RAG) assistant for industrial documents.
You upload PDF/DOCX files, the backend chunks and embeds the text, stores vectors in ChromaDB, and answers questions using Groq with source citations.

## Tech Stack

- Frontend: React + Tailwind + Vite
- Backend: Node.js + Express
- Vector DB: ChromaDB (`http://localhost:8000`)
- Embeddings: `@xenova/transformers` (`Xenova/all-MiniLM-L6-v2`, local)
- LLM: Groq (`GROQ_MODEL`, default: `llama-3.3-70b-versatile`)
- Parsing: `pdf-parse`, `mammoth`

## Project Structure

```text
infraiq/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatBox.jsx
│   │   │   ├── UploadPanel.jsx
│   │   │   └── CitationCard.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── routes/
│   │   ├── upload.js
│   │   └── chat.js
│   ├── services/
│   │   ├── parser.js
│   │   ├── chunker.js
│   │   ├── embedder.js
│   │   ├── chromaClient.js
│   │   └── groq.js
│   ├── .env
│   ├── index.js
│   └── package.json
└── GUIDE.md
```

## Prerequisites

- Node.js 18+
- npm
- ChromaDB server running locally on `http://localhost:8000`
- Groq API key

## Environment

Set in `backend/.env`:

```env
GROQ_API_KEY=your_key_here
GROQ_MODEL=llama-3.3-70b-versatile
PORT=5000
CHROMA_URL=http://localhost:8000
```

## Run Locally

### 1) Start ChromaDB (No Docker)

Install Chroma:

```bash
python3 -m pip install --upgrade chromadb
```

Start Chroma server:

```bash
chroma run --host localhost --port 8000 --path ./chroma-data
```

If `chroma` command is not found:

```bash
python3 -m chromadb.cli.cli run --host localhost --port 8000 --path ./chroma-data
```

Then verify:

```bash
curl http://localhost:8000/api/v1/heartbeat
```

You should get JSON, not HTML.  
If you get HTML, you are hitting a different service on that port.

### 2) Install + run backend

```bash
cd backend
npm install
npm run dev
```

Backend starts on `http://localhost:5000`.

### 3) Install + run frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend starts on `http://localhost:5173` and proxies `/api` to backend.

## API Endpoints

- `GET /api/health`
  - Basic health check.

- `POST /api/upload`
  - `multipart/form-data` with field name `file`.
  - Accepts `.pdf` and `.docx`.
  - Parses text, chunks (500 words with 50 overlap), embeds, stores in Chroma.

- `POST /api/chat`
  - JSON body: `{ "question": "..." }`
  - Embeds query, retrieves top 5 chunks, sends context to Groq, returns answer + sources.

- `GET /api/upload/documents`
  - Returns in-memory list of uploaded docs for current server session.

## Notes

- This is intentionally local/dev friendly, not production hardened.
- Embeddings are generated locally (no embedding API dependency).
- If no relevant context is found, assistant returns:
  - `Not available in uploaded documents.`

## Build

Frontend production build:

```bash
cd frontend
npm run build
```

## License

MIT (or your preferred license).
