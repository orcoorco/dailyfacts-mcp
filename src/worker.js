/**
 * Daily Facts Podcasts — Public Remote MCP Server (Cloudflare Worker)
 *
 * Implements stateless Streamable HTTP MCP (JSON-RPC 2.0 over POST /mcp or /)
 * and serves human-readable documentation on GET /mcp or GET /.
 *
 * Live data is fetched from https://dailyfacts.uk/catalog.json with Cloudflare edge caching.
 */
import { renderDocsHtml } from './docs.js';

const CATALOG_URL = 'https://dailyfacts.uk/catalog.json';
const PROTOCOL_VERSION = '2025-03-26';
const SERVER_INFO = {
  name: 'dailyfacts-mcp',
  version: '1.0.0',
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id',
};

const TOOLS = [
  {
    name: 'list_languages',
    description:
      'List all 6 Daily Facts language-learning podcasts (German, Spanish, French, English, Portuguese, Italian) with episode counts, CEFR level, and listening/subscription links.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'list_episodes',
    description:
      'List recent episodes for a specific Daily Facts podcast language (de, es, fr, en, pt, it).',
    inputSchema: {
      type: 'object',
      properties: {
        language: {
          type: 'string',
          description: 'Language code: de, es, fr, en, pt, or it.',
          enum: ['de', 'es', 'fr', 'en', 'pt', 'it'],
        },
        limit: {
          type: 'integer',
          description: 'Number of episodes to return (1–50, default 10).',
          minimum: 1,
          maximum: 50,
          default: 10,
        },
        offset: {
          type: 'integer',
          description: 'Pagination offset (default 0).',
          minimum: 0,
          default: 0,
        },
      },
      required: ['language'],
      additionalProperties: false,
    },
  },
  {
    name: 'search_episodes',
    description:
      'Search across Daily Facts podcast episodes by keyword (matches title, summary, topics, and preview vocabulary).',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query (e.g. "Cleopatra", "coffee", "Panama", "pinguin").',
          minLength: 1,
        },
        language: {
          type: 'string',
          description: 'Optional language filter: de, es, fr, en, pt, or it.',
          enum: ['de', 'es', 'fr', 'en', 'pt', 'it'],
        },
        limit: {
          type: 'integer',
          description: 'Maximum results to return (1–25, default 10).',
          minimum: 1,
          maximum: 25,
          default: 10,
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_episode_details',
    description:
      'Get full free study details for a specific episode by slug (summary, highlights, chapters, 4 preview vocabulary words, direct MP3 audio URL, and links).',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Episode slug (e.g. "cleopatra-queen-of-egypt-in-easy").',
        },
        language: {
          type: 'string',
          description: 'Optional language code to disambiguate if needed.',
          enum: ['de', 'es', 'fr', 'en', 'pt', 'it'],
        },
      },
      required: ['slug'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_random_episode',
    description:
      'Pick a random Daily Facts episode (optionally filtered by language) for today’s comprehensible input study session.',
    inputSchema: {
      type: 'object',
      properties: {
        language: {
          type: 'string',
          description: 'Optional language code: de, es, fr, en, pt, or it.',
          enum: ['de', 'es', 'fr', 'en', 'pt', 'it'],
        },
      },
      additionalProperties: false,
    },
  },
];

const RESOURCES = [
  {
    uri: 'dailyfacts://languages',
    name: 'Daily Facts Languages & Shows',
    description: 'Overview of all 6 Daily Facts podcasts, episode counts, and links.',
    mimeType: 'application/json',
  },
  {
    uri: 'dailyfacts://overview',
    name: 'Daily Facts Learner Guide',
    description: 'Information about CEFR A1–A2 comprehensible input, 80% speed, and free vs. premium study materials.',
    mimeType: 'text/markdown',
  },
];

const PROMPTS = [
  {
    name: 'daily_study_session',
    description: 'Pick an episode in your target language and generate a beginner-friendly study session.',
    arguments: [
      {
        name: 'language',
        description: 'Target language code (de, es, fr, en, pt, it).',
        required: true,
      },
      {
        name: 'topic',
        description: 'Optional topic of interest.',
        required: false,
      },
    ],
  },
  {
    name: 'vocabulary_practice',
    description: 'Create flashcards and a short quiz from an episode’s preview vocabulary and summary.',
    arguments: [
      {
        name: 'slug',
        description: 'Episode slug.',
        required: true,
      },
      {
        name: 'language',
        description: 'Optional language code.',
        required: false,
      },
    ],
  },
];

