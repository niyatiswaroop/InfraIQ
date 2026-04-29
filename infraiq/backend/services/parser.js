import pdf from "pdf-parse";
import mammoth from "mammoth";

export async function parseFile(file) {
  const mime = file.mimetype;
  const originalName = file.originalname || "unknown";

  if (mime === "application/pdf" || originalName.toLowerCase().endsWith(".pdf")) {
    const parsed = await pdf(file.buffer);
    const rawText = (parsed.text || "").trim();
    const splitPages = rawText
      .split("\f")
      .map((text, index) => ({ page: index + 1, text: text.trim() }))
      .filter((page) => page.text.length > 0);

    return splitPages.length > 0 ? splitPages : [{ page: 1, text: rawText }];
  }

  if (
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    originalName.toLowerCase().endsWith(".docx")
  ) {
    const { value } = await mammoth.extractRawText({ buffer: file.buffer });
    const text = (value || "").trim();
    return [{ page: 1, text }];
  }

  throw new Error("Unsupported file type. Please upload PDF or DOCX.");
}
