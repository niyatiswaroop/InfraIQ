import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { parseFile } from "../services/parser.js";
import { chunkText } from "../services/chunker.js";
import { embedMany } from "../services/embedder.js";
import { getCollection } from "../services/chromaClient.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }
});

const uploadedDocuments = new Map();

router.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded." });
    }

    const pages = await parseFile(req.file);
    const collection = await getCollection();

    const records = [];
    for (const page of pages) {
      const chunks = chunkText(page.text, 500, 50);
      for (const chunk of chunks) {
        records.push({
          id: randomUUID(),
          text: chunk,
          metadata: {
            filename: req.file.originalname,
            page: page.page
          }
        });
      }
    }

    if (records.length === 0) {
      return res.status(400).json({ error: "File has no extractable text." });
    }

    if (records.length > 400) {
      return res.status(400).json({
        error:
          "Document is too large for current local setup (more than 400 chunks). Please upload a smaller file."
      });
    }

    const embeddings = await embedMany(records.map((record) => record.text));

    await collection.add({
      ids: records.map((record) => record.id),
      documents: records.map((record) => record.text),
      metadatas: records.map((record) => record.metadata),
      embeddings
    });

    uploadedDocuments.set(req.file.originalname, {
      filename: req.file.originalname,
      chunksStored: records.length,
      uploadedAt: new Date().toISOString()
    });

    return res.json({
      message: "File processed and stored successfully.",
      filename: req.file.originalname,
      chunksStored: records.length
    });
  } catch (error) {
    console.error("Upload failed:", error);
    return res.status(500).json({ error: error.message || "Upload failed." });
  }
});

router.get("/documents", (_req, res) => {
  return res.json({ documents: Array.from(uploadedDocuments.values()) });
});

router.delete("/document/:filename", async (req, res) => {
  try {
    const { filename } = req.params;
    if (!filename) {
      return res.status(400).json({ error: "Filename is required." });
    }

    const collection = await getCollection();

    // Delete all chunks belonging to this document from ChromaDB
    await collection.delete({ where: { filename } });

    // Remove from the in-memory documents map
    uploadedDocuments.delete(filename);

    return res.json({
      message: `Document "${filename}" deleted successfully.`,
      filename,
    });
  } catch (error) {
    console.error("Delete failed:", error);
    return res
      .status(500)
      .json({ error: error.message || "Delete failed." });
  }
});

export default router;
