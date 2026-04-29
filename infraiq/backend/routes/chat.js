import { Router } from "express";
import { embedText } from "../services/embedder.js";
import { getCollection } from "../services/chromaClient.js";
import { askGroq } from "../services/groq.js";

const router = Router();
function getUniqueSources(documents, metadatas) {
  const seen = new Set();
  const unique = [];

  for (let index = 0; index < documents.length; index += 1) {
    const text = documents[index];
    const md = metadatas[index] || {};
    const key = `${md.filename || "Unknown"}|${md.page || "N/A"}|${text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push({ text, metadata: md });
  }

  return unique;
}

router.post("/", async (req, res) => {
  try {
    const { question, filename, history } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ error: "Question is required." });
    }

    // Cap history to last 6 messages to avoid token limits
    const recentHistory = Array.isArray(history) ? history.slice(-6) : [];

    const collection = await getCollection();
    const queryEmbedding = await embedText(question);

    const queryOptions = {
      queryEmbeddings: [queryEmbedding],
      nResults: 8,
      include: ["documents", "metadatas"],
    };

    // If a filename is provided, scope results to that document only
    if (filename && typeof filename === "string" && filename.trim()) {
      queryOptions.where = { filename: filename.trim() };
    }

    const results = await collection.query(queryOptions);

    const documents = results?.documents?.[0] || [];
    const metadatas = results?.metadatas?.[0] || [];
    const uniqueSources = getUniqueSources(documents, metadatas).slice(0, 5);

    if (uniqueSources.length === 0) {
      return res.json({
        answer: "Not available in uploaded documents.",
        sources: []
      });
    }

    const contexts = uniqueSources.map((source) => {
      return `Filename: ${source.metadata.filename || "Unknown"} | Page: ${source.metadata.page || "N/A"}\n${source.text}`;
    });

    const answer = await askGroq(question, contexts, recentHistory);

    const sources = uniqueSources.map((source) => ({
      filename: source.metadata.filename || "Unknown",
      page: source.metadata.page || "N/A",
      text: source.text
    }));

    return res.json({ answer, sources });
  } catch (error) {
    console.error("Chat failed:", error);
    return res.status(500).json({ error: error.message || "Chat failed." });
  }
});

export default router;
