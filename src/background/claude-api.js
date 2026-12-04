import { CLAUDE_API_URL, PROXY_API_URL, CLAUDE_MODEL, CLAUDE_MAX_TOKENS } from '../shared/constants.js';

function buildRequestBody(systemPrompt, userMessage) {
  return JSON.stringify({
    model: CLAUDE_MODEL,
    max_tokens: CLAUDE_MAX_TOKENS,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });
}

// Newer models return a (possibly empty) thinking block before the text,
// so collect every text block instead of reading content[0].
function extractResponseText(result) {
  const text = (result.content || [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();

  if (result.stop_reason === 'refusal') {
    throw new Error('Claude a refusé de générer ce contenu.');
  }
  if (!text) {
    throw new Error(result.stop_reason === 'max_tokens'
      ? 'Réponse coupée : limite de tokens atteinte avant le texte.'
      : 'Réponse vide de Claude.');
  }
  return text;
}

async function fetchClaude(url, headers, systemPrompt, userMessage, errorHandlers = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: buildRequestBody(systemPrompt, userMessage),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const handler = errorHandlers[response.status];
    if (handler) throw new Error(handler);
    if (response.status === 429) throw new Error('Limite de requêtes atteinte. Réessayez dans quelques instants.');
    throw new Error(err.error?.message || `Erreur API (${response.status})`);
  }

  return extractResponseText(await response.json());
}

function callViaProxy(systemPrompt, userMessage) {
  return fetchClaude(`${PROXY_API_URL}/api/message`, {}, systemPrompt, userMessage);
}

function callDirect(apiKey, systemPrompt, userMessage) {
  return fetchClaude(CLAUDE_API_URL, {
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  }, systemPrompt, userMessage, {
    401: 'Clé API invalide. Vérifiez votre clé dans les options.',
  });
}

export async function callClaude(apiKey, systemPrompt, userMessage) {
  return apiKey
    ? callDirect(apiKey, systemPrompt, userMessage)
    : callViaProxy(systemPrompt, userMessage);
}
