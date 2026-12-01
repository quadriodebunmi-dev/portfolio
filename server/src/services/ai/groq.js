import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';

const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

export const groqConfigured = () => Boolean(env.groq.apiKey);

/** Calls Groq's OpenAI-compatible chat completions API. Uses fetch, so no extra dependency is needed. */
export async function groqChat(messages, { signal } = {}) {
  if (!groqConfigured()) throw new AppError(503, 'The assistant is not available right now.');

  const timeout = AbortSignal.timeout(20_000);
  let res;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.groq.apiKey}` },
      body: JSON.stringify({
        model: env.groq.model,
        messages,
        temperature: 0.4,
        max_tokens: env.groq.maxTokens,
      }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (e) {
    console.error('[chat] Groq request failed:', e.message);
    throw new AppError(502, 'The assistant could not be reached. Please try again.');
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error('[chat] Groq error', res.status, detail.slice(0, 300));
    if (res.status === 429) throw new AppError(429, 'The assistant is busy. Please try again in a moment.');
    throw new AppError(502, 'The assistant ran into a problem. Please try again.');
  }

  const data = await res.json().catch(() => null);
  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new AppError(502, 'The assistant returned an empty reply. Please try again.');
  return reply;
}
