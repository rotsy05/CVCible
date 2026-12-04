/**
 * CVCible API Proxy — Cloudflare Worker
 *
 * Deploy:
 *   1. npx wrangler secret put ANTHROPIC_API_KEY      (never put the key in a file)
 *   2. Set ALLOWED_EXTENSION_IDS in wrangler.toml to your extension ID(s)
 *      (chrome://extensions → CVCible → "ID"), comma-separated
 *   3. npx wrangler deploy
 *
 * Protections:
 *   - Only requests whose Origin is chrome-extension://<allowed id> are accepted
 *     (fails closed if ALLOWED_EXTENSION_IDS is empty).
 *   - Per-IP rate limit (RATE_LIMITER binding, see wrangler.toml).
 *   - Model and max_tokens are fixed server-side; the client cannot pick a
 *     more expensive model or a bigger budget.
 *   - Request body size and shape are validated.
 *
 * Note: an Origin header can be forged by a non-browser client, so this
 * raises the bar against abuse but does not make the key unreachable. Keep a
 * monthly spend limit on the Anthropic console as the last line of defence.
 */

const ANTHROPIC_API = 'https://api.anthropic.com/v1/messages';
const DEFAULT_MODEL = 'claude-sonnet-4-20250514';
const DEFAULT_MAX_TOKENS = 4096;
const MAX_BODY_BYTES = 200 * 1024;
const MAX_SYSTEM_CHARS = 50_000;
const MAX_MESSAGE_CHARS = 100_000;

function allowedOrigins(env) {
  return (env.ALLOWED_EXTENSION_IDS || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .map((id) => `chrome-extension://${id}`);
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}

function json(status, data, origin) {
  const headers = { 'Content-Type': 'application/json' };
  if (origin) Object.assign(headers, corsHeaders(origin));
  return new Response(JSON.stringify(data), { status, headers });
}

function validatePayload(body) {
  if (!body || typeof body !== 'object') return 'Invalid body';
  if (typeof body.system !== 'string' || body.system.length > MAX_SYSTEM_CHARS) return 'Invalid system prompt';
  const msgs = body.messages;
  if (!Array.isArray(msgs) || msgs.length !== 1) return 'Invalid messages';
  const [msg] = msgs;
  if (msg?.role !== 'user' || typeof msg.content !== 'string' || msg.content.length > MAX_MESSAGE_CHARS) {
    return 'Invalid message';
  }
  return null;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';

    // 1. Origin allow-list (fail closed)
    if (!allowedOrigins(env).includes(origin)) {
      return json(403, { error: { message: 'Forbidden' } });
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/api/message') {
      return json(404, { error: { message: 'Not found' } }, origin);
    }

    // 2. Per-IP rate limit
    if (env.RATE_LIMITER) {
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.RATE_LIMITER.limit({ key: ip });
      if (!success) return json(429, { error: { message: 'Too many requests' } }, origin);
    }

    const apiKey = env.ANTHROPIC_API_KEY;
    if (!apiKey) return json(500, { error: { message: 'Server not configured' } }, origin);

    // 3. Size + shape validation
    const declared = Number(request.headers.get('Content-Length') || 0);
    if (declared > MAX_BODY_BYTES) return json(413, { error: { message: 'Payload too large' } }, origin);

    let body;
    try {
      const raw = await request.text();
      if (raw.length > MAX_BODY_BYTES) return json(413, { error: { message: 'Payload too large' } }, origin);
      body = JSON.parse(raw);
    } catch {
      return json(400, { error: { message: 'Invalid JSON' } }, origin);
    }

    const invalid = validatePayload(body);
    if (invalid) return json(400, { error: { message: invalid } }, origin);

    // 4. Forward with server-side model and token budget
    try {
      const response = await fetch(ANTHROPIC_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: env.CLAUDE_MODEL || DEFAULT_MODEL,
          max_tokens: Number(env.MAX_TOKENS) || DEFAULT_MAX_TOKENS,
          system: body.system,
          messages: body.messages,
        }),
      });

      return new Response(await response.text(), {
        status: response.status,
        headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
      });
    } catch {
      return json(502, { error: { message: 'Upstream error' } }, origin);
    }
  },
};