async function getCatalog(ctx) {
  const cache = caches.default;
  const cacheKey = new Request(CATALOG_URL, { method: 'GET' });
  let cached = await cache.match(cacheKey);
  if (cached) {
    return cached.json();
  }

  const res = await fetch(CATALOG_URL, {
    headers: { 'User-Agent': 'dailyfacts-mcp/1.0' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch catalog.json: HTTP ${res.status}`);
  }
  const text = await res.text();
  const toCache = new Response(text, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=300',
    },
  });
  if (ctx?.waitUntil) {
    ctx.waitUntil(cache.put(cacheKey, toCache));
  }
  return JSON.parse(text);
}

function summarizeEpisode(ep, lang) {
  return {
    language: lang.code,
    languageName: lang.name,
    brandTitle: lang.brandTitle,
    title: ep.title,
    slug: ep.slug,
    datePublished: ep.datePublished,
    durationFormatted: ep.durationFormatted,
    url: ep.url,
    substackUrl: ep.substackUrl,
    audioUrl: ep.audioUrl,
    summary: ep.summary,
    topics: ep.topics || [],
  };
}

function detailEpisode(ep, lang) {
  return {
    ...summarizeEpisode(ep, lang),
    durationSeconds: ep.durationSeconds,
    coverImage: ep.coverImage,
    highlights: ep.highlights || [],
    previewVocab: ep.previewVocab || [],
    chapters: ep.chapters || [],
  };
}

async function handleToolCall(name, args = {}, ctx) {
  const catalog = await getCatalog(ctx);
  const languages = catalog.languages || [];

  switch (name) {
    case 'list_languages': {
      return {
        site: catalog.site,
        generatedAt: catalog.generatedAt,
        languages: languages.map((l) => ({
          code: l.code,
          name: l.name,
          brandTitle: l.brandTitle,
          episodeCount: l.episodes?.length ?? 0,
          level: l.level,
          audioSpeed: l.audioSpeed,
          url: l.url,
          podlinkUrl: l.podlinkUrl,
          spotifyUrl: l.spotifyUrl,
          appleUrl: l.appleUrl,
          substackUrl: l.substackUrl,
        })),
      };
    }

    case 'list_episodes': {
      const langCode = String(args.language || '').toLowerCase();
      const lang = languages.find((l) => l.code === langCode);
      if (!lang) {
        throw new Error(`Unknown language "${args.language}". Valid codes: ${languages.map((l) => l.code).join(', ')}`);
      }
      const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 50);
      const offset = Math.max(Number(args.offset) || 0, 0);
      const episodes = (lang.episodes || []).slice(offset, offset + limit).map((ep) => summarizeEpisode(ep, lang));
      return {
        language: lang.code,
        brandTitle: lang.brandTitle,
        totalEpisodes: lang.episodes?.length ?? 0,
        offset,
        returned: episodes.length,
        episodes,
      };
    }

    case 'search_episodes': {
      const query = String(args.query || '').trim().toLowerCase();
      if (!query) throw new Error('query is required');
      const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 25);
      const langFilter = args.language ? String(args.language).toLowerCase() : null;

      const matches = [];
      for (const lang of languages) {
        if (langFilter && lang.code !== langFilter) continue;
        for (const ep of lang.episodes || []) {
          const haystack = [
            ep.title,
            ep.summary,
            ...(ep.topics || []),
            ...(ep.previewVocab || []).map((v) => `${v.word || ''} ${v.translation || ''} ${v.meaning || ''}`),
          ]
            .join(' ')
            .toLowerCase();
          if (haystack.includes(query)) {
            matches.push(summarizeEpisode(ep, lang));
            if (matches.length >= limit) break;
          }
        }
        if (matches.length >= limit) break;
      }

      return { query: args.query, count: matches.length, results: matches };
    }

    case 'get_episode_details': {
      const slug = String(args.slug || '').trim().toLowerCase();
      if (!slug) throw new Error('slug is required');
      const langFilter = args.language ? String(args.language).toLowerCase() : null;

      for (const lang of languages) {
        if (langFilter && lang.code !== langFilter) continue;
        const ep = (lang.episodes || []).find((e) => (e.slug || '').toLowerCase() === slug);
        if (ep) return detailEpisode(ep, lang);
      }
      throw new Error(`Episode with slug "${args.slug}" was not found.`);
    }

    case 'get_random_episode': {
      const langFilter = args.language ? String(args.language).toLowerCase() : null;
      const pool = [];
      for (const lang of languages) {
        if (langFilter && lang.code !== langFilter) continue;
        for (const ep of lang.episodes || []) {
          pool.push({ ep, lang });
        }
      }
      if (pool.length === 0) {
        throw new Error('No episodes found for the requested language.');
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      return detailEpisode(pick.ep, pick.lang);
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function handleResourceRead(uri, ctx) {
  const catalog = await getCatalog(ctx);
  if (uri === 'dailyfacts://languages') {
    const data = (catalog.languages || []).map((l) => ({
      code: l.code,
      name: l.name,
      brandTitle: l.brandTitle,
      episodeCount: l.episodes?.length ?? 0,
      level: l.level,
      url: l.url,
      podlinkUrl: l.podlinkUrl,
      substackUrl: l.substackUrl,
    }));
    return {
      contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(data, null, 2) }],
    };
  }
  if (uri === 'dailyfacts://overview') {
    const md = `# Daily Facts Podcasts\n\n${catalog.description}\n\n- Website: ${catalog.site}\n- Languages: ${(catalog.languages || []).map((l) => `${l.name} (${l.code})`).join(', ')}\n- Generated at: ${catalog.generatedAt}\n`;
    return {
      contents: [{ uri, mimeType: 'text/markdown', text: md }],
    };
  }
  throw new Error(`Unknown resource URI: ${uri}`);
}

function handlePromptGet(name, args = {}) {
  if (name === 'daily_study_session') {
    const lang = args.language || 'de';
    const topicText = args.topic ? ` about "${args.topic}"` : '';
    return {
      description: 'Daily comprehensible input study session',
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Use the Daily Facts MCP tools to find a CEFR A1–A2 episode in language "${lang}"${topicText}. Show the episode summary, audio link, preview vocabulary, and create 3 short comprehension questions for me.`,
          },
        },
      ],
    };
  }
  if (name === 'vocabulary_practice') {
    return {
      description: 'Practice episode vocabulary',
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Call get_episode_details for slug "${args.slug || ''}"${args.language ? ` (language: ${args.language})` : ''}. Create interactive flashcards and a short fill-in-the-blank exercise using the episode's previewVocab and summary.`,
          },
        },
      ],
    };
  }
  throw new Error(`Unknown prompt: ${name}`);
}

