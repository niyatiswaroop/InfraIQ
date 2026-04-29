export function chunkText(text, chunkSize = 500, overlap = 50) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const chunks = [];
  const step = Math.max(chunkSize - overlap, 1);

  for (let index = 0; index < words.length; index += step) {
    const chunkWords = words.slice(index, index + chunkSize);
    if (chunkWords.length === 0) break;
    chunks.push(chunkWords.join(" "));
    if (index + chunkSize >= words.length) break;
  }

  return chunks;
}
