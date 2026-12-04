/**
 * CVCible API Proxy — Cloudflare Worker
 *
 * Deploy:
 *   1. Create a Worker on https://dash.cloudflare.com
 *   2. Set the environment variable ANTHROPIC_API_KEY to your key
 *   3. Paste this file as the worker script
 *   4. Update PROXY_API_URL in src/shared/constants.js to your worker URL
 */

const ANTHROPIC_API = 'https://api.anthropic.com/v1/messages';
const ALLOWED_ORIGINS = ['chrome-extension://*'];

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    // Only accept POST to /api/message
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/api/message') {
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
      });
    }

    const apiKey = env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Server API key not configured' }), {
        status: 500,
        headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
      });
    }

    try {
      const body = await request.json();

      const response = await fetch(ANTHROPIC_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: body.model,
          max_tokens: body.max_tokens || 4096,
          system: body.system,
          messages: body.messages,
        }),
      });

      const result = await response.text();
      return new Response(result, {
        status: response.status,
        headers: {
          ...corsHeaders(origin),
          'Content-Type': 'application/json',
        },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
      });
    }
  },
};
