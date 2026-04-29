const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = process.env.GROQ_MODEL || "llama3-70b-8192";
const FALLBACK_MODELS = ["llama-3.1-8b-instant"];

const SYSTEM_PROMPT = `You are InfraIQ, a helpful industrial knowledge assistant.
Answer questions using the provided context from uploaded documents.
- Cite sources as [Source 1], [Source 2] after relevant sentences.
- If the context has partial info, share what you know and mention what's unclear.
- Only say "Not available in uploaded documents" if the topic is completely absent from context.
- Keep answers clear, structured, and easy to understand for floor workers.
- For safety or emergency questions always add: ⚠️ Contact your safety officer immediately.
Always cite sources using square brackets exactly like this: [Source 1], [Source 2]. Never use 【】or any other bracket style.`;

export async function askGroq(question, contexts, history = []) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("Missing GROQ_API_KEY in backend/.env");
  }

  const contextText = contexts
    .map((ctx, index) => `[Source ${index + 1}]:\n${ctx}`)
    .join("\n\n");

  const userPrompt = `Here is the relevant content from uploaded documents:

${contextText}

Answer the following question using the context above. 
Be helpful and clear. Cite sources where applicable.

Question: ${question}`;

  // Sanitise history — only keep valid role/content pairs
  const safeHistory = history
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string"
    )
    .map((m) => ({ role: m.role, content: m.content }));

  const modelsToTry = [DEFAULT_MODEL, ...FALLBACK_MODELS].filter(
    (value, index, arr) => value && arr.indexOf(value) === index
  );

  let lastError = "Unknown Groq error.";

  for (const model of modelsToTry) {
    const response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,   // slight creativity — less robotic
        max_tokens: 1024,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...safeHistory,
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (response.ok) {
      const data = await response.json();
      return data?.choices?.[0]?.message?.content?.trim() || "No answer generated.";
    }

    const errorText = await response.text();
    lastError = `${model}: ${response.status} ${errorText}`;

    const isModelError =
      response.status === 400 &&
      (errorText.includes("model_decommissioned") ||
        errorText.includes("does not exist") ||
        errorText.includes("not supported"));

    if (!isModelError) {
      throw new Error(`Groq API error: ${lastError}`);
    }

    console.warn(`Groq model failed, trying fallback. ${lastError}`);
  }

  throw new Error(`Groq API error after trying models: ${lastError}`);
}