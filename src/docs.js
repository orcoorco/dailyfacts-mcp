/**
 * Renders the HTML documentation page for the Daily Facts MCP server.
 * Styled to match dailyfacts.uk (warm paper light mode + deep charcoal dark mode).
 */
export function renderDocsHtml(endpointUrl) {
  const safeEndpoint = escapeHtml(endpointUrl);
  const claudeConfig = JSON.stringify(
    {
      mcpServers: {
        dailyfacts: {
          url: endpointUrl,
        },
      },
    },
    null,
    2
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#FAF8F4" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#11100E" media="(prefers-color-scheme: dark)">
  <title>Daily Facts MCP Server — AI Language Learning Tools (dailyfacts.uk/mcp)</title>
  <meta name="description" content="Connect Claude, ChatGPT, Cursor, or any MCP-compatible AI to 510+ free CEFR A1–A2 Daily Facts podcast episodes in German, Spanish, French, English, Portuguese, and Italian.">
  <link rel="canonical" href="https://dailyfacts.uk/mcp">
  <link rel="icon" href="https://dailyfacts.uk/assets/favicon.svg" type="image/svg+xml">
  <style>
    :root {
      --bg: #FAF8F4;
      --surface: #FFFFFF;
      --surface-2: #F3EFE6;
      --text: #1B1917;
      --muted: #645E56;
      --border: #E5DFD3;
      --accent: #B45309;
      --accent-soft: #FEF3C7;
      --code-bg: #1E1C19;
      --code-text: #F5F2EB;
      --ok: #15803D;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #11100E;
        --surface: #1A1815;
        --surface-2: #24211D;
        --text: #F5F2EB;
        --muted: #ABA396;
        --border: #2F2B25;
        --accent: #F59E0B;
        --accent-soft: rgba(245, 158, 11, 0.14);
        --code-bg: #0B0A09;
        --code-text: #F5F2EB;
        --ok: #4ADE80;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    .wrap {
      max-width: 880px;
      margin: 0 auto;
      padding: 2.5rem 1.25rem 4rem;
    }
    header {
      margin-bottom: 2.25rem;
      padding-bottom: 1.5rem;
      border-bottom: 1px solid var(--border);
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--accent);
      background: var(--accent-soft);
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      margin-bottom: 0.85rem;
    }
    h1 {
      font-size: clamp(1.75rem, 4vw, 2.4rem);
      line-height: 1.18;
      margin: 0 0 0.75rem;
      letter-spacing: -0.02em;
    }
    .lead {
      font-size: 1.05rem;
      color: var(--muted);
      margin: 0 0 1.25rem;
      max-width: 68ch;
    }
    .nav-links {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem 1.25rem;
      font-size: 0.92rem;
    }
    .nav-links a {
      color: var(--accent);
      text-decoration: none;
      font-weight: 500;
    }
    .nav-links a:hover { text-decoration: underline; }
    h2 {
      font-size: 1.3rem;
      margin: 2.25rem 0 0.75rem;
      letter-spacing: -0.01em;
    }
    h3 {
      font-size: 1.02rem;
      margin: 0 0 0.35rem;
    }
    p { margin: 0 0 0.9rem; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 1.2rem 1.3rem;
      margin-bottom: 1rem;
    }
    .endpoint-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 0.7rem 0.9rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.92rem;
      overflow-x: auto;
    }
    .btn {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      border-radius: 8px;
      padding: 0.42rem 0.8rem;
      font-size: 0.84rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: transform 0.08s ease, border-color 0.15s ease;
    }
    .btn:hover { border-color: var(--accent); }
    .btn:active { transform: scale(0.98); }
    .btn-primary {
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
    }
    pre {
      background: var(--code-bg);
      color: var(--code-text);
      padding: 1rem 1.1rem;
      border-radius: 10px;
      overflow-x: auto;
      font-size: 0.86rem;
      line-height: 1.5;
      margin: 0.65rem 0 0;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.9em;
    }
    .inline-code {
      background: var(--surface-2);
      padding: 0.15rem 0.4rem;
      border-radius: 6px;
      border: 1px solid var(--border);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 0.9rem;
    }
    .tool-name {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      color: var(--accent);
      font-weight: 700;
      font-size: 0.96rem;
    }
    .badge {
      display: inline-block;
      font-size: 0.74rem;
      font-weight: 600;
      padding: 0.12rem 0.5rem;
      border-radius: 999px;
      background: var(--surface-2);
      color: var(--muted);
      border: 1px solid var(--border);
      margin-left: 0.4rem;
      vertical-align: middle;
    }
    ul { margin: 0.4rem 0 0; padding-left: 1.2rem; }
    li { margin-bottom: 0.35rem; }
    .prompt-example {
      border-left: 3px solid var(--accent);
      padding: 0.5rem 0.9rem;
      background: var(--surface-2);
      border-radius: 0 8px 8px 0;
      margin-bottom: 0.65rem;
      font-size: 0.94rem;
    }
    .status-line {
      font-size: 0.85rem;
      color: var(--ok);
      margin-top: 0.5rem;
      min-height: 1.2em;
    }
    footer {
      margin-top: 3rem;
      padding-top: 1.25rem;
      border-top: 1px solid var(--border);
      font-size: 0.86rem;
      color: var(--muted);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.5rem;
    }
    footer a { color: var(--muted); }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="eyebrow">Model Context Protocol (MCP) · Public Endpoint</div>
      <h1>Daily Facts MCP Server</h1>
      <p class="lead">
        Turn any MCP-compatible AI assistant into a personal CEFR A1–A2 language tutor powered by
        510+ free podcast episodes across German, Spanish, French, English, Portuguese, and Italian.
      </p>
      <div class="nav-links">
        <a href="https://dailyfacts.uk/">← Back to dailyfacts.uk</a>
        <a href="https://dailyfacts.uk/catalog.json">catalog.json</a>
        <a href="https://dailyfacts.uk/llms.txt">llms.txt</a>
      </div>
    </header>

    <section>
      <h2>1. MCP Server Endpoint</h2>
      <div class="card">
        <p>Use this Streamable HTTP MCP URL in your AI client (no API key or account required):</p>
        <div class="endpoint-box">
          <span id="endpoint-url">${safeEndpoint}</span>
          <button class="btn btn-primary" onclick="copyText('${safeEndpoint}', 'endpoint-status')">Copy URL</button>
        </div>
        <div id="endpoint-status" class="status-line"></div>
      </div>
    </section>

    <section>
      <h2>2. How to Connect</h2>
      <div class="grid">
        <div class="card">
          <h3>Claude / ChatGPT (Connectors)</h3>
          <p>Add a new custom MCP connector and paste the URL above. Choose <strong>No authentication</strong>.</p>
        </div>
        <div class="card">
          <h3>Cursor / Antigravity / JSON Config</h3>
          <p>Add this to your MCP configuration file:</p>
          <pre><code>${escapeHtml(claudeConfig)}</code></pre>
        </div>
      </div>
    </section>

    <section>
      <h2>3. What You Can Ask Your AI</h2>
      <div class="card">
        <div class="prompt-example">“Find a Daily Facts episode in Easy German about history or science, and quiz me on the 4 preview vocabulary words.”</div>
        <div class="prompt-example">“I want to practice Easy Spanish at A1–A2 level. List the 5 latest episodes with their summaries and links.”</div>
        <div class="prompt-example">“Get the chapters and summary for the Easy French episode about the Panama Canal, and write 3 beginner comprehension questions.”</div>
      </div>
    </section>

    <section>
      <h2>4. Available MCP Tools</h2>
      <div class="grid">
        <div class="card">
          <div class="tool-name">list_languages</div>
          <p>Lists all 6 Daily Facts podcasts (German, Spanish, French, English, Portuguese, Italian) with episode counts, CEFR level, pod.link, Spotify, Apple Podcasts, and Substack links.</p>
        </div>
        <div class="card">
          <div class="tool-name">list_episodes <span class="badge">language, limit, offset</span></div>
          <p>Lists the latest episodes for a language (<code class="inline-code">de</code>, <code class="inline-code">es</code>, <code class="inline-code">fr</code>, <code class="inline-code">en</code>, <code class="inline-code">pt</code>, <code class="inline-code">it</code>) with titles, dates, durations, summaries, and links.</p>
        </div>
        <div class="card">
          <div class="tool-name">search_episodes <span class="badge">query, language?, limit?</span></div>
          <p>Searches across episode titles, summaries, topics, and preview vocabulary words to find episodes matching any subject.</p>
        </div>
        <div class="card">
          <div class="tool-name">get_episode_details <span class="badge">slug, language?</span></div>
          <p>Returns full free study data for an episode: summary, highlights, chapter markers, 4 preview vocabulary words, direct MP3 audio URL, and Substack link.</p>
        </div>
        <div class="card">
          <div class="tool-name">get_random_episode <span class="badge">language?</span></div>
          <p>Picks a random episode to study today — great for daily comprehensible input practice.</p>
        </div>
      </div>
    </section>

    <section>
      <h2>5. MCP Resources &amp; Prompts</h2>
      <div class="grid">
        <div class="card">
          <h3>Resources</h3>
          <ul>
            <li><code class="inline-code">dailyfacts://languages</code> — All 6 shows &amp; links</li>
            <li><code class="inline-code">dailyfacts://overview</code> — Podcast guide &amp; CEFR info</li>
          </ul>
        </div>
        <div class="card">
          <h3>Prompts</h3>
          <ul>
            <li><code class="inline-code">daily_study_session</code> — Pick an episode &amp; create a mini lesson</li>
            <li><code class="inline-code">vocabulary_practice</code> — Practice preview words from an episode</li>
          </ul>
        </div>
      </div>
    </section>

    <section>
      <h2>6. Quick Test with curl</h2>
      <div class="card">
        <pre><code>curl -X POST ${safeEndpoint} \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'</code></pre>
      </div>
    </section>

    <footer>
      <span>Daily Facts Podcasts · Stateless Streamable HTTP MCP (2025-03-26)</span>
      <span>Data source: <a href="https://dailyfacts.uk/catalog.json">dailyfacts.uk/catalog.json</a></span>
    </footer>
  </div>

  <script>
    function copyText(text, statusId) {
      navigator.clipboard.writeText(text).then(() => {
        const el = document.getElementById(statusId);
        if (el) {
          el.textContent = 'Copied to clipboard!';
          setTimeout(() => { el.textContent = ''; }, 2500);
        }
      });
    }
  </script>
</body>
</html>`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
