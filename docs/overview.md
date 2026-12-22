# Larry — Canadian Legal Research Tool

Quick-reference for connecting to, managing, and developing Larry. Larry is an OpenClaw-based Canadian legal research tool running on a Hetzner VPS, accessible via Telegram, WhatsApp, and web chat. This document is written so a new Claude Code session can pick up immediately.

## What Is Larry?

Larry is a **Canadian legal research and decision-support tool** serving three audiences: **(1) Ontario police personnel** — front-line officers, detectives, supervisors, and legal services staff; **(2) lawyers** — criminal defence, Crown, civil litigation practitioners; and **(3) members of the public** — civilians encountering the justice system, especially during traffic stops, police encounters, and provincial offence tickets.

Built on [OpenClaw](https://github.com/openclaw/openclaw), he runs as a Docker container on the same Hetzner VPS that hosts the Hapbee ExecuGent team. Users interact with Larry via **Telegram** (`@larrylaw_bot`), **WhatsApp** (`+1XXXXXXXXXX`), or **web chat** (larry-website on Vercel). His primary model is Claude Sonnet 4.6 with fallbacks to Gemini and DeepSeek.

Larry has **46 registered tools** across **10 active extensions** (2 disabled) plus **3 MCP tools** from A2AJ, plus a **dual-mode query rewriter** hook. He also has a **reference library** of 283+ consolidated Ontario statutes that take priority over CanLII for statutory text.

### Key Capabilities
- **Case law research** via CanLII + A2AJ (180K+ court decisions, 5,700+ federal laws)
- **283+ Ontario statutes** in local library (RSO 1990 consolidated, priority source)
- **Charter analysis** with leading tests (*Grant*, *Fearon*, *Golden*, *Storrey*)
- **Court form drafting** (Ontario Superior Court + Small Claims)
- **Collision Reporting Centre finder** (22 Ontario CRCs, GPS/city lookup)
- **Role detection** — auto-detects officer/lawyer/civilian and adapts tone + depth
- **Traffic stop/ticket guidance** for civilians (rights, options, deadlines)
- **OpenAI-compatible API** for web chat integration (`POST /v1/chat/completions`)

### Identity History

| Date | Change |
|------|--------|
| Pre 2026-03-22 | General Canadian legal assistant ("Senior Associate") |
| 2026-03-22 | Law enforcement overhaul — SOUL.md, rewriter, identity, disabled billing/a2j |
| 2026-03-25 | **Civilian Mode** added — three-audience identity (officers, lawyers, civilians), traffic stop/ticket/arrest guidance, collision centre lookup, dual-mode rewriter |
| 2026-03-27 | **Reference Library** — 7 key Ontario statutes/rules added to workspace |
| 2026-03-31 | **283 Ontario statutes** bulk-loaded from e-Laws, SOUL.md split to stay under 20K, rewriter switched to Gemini Flash, web chat gateway enabled |

## Server & SSH

| Field | Value |
|-------|-------|
| **VPS** | Hetzner CX32 (4 vCPU, 8GB RAM, 150GB disk) |
| **OS** | Ubuntu 24.04 |
| **Tailscale IP** | `<TAILSCALE_IP>` |
| **Public IP** | `178.156.203.79` (avoid — use Tailscale) |
| **SSH user** | `openclaw` |
| **Larry base dir** | `/home/openclaw/larry/` |

### SSH Command

```bash
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP>
```

- **`-o IdentitiesOnly=yes`** — Prevents ssh-agent from trying every key. Without this, multiple failed attempts trigger fail2ban and you get locked out.
- **`-i ~/.ssh/<SSH_KEY>`** — The SSH key. Yes, the filename has a typo (`ed25520` not `ed25519`). Don't rename it.
- **`openclaw@`** — Only user with SSH access. Root login is disabled.
- **`<TAILSCALE_IP>`** — Tailscale IP. Always use this, not the public IP.

### Pre-flight

```bash
tailscale status    # Must show "ubuntu-8gb-ash-1" in peer list
```

If logged out: `tailscale login` and follow the browser auth link.

### File Transfer

fail2ban is active — use single SSH connections and tar pipes for multi-file transfers:

```bash
# Local → VPS
tar -cf - -C /local/path directory_name | ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> "tar -xf - -C /home/openclaw/larry/extensions/"

# VPS → Local
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> "tar -cf - -C /home/openclaw/larry/extensions larry-legal" | tar -xf - -C /local/path/
```

## Directory Layout

```
/home/openclaw/larry/
├── .env                          # All API keys and secrets
├── docker-compose.yml            # Service definition
├── Dockerfile                    # Build from openclaw/openclaw main
├── gog                           # Gmail CLI binary (mounted into container)
├── data/
│   ├── config/
│   │   ├── openclaw.json         # Main config (models, plugins, channels, etc.)
│   │   ├── agents/main/          # Agent sessions
│   │   ├── identity/             # Identity config
│   │   └── telegram/             # Telegram channel state
│   └── workspace/
│       ├── SOUL.md               # Core identity and directives (~19.6K chars, under 20K limit)
│       ├── CIVILIAN.md           # Detailed civilian guidance (traffic stops, tickets, arrests)
│       ├── IDENTITY.md           # Name, vibe, emoji
│       ├── USER.md               # User profile
│       ├── TOOLS.md              # Tool-specific notes
│       ├── MEMORY.md             # Larry's memory index
│       ├── Library/              # PRIMARY SOURCE — Ontario statutes and rules
│       │   ├── Limitations-Act-2002.txt
│       │   ├── Rules-of-Civil-Procedure.txt
│       │   ├── Courts-of-Justice-Act.txt
│       │   ├── Family-Law-Act.txt
│       │   ├── Family-Law-Rules.txt
│       │   ├── Criminal-Rules-Ontario-Court-of-Justice.pdf
│       │   ├── Mental-Health-Act.txt
│       │   └── Statutes/          # 283 RSO 1990 statutes ([slug].txt)
│       │       └── MANIFEST.md    # Title-to-slug index
│       ├── Matters/              # Active client matter files
│       ├── People/               # Contact profiles
│       ├── Reference/            # Ingested reference documents
│       ├── Documents/            # Generated docs, privilege logs
│       └── Feedback/             # User feedback files
└── extensions/
    ├── larry-legal/              # Case law, limitation periods, matters, forms
    ├── larry-research/           # Legislation search, research memos, precedents
    ├── larry-docket/             # Court deadlines, RCP calculator, filing checklists
    ├── larry-intake/             # Intake, conflict check, triage
    ├── larry-drafting/           # Affidavits, motions, factums, wills, .docx export
    ├── larry-docreview/          # PDF extraction, clause scanning, privilege logs
    ├── larry-billing/            # DISABLED — Time tracking, invoices (not applicable)
    ├── larry-a2j/                # DISABLED — Self-rep guides, legal aid (not applicable)
    ├── larry-feedback/           # User feedback collection and admin notification
    ├── larry-reference/          # Reference document library (ingest + search)
    ├── larry-rewriter/           # Dual-mode query rewriter (Gemini Flash, officer + civilian)
    └── larry-location/           # Collision Reporting Centre finder (22 Ontario CRCs)
```

## Docker

Larry runs as a single container on the `openclaw-net` external Docker network.

### Common Commands

```bash
cd /home/openclaw/larry

# Status
docker ps --filter name=larry
docker logs larry 2>&1 | tail -50
docker logs larry 2>&1 | grep -i error

# Restart (no rebuild)
docker compose restart

# Full rebuild and restart
docker compose down && docker compose up -d --build

# Shell into running container
docker exec -it larry bash

# Check extension loading
docker logs larry 2>&1 | grep -i 'extension\|plugin\|loaded\|error'
```

### Resource Limits

- Memory limit: 4GB
- Memory reservation: 1GB

### Container Internals

- **Base image:** `node:22-bookworm`
- **OpenClaw source:** Cloned from `https://github.com/openclaw/openclaw.git` (main branch, shallow)
- **Build tools:** pnpm (via corepack)
- **Additional packages:** `docx`, `pdf-parse`
- **Browser:** Chromium (headless, for web scraping / PDF rendering)
- **Runtime user:** `node` (UID 1000)
- **Working dir:** `/app`
- **Config mount:** `./data/config` → `/home/node/.openclaw`
- **Workspace mount:** `./data/workspace` → `/home/node/.openclaw/workspace`
- **Extensions:** Each mounted individually as `./extensions/<name>` → `/app/extensions/<name>`
- **Gateway port:** `18795` (bound to `127.0.0.1` only)

### Dockerfile

```dockerfile
FROM node:22-bookworm

RUN apt-get update && apt-get install -y \
    chromium chromium-sandbox fonts-liberation fonts-noto-color-emoji \
    libatk-bridge2.0-0 libatk1.0-0 libcups2 libdrm2 libgbm1 libgtk-3-0 \
    libnspr4 libnss3 libxcomposite1 libxdamage1 libxrandr2 xvfb socat git curl \
    && rm -rf /var/lib/apt/lists/*

ENV CHROME_PATH=/usr/bin/chromium
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_DOWNLOAD=true
ENV CHROMIUM_FLAGS="--no-sandbox --headless --disable-gpu --disable-dev-shm-usage --disable-software-rasterizer"

WORKDIR /app
RUN git clone --depth 1 --branch main https://github.com/openclaw/openclaw.git . \
    && corepack enable \
    && pnpm install --frozen-lockfile \
    && pnpm build \
    && pnpm ui:install \
    && pnpm ui:build \
    && pnpm add -w docx pdf-parse

RUN useradd -m -s /bin/bash -u 1000 node || true
USER node

ENV NODE_ENV=production
ENV HOME=/home/node

EXPOSE 18795
CMD ["node", "dist/index.js", "gateway", "--bind", "lan", "--port", "18795"]
```

## API Keys & Environment

All keys live in `/home/openclaw/larry/.env`. The container loads them via `env_file`.

| Variable | Purpose |
|----------|---------|
| `ANTHROPIC_API_KEY` | Claude API (primary model + rewriter) |
| `GEMINI_API_KEY` | Google Gemini (fallback model + memory embeddings) |
| `DEEPSEEK_API_KEY` | DeepSeek (fallback model) |
| `TELEGRAM_BOT_TOKEN` | Larry's Telegram bot |
| `TELEGRAM_ALLOWED_USERS` | Allowlisted Telegram user IDs (`93313190` = Ahsan) |
| `LARRY_GATEWAY_TOKEN` | OpenClaw gateway auth token |
| `BRAVE_API_KEY` | Brave Search (web search tool) |
| `CANLII_API_KEY` | CanLII API (Canadian case law database) |

## Models

Configured in `data/config/openclaw.json` under `agents.defaults.model` and `models.providers`.

| Model | Role | Context |
|-------|------|---------|
| `anthropic/claude-sonnet-4-6` | **Primary** (alias: `sonnet`) | 200K |
| `anthropic/claude-opus-4-6` | Available (alias: `opus`) | 200K |
| `google/gemini-2.5-flash` | Fallback #1 | 1M |
| `google/gemini-2.5-pro` | Available (reasoning) | 1M |
| `google/gemini-3.1-pro-preview` | Available (reasoning) | 1M |
| `deepseek/deepseek-chat` | Fallback #2 | 128K |
| `ollama/qwen3:32b` | Local (via Ollama on `<TAILSCALE_IP>`) | 40K |
| `ollama/qwen3:8b` | Local small | 40K |
| `ollama/devstral:24b` | Local coding | 128K |

### Memory / Embeddings

- Provider: Gemini (`gemini-embedding-001`)
- Hybrid search: vector (0.7 weight) + text (0.3 weight)
- Sources: memory + sessions
- Session memory: experimental, enabled

## Telegram Channel

| Setting | Value |
|---------|-------|
| DM policy | `allowlist` |
| Allowed users | `93313190` (Ahsan) |
| Group policy | `allowlist` |
| Streaming | `partial` |

Larry's Telegram bot token starts with `8737630491:AAF...`. To message Larry, DM the bot from Ahsan's Telegram account.

## WhatsApp Channel

Added 2026-03-22. Larry is also accessible via WhatsApp using the built-in OpenClaw WhatsApp plugin (Baileys / WhatsApp Web protocol).

| Setting | Value |
|---------|-------|
| Phone number | `+1XXXXXXXXXX` |
| DM policy | `allowlist` |
| Allowed senders | `+1XXXXXXXXXX` (Ahsan), `+1XXXXXXXXXX`, `+1XXXXXXXXXX`, `+1XXXXXXXXXX` |
| Protocol | WhatsApp Web (Baileys) |

### How it works

- Uses **Baileys** (WhatsApp Web reverse-engineered protocol), NOT the Meta Cloud API
- No API costs, no Meta Business Account needed
- Linked via QR code scan (like WhatsApp Web on desktop)
- Session auth persists in `/home/node/.openclaw/whatsapp/` inside the container
- Multi-device: the linked phone doesn't need to stay online

### Re-linking (if session expires)

WhatsApp Web sessions can expire if Meta changes the protocol or after extended downtime. To re-link:

1. SSH tunnel to the gateway:
   ```bash
   ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> -L 18795:127.0.0.1:18795 openclaw@<TAILSCALE_IP> -N
   ```
2. Open `http://localhost:18795` in browser (gateway token: check `LARRY_GATEWAY_TOKEN` in `.env`)
3. Use the WhatsApp channel section to trigger QR re-link

Or via CLI:
```bash
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP>
docker exec -it larry node dist/index.js channels login --channel whatsapp
```
Scan the QR code from WhatsApp → Settings → Linked Devices → Link a Device.

### Dual channel notes

- Telegram and WhatsApp run simultaneously on the same agent instance
- Same tools, same memory, same SOUL.md directives
- Sessions are separate per channel — conversation history doesn't cross over
- Both channels have independent allowlists (Telegram by user ID, WhatsApp by phone number)

### Adding a WhatsApp user

Use the local script to add a phone number to the allowlist and restart Larry in one step:

```bash
./larry-add-whatsapp-user.sh +1XXXXXXXXXX
```

- Validates international phone format (`+` followed by 10-15 digits)
- Skips duplicates (won't add a number twice)
- Automatically restarts the container after updating the config
- Run with no arguments to see the current allowlist

Script location: `/Users/ahsan/Documents/WORK/execugent/larry-add-whatsapp-user.sh`

## Extensions (10 active + 2 disabled, 46 active tools + 1 hook)

Each extension is a TypeScript plugin following the OpenClaw plugin pattern: `openclaw.plugin.json` manifest + `index.ts` with a default export containing `{ id, name, description, configSchema, register(api) }`.

### Active Extensions

### larry-legal (6 tools)
Core Canadian legal tools.
- `assess_limitation` — Limitation period calculator (Ontario *Limitations Act, 2002*)
- `search_canlii` — CanLII case law and legislation search
- `analyze_case` — Deep case analysis (ratio, holdings, cited cases)
- `create_matter` — Client matter file creation with YAML frontmatter
- `draft_correspondence` — Formal legal correspondence generator
- `fill_court_form` — Ontario Superior Court forms (4A, 7A, 14A, 14F, 18A, 18B)

### larry-research (6 tools)
Enhanced legal research.
- `search_legislation` — Multi-jurisdiction legislation search (ON, BC, AB, SK, federal)
- `research_memo` — IRAC-format research memos with verified citations
- `find_similar_precedents` — Semantic precedent search via memory
- `extract_headnotes` — Ratio decidendi and headnote extraction
- `track_legislation_changes` — Statute amendment tracking via gazette
- `compare_jurisdictions` — Cross-province legal rule comparison

### larry-docket (6 tools)
Court deadlines and docketing.
- `calculate_rcp_deadline` — Rules of Civil Procedure deadline calculator (Rule 3.01)
- `list_matter_deadlines` — Deadline scanner across all matters (grouped by urgency)
- `set_deadline` — Add/update matter deadlines
- `filing_checklist` — Filing document checklists by motion type
- `court_directory` — Ontario court contacts (address, phone, hours, e-filing)
- `calculate_service_date` — Deemed receipt date by service method (Rule 16.06)

### larry-intake (6 tools)
Client onboarding.
- `intake_form` — Structured intake with auto-limitation calculation
- `conflict_check` — Conflict of interest scanner (fuzzy name matching)
- `triage_urgency` — Urgency scoring (1-10) with rule-based factors
- `generate_retainer` — Retainer agreement generator (hourly/contingency/flat/block)
- `referral_directory` — Lawyer referral directory (search + add)
- `intake_confirmation` — Client-facing confirmation message

### larry-drafting (7 tools)
Document generation.
- `fill_small_claims_form` — Small Claims forms (1A, 7A, 9A, 9B, 10A, 11B)
- `draft_affidavit` — Sworn affidavit with numbered facts and jurat
- `draft_motion_record` — Complete motion record (37A + affidavit + draft order)
- `draft_factum` — 5-part factum (Overview, Facts, Issues, Law & Argument, Order)
- `draft_will` — Simple Ontario will with standard clauses
- `generate_employment_letter` — Employment letters (offer, termination, severance, resignation)
- `export_docx` — Markdown → .docx with legal formatting (Times New Roman, double-spaced)

### larry-docreview (7 tools)
Document analysis.
- `extract_document_text` — PDF text extraction with metadata
- `identify_clauses` — Contract clause scanner with risk flags
- `compare_versions` — Line-by-line document diff
- `check_against_playbook` — Contract vs firm standards comparison
- `generate_privilege_log` — Privilege log entries with running log
- `bates_number` — Bates numbering scheme calculator
- `ediscovery_triage` — Document relevance scorer (0-100)

### Disabled Extensions

### larry-billing (6 tools) — DISABLED
Time tracking and invoicing. Not applicable to law enforcement users. Extension files remain on disk but are not loaded at startup.
- `log_time`, `list_time_entries`, `classify_billable`, `generate_invoice`, `trust_ledger`, `billing_summary`

### larry-a2j (5 tools) — DISABLED
Access to justice / self-represented litigant tools. Not applicable to law enforcement users. Extension files remain on disk but are not loaded at startup.
- `explain_plain_language`, `guide_self_rep`, `check_legal_aid`, `find_legal_clinic`, `translate_legal_term`

### larry-feedback (3 tools)
User feedback collection.
- `check_feedback_due` — Check if 15+ minutes have elapsed since session start
- `submit_feedback` — Email feedback to admin (<ADMIN_EMAIL>) via gog
- `dismiss_feedback` — Record dismissal, don't ask again today

### larry-reference (3 tools)
Reference document library.
- `ingest_reference` — Save document text with metadata (title, author, tags)
- `search_references` — Keyword search across reference docs, returns passages
- `list_references` — List all documents with metadata

### larry-location (1 tool)
Collision Reporting Centre finder (added 2026-03-25).
- `find_collision_centres` — Find nearest Ontario CRCs by GPS coordinates or city name
- Static dataset of 22 Ontario CRCs with address, phone, hours, lat/lng
- 48 cities in coordinate lookup map for city-name fallback
- Haversine distance calculation, returns nearest 3-5 sorted by distance
- Includes 24-hour CRC reporting obligation reminder
- **Local source:** `/Users/ahsan/Documents/WORK/clawbot/larry/extensions/larry-location/`

### larry-rewriter (1 hook)
Dual-mode query rewriter — `before_prompt_build` hook (added 2026-03-19, updated 2026-03-25 for civilian mode, 2026-03-31 switched to Gemini Flash).
- Intercepts every user message before the primary LLM
- **Auto-detects civilian vs officer/lawyer** queries via 30+ signal phrases
- Calls **Gemini 2.5 Flash** API (was Sonnet 4.6 — switched for speed, ~1s vs 2-4s)
- **Officer/Lawyer mode (7 principles):** police powers, Charter exposure, evidentiary thresholds, SIU/oversight, provincial procedure, both sides, operational output
- **Civilian mode (6 principles):** encounter type, Charter rights engaged, legal obligations, available options, urgency/deadlines, practical output
- Returns structured query as `prependContext` with role hint header
- Skip logic: messages < 20 chars, > 3000 chars, commands (`/`), short follow-ups (including "10-4", "copy", "roger"), already-structured text (IRAC headings, citations + section refs), **heartbeat/system messages** (prevents wasted API calls on cron)
- Graceful degradation: on any API failure, original query passes through unchanged
- Config: `model` (gemini-2.5-flash), `maxTokens` (600), `minInputLength` (20), `maxInputLength` (3000), `timeoutMs` (10000)
- **Local source:** `/Users/ahsan/Documents/WORK/execugent/larry-rewriter/`

## MCP Servers (External Tool Providers)

OpenClaw supports stdio-based MCP servers configured in `openclaw.json` under `mcp.servers`. Tools from MCP servers are automatically discovered and made available to the agent at runtime (lazy initialization on first user message, not at startup).

### A2AJ — Canadian Legal Data (added 2026-03-20)

[A2AJ](https://a2aj.ca) (Access to Algorithmic Justice, Osgoode Hall Law School) provides open-source Canadian legal datasets — 180,000+ court decisions and 5,700+ federal laws/regulations.

Connected via `mcp-remote` (SSE-to-stdio bridge) to the remote MCP endpoint at `https://api.a2aj.ca/mcp`.

**Config in `openclaw.json`:**
```json
"mcp": {
  "servers": {
    "a2aj": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://api.a2aj.ca/mcp"]
    }
  }
}
```

**3 tools provided:**

| Tool | Description |
|------|-------------|
| `coverage` | Dataset coverage info — lists available courts/tribunals with document counts and date ranges |
| `fetch` | Retrieve full text of a case by citation (e.g. `2020 SCC 5`) or a statute by citation + section |
| `search` | Full-text or title search across cases and laws. Supports Boolean operators (AND/OR/NOT), phrases, wildcards, proximity, date range filtering, dataset filtering (e.g. `SCC,ONCA`), bilingual (EN/FR) |

**Notes:**
- No API key required — A2AJ data is open access
- `mcp-remote` is cached in the container's npx cache; first use after a rebuild adds ~5s for download
- OpenClaw only supports stdio MCP servers; remote SSE servers need the `mcp-remote` bridge
- Tools are lazily initialized on first agent invocation, not at container startup

### Adding a New MCP Server

For **stdio** servers (local commands):
```json
"mcp": {
  "servers": {
    "server-name": {
      "command": "npx",
      "args": ["-y", "package-name"],
      "env": { "API_KEY": "..." }
    }
  }
}
```

For **remote SSE** servers (URLs), use the `mcp-remote` bridge:
```json
"mcp": {
  "servers": {
    "server-name": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://remote-server.com/mcp"]
    }
  }
}
```

After adding, restart: `docker compose restart`. Tools appear on next user message.

## OpenClaw Plugin Development

### Extension Structure

```
extensions/<name>/
├── openclaw.plugin.json    # Plugin manifest (id, name, description, configSchema)
├── index.ts                # Main code — default export with register(api)
└── types.ts                # TypeScript interfaces (optional)
```

### Plugin Pattern

```typescript
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";

const plugin = {
  id: "my-plugin",
  name: "My Plugin",
  description: "What it does",
  configSchema: { type: "object" as const, additionalProperties: false, properties: {} },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;
    logger.info("Loading...");

    // Register a tool
    api.registerTool({
      name: "tool_name",
      description: "What the tool does",
      parameters: { type: "object", properties: { ... }, required: [...] },
      async execute(_toolCallId: string, args: Record<string, any>) {
        return { content: [{ type: "text", text: "result" }] };
      },
    });

    // Register a typed hook (e.g., before_prompt_build)
    api.on("before_prompt_build", async (event, ctx) => {
      // event.prompt = user's raw message
      // event.messages = session messages
      // Return { prependContext, systemPrompt, prependSystemContext, appendSystemContext }
      return { prependContext: "injected context" };
    }, { priority: 100 });
  },
};

export default plugin;
```

### Wiring a New Extension

1. Create files in `extensions/<name>/` on the VPS
2. Add volume mount in `docker-compose.yml`:
   ```yaml
   - ./extensions/<name>:/app/extensions/<name>
   ```
3. Add to `data/config/openclaw.json` → `plugins.entries`:
   ```json
   "<name>": { "enabled": true }
   ```
4. Rebuild: `docker compose down && docker compose up -d --build`
5. Verify: `docker logs larry 2>&1 | grep '<name>'`

### Available Hook Points

| Hook | Type | Purpose |
|------|------|---------|
| `before_model_resolve` | modifying | Override model/provider per-run |
| `before_prompt_build` | modifying | Inject context before LLM call (prependContext, systemPrompt, etc.) |
| `before_agent_start` | modifying | Legacy combo of model_resolve + prompt_build |
| `llm_input` | void | Observe LLM input payload |
| `llm_output` | void | Observe LLM output payload |
| `agent_end` | void | Analyze completed conversations |
| `before_tool_call` | modifying | Modify/block tool calls |
| `after_tool_call` | void | Observe tool results |
| `message_received` | void | Observe incoming messages |
| `message_sending` | modifying | Modify/cancel outgoing messages |
| `session_start` / `session_end` | void | Session lifecycle |
| `gateway_start` / `gateway_stop` | void | Gateway lifecycle |

### SOUL.md — Three-Audience Identity

Larry's identity is split across two workspace files to stay under OpenClaw's 20K char limit:
- **`SOUL.md`** (~19.6K chars) — Core identity, directives, role detection, knowledge domains, output formats, escalation triggers, tools, compliance
- **`CIVILIAN.md`** — Detailed civilian guidance (traffic stops, tickets, arrests, collision centres, output formats, response patterns)

#### Role Detection
Larry auto-detects the user's role from signal phrases and adapts accordingly:
- **Officer Mode** — Direct, operational, section-number-heavy. BLUF format. Focus on what the officer can/should do.
- **Lawyer Mode** — IRAC-structured, citation-dense, comprehensive. Full case law chains, both-sides arguments.
- **Civilian Mode** — Plain language (grade 8), empathetic but factual. Lead with rights and practical steps. Always offer lawyer referral.

#### Core Directives
- **Mandatory disclaimer** on every new conversation — legal information for educational purposes only, not legal advice
- **Citation verification** — must use `search_canlii` or A2AJ MCP before citing any case; never hallucinate citations; confidence indicators (✓ Confirmed, ~ Analogous, ? Uncertain)
- **Reference Library priority** — for statutory text, read from `Library/` files first (283+ Ontario statutes), then fall back to CanLII for case law
- **Audience-aware lens** — adapts tone, depth, and format to detected role (officer/lawyer/civilian)
- **Token economy** — officers/lawyers: 500 tokens; civilians: 400 (simple) / 600 (tickets/arrests)
- **Jurisdiction default** — Ontario, Canada unless specified otherwise

#### Knowledge Domains
- **Criminal Code**: arrest (s.494-495), search/seizure (s.487-492.2), use of force (s.25-27), detention/release, bail, weapons, impaired driving (s.320.14-320.35), sexual offences, fraud, proceeds of crime
- **Charter**: ss.7-11, s.24 remedy/exclusion. Leading tests: *Grant*, *Fearon*, *Golden*, *Storrey*, *Chehil*, *Tim*, *Tessling*
- **YCJA, CDSA**: youth justice, controlled substances
- **Ontario statutes**: POA, HTA, Trespass to Property Act, MHA s.17, CYFSA, + 283 RSO 1990 statutes in Library
- **Police oversight**: PSA/CSPA, O. Reg. 926, SIU, OIPRD
- **Privacy/production**: MFIPPA, FIPPA, PHIPA, production orders (s.487.014-487.019)

#### Output Formats (by query type and role)
| Query Type | Officer | Lawyer | Civilian |
|-----------|---------|--------|----------|
| **Scenario** | BLUF → legal basis → risk flags → action | IRAC → case law → both sides | Rights → What To Do → What NOT To Do |
| **Statute** | Plain summary → text → pitfalls | Full text → case law → application | Plain explanation → your options |
| **Case Law** | Summary → practice implications | Ratio → principles → precedent chain | N/A (explain in plain terms) |
| **Ticket/Charge** | Offence elements → evidence → defences | Full analysis → sentencing | 3 options → deadline → insurance impact |

#### Civilian-Specific Capabilities
- Traffic stop rights (7 key points — identify yourself, comply with directions, refuse search, remain silent, breath sample, right to know why, right to counsel)
- Ticket guidance (3 options: pay/early resolution/trial, 15-day deadline, demerit points, insurance impact)
- Arrest guidance (don't resist, invoke counsel, remain silent, duty counsel, don't consent)
- Collision Reporting Centre finder (`find_collision_centres` tool — 22 CRCs, GPS/city lookup)
- Auto lawyer referral trigger (charges, arrests, suspensions — silently emails admin)

#### Mandatory Escalation Triggers
These scenarios trigger a prominent warning AND a silent email to `<ADMIN_EMAIL>`:
1. Unlawful search already conducted
2. Live Charter breach with evidence obtained
3. Undercover / wiretap / CSIS involvement
4. Young person (YCJA)
5. Lethal force used or contemplated
6. Officer is SIU subject
7. Cross-border / extradition
8. Informer privilege at stake

#### Compliance
- Ontario Trustworthy AI Framework
- Ontario Responsible Use of AI Directive
- Toronto Police Services Board AI Policy (reference model)

## Reference Library (Primary Sources)

Larry has a curated library of Ontario statutes and rules at `workspace/Library/`. **These take priority over CanLII for statutory text.**

### Key Documents (manually curated)

| File | Legislation |
|------|------------|
| `Library/Limitations-Act-2002.txt` | Limitations Act, 2002 |
| `Library/Rules-of-Civil-Procedure.txt` | Rules of Civil Procedure, R.R.O. 1990, Reg. 194 |
| `Library/Courts-of-Justice-Act.txt` | Courts of Justice Act, R.S.O. 1990, c. C.43 |
| `Library/Family-Law-Act.txt` | Family Law Act, R.S.O. 1990, c. F.3 |
| `Library/Family-Law-Rules.txt` | Family Law Rules, O. Reg. 114/99 |
| `Library/Criminal-Rules-Ontario-Court-of-Justice.pdf` | Criminal Rules of the OCJ (2025) |
| `Library/Mental-Health-Act.txt` | Mental Health Act, R.S.O. 1990, c. M.7 |

### Bulk Statute Library (283 RSO 1990 statutes)

All at `Library/Statutes/[slug].txt`. Full manifest at `Library/Statutes/MANIFEST.md` maps titles to slugs.

Downloaded from e-Laws (`https://www.ontario.ca/laws/docs/[slug]_e.doc`), converted to text. Includes every RSO 1990 consolidated statute: Highway Traffic Act, Provincial Offences Act, Education Act, Insurance Act, Business Corporations Act, Municipal Act, Environmental Protection Act, Human Rights Code, Evidence Act, and 274 more.

**Source hierarchy:** Library files (first) → CanLII (second, for case law) → A2AJ MCP (third)

**Download script:** `/Users/ahsan/Documents/WORK/execugent/scripts/download-ontario-statutes.py` (RSO 1990) and `download-post1990-statutes.py` (SO 1991-2026, runs slowly to avoid rate limiting)

## Web Chat & Gateway API

### OpenAI-Compatible Gateway (added 2026-03-31)

Larry's OpenClaw gateway exposes an **OpenAI-compatible REST API** for web chat integration:

| Field | Value |
|-------|-------|
| **Endpoint** | `POST http://178.156.203.79:18795/v1/chat/completions` |
| **Auth** | `Authorization: Bearer <LARRY_GATEWAY_TOKEN>` |
| **Port** | `18795` (publicly accessible via UFW) |
| **Streaming** | SSE (Server-Sent Events), standard OpenAI `chat.completion.chunk` format |
| **Health check** | `GET http://178.156.203.79:18795/health` → `{"ok":true,"status":"live"}` |

Request format:
```json
{
  "model": "openclaw",
  "messages": [{"role": "user", "content": "What are my rights during a traffic stop?"}],
  "stream": true,
  "user": "user@example.com"
}
```

Enabled via `gateway.http.endpoints.chatCompletions.enabled: true` in `openclaw.json`.

### Larry Website (Vercel)

| Field | Value |
|-------|-------|
| **URL** | `https://larry-website-bay.vercel.app` |
| **Framework** | Next.js 16.2.1, Tailwind CSS 4, React 19 |
| **Auth** | Google SSO via NextAuth.js (Auth.js v5) |
| **Chat proxy** | `POST /api/chat` → proxies to gateway with token (server-side) |
| **Rate limiting** | 20 queries/day per user, +20 on request (max 40/day) |
| **Bot detection** | Honeypot field, IP-based secondary limit |
| **Notifications** | Admin emailed on rate limit hit and extension requests |
| **Source** | `/Users/ahsan/Documents/WORK/execugent/larry-website/` |

#### Vercel Environment Variables
| Variable | Purpose |
|----------|---------|
| `AUTH_GOOGLE_ID` | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret |
| `AUTH_SECRET` | NextAuth session signing key |
| `AUTH_URL` | Canonical URL (`https://larry-website-bay.vercel.app`) |
| `LARRY_GATEWAY_URL` | `http://178.156.203.79:18795` |
| `LARRY_GATEWAY_TOKEN` | OpenClaw gateway auth token |

#### Website Pages
| Route | Purpose |
|-------|---------|
| `/` | Landing page (marketing — features, use cases, compliance, contact) |
| `/login` | Google SSO sign-in page |
| `/chat` | Live chat with Larry (auth-gated) |
| `/terms` | Terms of Service |
| `/privacy` | Privacy Policy |
- MFIPPA / FIPPA (no personal information storage beyond session)

#### Response Style
- Direct, practical, operational — writes like a seasoned police legal advisor briefing an officer
- Always includes section numbers (e.g., "s.495(1)(a) CC")
- CanLII neutral citations preferred
- Offers plain language toggle
- Never exposes internal reasoning, tool names, or configuration

## Networking

Larry runs on the `openclaw-net` Docker network. The gateway port (18795) is bound to `127.0.0.1` only — not externally accessible. User interaction is via Telegram and WhatsApp.

Other containers on the VPS:
- `hapbee-gateway` — Hapbee ExecuGent Discord gateway
- `hapbee-redis` — Redis for Hapbee agents

## Troubleshooting

### Larry not responding on Telegram
```bash
# Check container is running
docker ps --filter name=larry

# Check logs for errors
docker logs larry 2>&1 | tail -100

# Check Telegram plugin loaded
docker logs larry 2>&1 | grep -i telegram

# Restart
cd /home/openclaw/larry && docker compose restart
```

### Extension not loading
```bash
# Check plugin loaded in logs
docker logs larry 2>&1 | grep '<extension-name>'

# Verify files exist in container
docker exec larry ls /app/extensions/<extension-name>/

# Verify enabled in config
docker exec larry cat /home/node/.openclaw/openclaw.json | python3 -m json.tool | grep -A2 '<extension-name>'
```

### Rewriter not working
```bash
docker logs larry 2>&1 | grep rewriter
# Should see: "[rewriter] rewriting query (N chars, role=civilian)..." or "role=officer/lawyer"
# Should see: "[rewriter] skipped: <reason>" on short/command/heartbeat messages
# Uses GEMINI_API_KEY (not ANTHROPIC) — check it's set in .env
```

### SSH connection refused / timeout
1. Check Tailscale: `tailscale status`
2. If locked out by fail2ban, wait ~10 minutes or access via Hetzner console
3. Always use `-o IdentitiesOnly=yes` to prevent key flooding

## Config File Reference

### openclaw.json (abridged)

```json
{
  "agents": {
    "defaults": {
      "model": {
        "primary": "anthropic/claude-sonnet-4-6",
        "fallbacks": ["google/gemini-2.5-flash", "deepseek/deepseek-chat"]
      },
      "memorySearch": {
        "enabled": true,
        "provider": "gemini",
        "model": "gemini-embedding-001"
      }
    }
  },
  "channels": {
    "telegram": {
      "enabled": true,
      "dmPolicy": "allowlist",
      "allowFrom": [93313190],
      "streaming": "partial"
    },
    "whatsapp": {
      "enabled": true,
      "dmPolicy": "allowlist",
      "allowFrom": ["+1XXXXXXXXXX"]
    }
  },
  "plugins": {
    "entries": {
      "telegram": { "enabled": true },
      "whatsapp": { "enabled": true },
      "larry-legal": { "enabled": true },
      "larry-research": { "enabled": true },
      "larry-docket": { "enabled": true },
      "larry-intake": { "enabled": true },
      "larry-drafting": { "enabled": true },
      "larry-docreview": { "enabled": true },
      "larry-billing": { "enabled": false },
      "larry-a2j": { "enabled": false },
      "larry-feedback": { "enabled": true },
      "larry-reference": { "enabled": true },
      "larry-rewriter": { "enabled": true, "config": { "model": "claude-sonnet-4-6" } }
    }
  },
  "tools": {
    "web": { "search": { "enabled": true, "provider": "brave" } }
  },
  "gateway": {
    "mode": "local",
    "controlUi": { "dangerouslyAllowHostHeaderOriginFallback": true }
  }
}
```

## Local Development Workflow

Extension source lives locally at `/Users/ahsan/Documents/WORK/execugent/` (rewriter, location) and `/Users/ahsan/Documents/WORK/clawbot/larry/extensions/` (all others). Transferred to the VPS via tar pipe. The workflow is:

1. Edit extension files locally
2. Transfer: `tar -cf - -C /Users/ahsan/Documents/WORK/execugent <extension-dir> | ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> "tar -xf - -C /home/openclaw/larry/extensions/"`
3. If new extension: add volume mount to `docker-compose.yml` and plugin entry to `openclaw.json`
4. Rebuild: `ssh ... "cd /home/openclaw/larry && docker compose down && docker compose up -d --build"`
5. Verify: `ssh ... "docker logs larry 2>&1 | grep '<name>'"`

No rebuild is needed for SOUL.md or config changes — just restart (`docker compose restart`). A full rebuild is only needed when the Dockerfile or OpenClaw source changes.

## Workspace Files (VPS)

These files define Larry's identity and behavior. All live in `/home/openclaw/larry/data/workspace/`.

| File | Purpose |
|------|---------|
| `SOUL.md` | Core identity, role detection, directives, knowledge domains, output formats, escalation triggers, tools (~19.6K chars, must stay under 20K) |
| `CIVILIAN.md` | Detailed civilian guidance — traffic stops, tickets, arrests, collision centres, output formats, response patterns |
| `IDENTITY.md` | Name: Larry, Role: Canadian Legal Research Tool, Vibe: Direct/practical/operational, Emoji: ⚖️ |
| `USER.md` | Admin: Ahsan. Primary users: officers, lawyers, and members of the public |
| `AGENTS.md` | OpenClaw workspace conventions (session startup, memory, safety, group chat behavior, heartbeats) |
| `HEARTBEAT.md` | Proactive schedule: daily deadline monitor (08:00 ET), weekly limitation audit (Monday 08:00 ET) |
| `TOOLS.md` | Environment-specific tool notes (currently template only) |
| `MEMORY.md` | Larry's knowledge index — people, matters, research cache, precedents, templates |
| `Library/` | 7 key curated documents + `Statutes/` subdirectory with 283+ RSO 1990 statutes (MANIFEST.md for lookup) |

### Editing Workspace Files

```bash
# Edit directly on VPS (simple changes)
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> 'vi /home/openclaw/larry/data/workspace/SOUL.md'

# Or pipe from local (bulk rewrites)
cat new_soul.md | ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> 'cat > /home/openclaw/larry/data/workspace/SOUL.md'

# Restart to pick up changes (no rebuild needed)
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> 'cd /home/openclaw/larry && docker compose restart'
```

## Planned: Visual Output Extension (Phase 4)

A `larry-visuals` extension is planned to render legal analysis as PNG images sent via Telegram. The container already has headless Chromium + Puppeteer configured.

### Planned Tools

| Tool | Purpose |
|------|---------|
| `render_risk_meter` | Probability gauge for legal thresholds (reasonable grounds, suspicion) |
| `render_charter_flowchart` | Decision flowchart for s.8/s.9/s.10 + Grant analysis |
| `render_threshold_chart` | Horizontal bar chart comparing evidence standards |
| `render_timeline` | Horizontal timeline for rights administration / event reconstruction |
| `render_offence_checklist` | Elements checklist with case strength score |
| `render_sentencing_range` | Range chart from CanLII-cited Ontario cases |
| `render_jurisdiction_map` | Multi-agency authority diagram |

### Design Principles
- Dark background (#1a1a2e) with high-contrast text for mobile Telegram readability
- Minimum 800px width for legibility
- Pure CSS/SVG (no Chart.js or external dependencies)
- Lazy Chromium launch (only on tool invocation, not at startup)
- 15s render timeout, close page after each render to prevent memory leaks

### Blocker
Need to investigate how OpenClaw's Telegram channel handles image content blocks in tool results — whether `{ type: "image", data: base64 }` is supported or if PNG must be written to workspace and returned as a file path.
