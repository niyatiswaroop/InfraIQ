import { pipeline } from "@xenova/transformers";

let extractor;
let extractorPromise;

async function getExtractor() {
  if (extractor) return extractor;

  if (!extractorPromise) {
    console.log("Loading embedding model (Xenova/all-MiniLM-L6-v2)...");
    extractorPromise = pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2")
      .then((model) => {
        extractor = model;
        console.log("Embedding model ready.");
        return model;
      })
      .catch((error) => {
        extractorPromise = undefined;
        throw error;
      });
  }
  return extractorPromise;
}

export async function embedText(text) {
  const model = await getExtractor();
  const output = await model(text, { pooling: "mean", normalize: true });
  return Array.from(output.data);
}

export async function embedMany(texts) {
  const vectors = [];
  for (const text of texts) {
    vectors.push(await embedText(text));
  }
  return vectors;
}

export async function warmupEmbeddingsModel() {
  await getExtractor();
}
