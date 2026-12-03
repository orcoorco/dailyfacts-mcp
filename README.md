# Daily Facts MCP Server

Public, stateless **Model Context Protocol (MCP)** server for [Daily Facts Podcasts](https://dailyfacts.uk/) — 510+ free CEFR A1–A2 comprehensible input episodes across **German, Spanish, French, English, Portuguese, and Italian**.

Connect any MCP-compatible AI assistant to turn Daily Facts episodes into an interactive language tutor (vocabulary flashcards, comprehension quizzes, episode discovery, and study sessions).

## Endpoint

- **Streamable HTTP MCP URL:** `https://dailyfacts.uk/mcp`
- **Documentation:** https://dailyfacts.uk/mcp
- **Authentication:** None required (public read-only endpoint)

## Quick Connect

### Claude / ChatGPT (Custom Connector)
Add a new custom MCP connector with URL `https://dailyfacts.uk/mcp` and **No authentication**.

### Cursor / Antigravity / JSON Config
```json
{
  "mcpServers": {
    "dailyfacts": {
      "url": "https://dailyfacts.uk/mcp"
    }
  }
}
```

### Test with `curl`
```bash
curl -X POST https://dailyfacts.uk/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## Available Tools

| Tool | Arguments | Description |
| :--- | :--- | :--- |
| `list_languages` | `—` | Lists all 6 Daily Facts podcasts with episode counts, CEFR level, pod.link, Spotify, Apple Podcasts, and Substack links. |
| `list_episodes` | `language` (`de`/`es`/`fr`/`en`/`pt`/`it`), `limit?`, `offset?` | Lists recent episodes for a language with titles, dates, durations, summaries, and URLs. |
| `search_episodes` | `query`, `language?`, `limit?` | Searches across episode titles, summaries, topics, and preview vocabulary words. |
| `get_episode_details` | `slug`, `language?` | Returns full free study data: summary, highlights, chapter markers, 4 preview vocabulary words, direct MP3 audio URL, and links. |
| `get_random_episode` | `language?` | Picks a random episode for today's comprehensible input study session. |

## Resources & Prompts

- **Resources:**
  - `dailyfacts://languages` — All 6 shows and links (`application/json`)
  - `dailyfacts://overview` — Podcast guide and CEFR A1–A2 info (`text/markdown`)
- **Prompts:**
  - `daily_study_session` (`language`, `topic?`)
  - `vocabulary_practice` (`slug`, `language?`)

## Self-Hosting (Cloudflare Workers)

This server runs as a zero-dependency Cloudflare Worker and fetches live public data from `https://dailyfacts.uk/catalog.json` with edge caching.

```bash
npm install
npx wrangler dev
npx wrangler deploy
```