async function handleJsonRpc(msg, ctx) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id: msg?.id ?? null,
      error: { code: -32600, message: 'Invalid Request' },
    };
  }

  // Notifications have no id and expect no JSON-RPC body
  if (msg.id === undefined || msg.id === null) {
    return null;
  }

  const { id, method, params = {} } = msg;

  try {
    switch (method) {
      case 'initialize':
        return {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            capabilities: {
              tools: { listChanged: false },
              resources: { subscribe: false, listChanged: false },
              prompts: { listChanged: false },
            },
            serverInfo: SERVER_INFO,
          },
        };

      case 'ping':
        return { jsonrpc: '2.0', id, result: {} };

      case 'tools/list':
        return { jsonrpc: '2.0', id, result: { tools: TOOLS } };

      case 'tools/call': {
        const result = await handleToolCall(params.name, params.arguments, ctx);
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          },
        };
      }

      case 'resources/list':
        return { jsonrpc: '2.0', id, result: { resources: RESOURCES } };

      case 'resources/read':
        return { jsonrpc: '2.0', id, result: await handleResourceRead(params.uri, ctx) };

      case 'prompts/list':
        return { jsonrpc: '2.0', id, result: { prompts: PROMPTS } };

      case 'prompts/get':
        return { jsonrpc: '2.0', id, result: handlePromptGet(params.name, params.arguments) };

      default:
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Method not found: ${method}` },
        };
    }
  } catch (err) {
    if (method === 'tools/call') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: String(err?.message || err) }],
        },
      };
    }
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32602, message: String(err?.message || err) },
    };
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/health') {
      return Response.json({ ok: true, server: SERVER_INFO }, { headers: CORS_HEADERS });
    }

    if ((request.method === 'GET' || request.method === 'HEAD') && (url.pathname === '/' || url.pathname === '/mcp')) {
      const accept = request.headers.get('Accept') || '';
      if (accept.includes('text/event-stream') && !accept.includes('text/html')) {
        return new Response('Stateless Streamable HTTP server: use POST for MCP requests.', {
          status: 405,
          headers: { ...CORS_HEADERS, Allow: 'POST, GET, OPTIONS' },
        });
      }
      const endpointUrl = `${url.origin}/mcp`;
      return new Response(renderDocsHtml(endpointUrl), {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        },
      });
    }

    if (request.method === 'POST' && (url.pathname === '/' || url.pathname === '/mcp')) {
      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json(
          { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } },
          { status: 400, headers: CORS_HEADERS }
        );
      }

      if (Array.isArray(body)) {
        const responses = (await Promise.all(body.map((m) => handleJsonRpc(m, ctx)))).filter(Boolean);
        if (responses.length === 0) {
          return new Response(null, { status: 202, headers: CORS_HEADERS });
        }
        return Response.json(responses, { headers: CORS_HEADERS });
      }

      const response = await handleJsonRpc(body, ctx);
      if (response === null) {
        return new Response(null, { status: 202, headers: CORS_HEADERS });
      }
      return Response.json(response, { headers: CORS_HEADERS });
    }

    return new Response('Not found', { status: 404, headers: CORS_HEADERS });
  },
};
