import "dotenv/config";
import express from "express";
import cors from "cors";
import uploadRouter from "./routes/upload.js";
import chatRouter from "./routes/chat.js";
import { warmupEmbeddingsModel } from "./services/embedder.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "InfraIQ backend" });
});

app.use("/api/upload", uploadRouter);
app.use("/api/chat", chatRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found." });
});

app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`InfraIQ backend listening on http://localhost:${PORT}`);
});

// Warm model at startup so first upload/chat is not perceived as "stuck".
warmupEmbeddingsModel().catch((error) => {
  console.error("Embedding warmup failed:", error.message);
});
