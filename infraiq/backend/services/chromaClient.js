import { ChromaClient } from "chromadb";

const CHROMA_URL = process.env.CHROMA_URL || "http://localhost:8000";
const client = new ChromaClient({ path: CHROMA_URL });
const COLLECTION_NAME = "infraiq_knowledge";

let collectionPromise;
let chromaChecked = false;

async function probeHeartbeat(pathname) {
  try {
    const response = await fetch(`${CHROMA_URL}${pathname}`);
    const contentType = response.headers.get("content-type") || "";

    if (response.ok && contentType.includes("application/json")) {
      return { ok: true, detail: `${pathname} -> HTTP ${response.status}` };
    }

    return { ok: false, detail: `${pathname} -> HTTP ${response.status}` };
  } catch (error) {
    return { ok: false, detail: `${pathname} -> ${error.message}` };
  }
}

async function ensureChromaAvailable() {
  if (chromaChecked) return;

  // Chroma API endpoints differ by version.
  const probes = await Promise.all([
    probeHeartbeat("/api/v2/heartbeat"),
    probeHeartbeat("/api/v1/heartbeat")
  ]);

  const healthy = probes.find((probe) => probe.ok);
  if (healthy) {
    chromaChecked = true;
    return;
  }

  const details = probes.map((probe) => probe.detail).join("; ");
  throw new Error(
    `Cannot connect to ChromaDB at ${CHROMA_URL}. Start Chroma and/or set CHROMA_URL correctly. Probes: ${details}`
  );
}

export async function getCollection() {
  await ensureChromaAvailable();

  if (!collectionPromise) {
    collectionPromise = client.getOrCreateCollection({
      name: COLLECTION_NAME,
      metadata: { purpose: "infraiq-rag" }
    });
  }
  return collectionPromise;
}
