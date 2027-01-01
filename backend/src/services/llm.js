import { config } from '../config.js';

// Optional Gemini client. LLM output is only ever used for language: understanding a
// message, rewording a finished result, or suggesting field values a citizen must confirm.
// `usage` collects tokens for agent_executions.
export const llmAvailable = () => Boolean(config.geminiKey);

export async function gemini(parts, { usage, json = true, timeoutMs = 20000, attempts = 2, fetchImpl = fetch } = {}) {
  if (!llmAvailable()) return null;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`;
  const body = JSON.stringify({
    contents: [{ parts }],
    generationConfig: { ...(json ? { responseMimeType: 'application/json' } : {}), maxOutputTokens: 2000, thinkingConfig: { thinkingBudget: 0 } },
  });
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': config.geminiKey }, body, signal: AbortSignal.timeout(timeoutMs) });
      if (res.status === 429 || res.status >= 500) throw new Error(`gemini ${res.status}`);
      if (!res.ok) return null; // bad key or request: retrying will not help
      const data = await res.json();
      if (usage) {
        usage.model = config.geminiModel;
        usage.tokens_in = (usage.tokens_in || 0) + (data.usageMetadata?.promptTokenCount || 0);
        usage.tokens_out = (usage.tokens_out || 0) + (data.usageMetadata?.candidatesTokenCount || 0);
      }
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!text) return null;
      return json ? JSON.parse(text.replace(/```json|```/g, '').trim()) : text;
    } catch (err) {
      if (err instanceof SyntaxError || i === attempts) return null; // callers always have a deterministic fallback
      await new Promise(r => setTimeout(r, 400 * i));
    }
  }
  return null;
}
