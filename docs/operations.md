# Larry Operations Guide

Quick-reference for managing the Larry legal assistant bot on Hetzner. Fourth OpenClaw instance alongside Sol, Harmoniqa, and Riz-E.

## Container Details

| Field | Value |
|-------|-------|
| **Container name** | `larry` |
| **Telegram bot** | `@larrylaw_bot` |
| **Gateway port** | `127.0.0.1:18795` (localhost only) |
| **Dashboard** | None |
| **Host project dir** | `/home/openclaw/larry/` |
| **Host config** | `~/larry/data/config/openclaw.json` |
| **Host workspace** | `~/larry/data/workspace/` |
| **Docker compose** | `~/larry/docker-compose.yml` |
| **Env file** | `~/larry/.env` |
| **Config inside container** | `/home/node/.openclaw/openclaw.json` |
| **Workspace inside container** | `/home/node/.openclaw/workspace/` |
| **Default model** | `anthropic/claude-sonnet-4-6` |
| **Fallbacks** | `gemini-2.5-flash`, `deepseek-chat` |
| **Docker network** | `openclaw-net` (shared with Sol + Harmoniqa + Riz-E) |
| **Memory limit** | 4G (reservation: 1G) |

## SSH Connection

Same as all other bots — Tailscale only:

```bash
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP>
```

## Common Commands

```bash
# Check container status
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> \
  "docker ps | grep larry"

# View logs (parsed)
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> \
  "docker exec larry bash -c 'cat /tmp/openclaw/openclaw-*.log'" 2>&1 | \
  python3 -c "import sys,json
for l in sys.stdin:
 try:
  d=json.loads(l.strip());lv=d.get('_meta',{}).get('logLevelName','');m=d.get('1','')
  print(f'[{lv}] {m if isinstance(m,str) else json.dumps(m)}')
 except: pass" | tail -40

# Follow logs (raw)
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> \
  "cd ~/larry && docker compose logs -f"

# Restart (reloads .env)
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> \
  "cd ~/larry && docker compose down && docker compose up -d"

# Rebuild + restart
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> \
  "cd ~/larry && docker compose up -d --build"

# Exec into container
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> \
  "docker exec -it larry /bin/bash"

# Read config
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> \
  "cat ~/larry/data/config/openclaw.json"

# Read .env
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> openclaw@<TAILSCALE_IP> \
  "cat ~/larry/.env"
```

## SSH Tunnel (Gateway Access)

```bash
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> \
  -L 18795:127.0.0.1:18795 \
  openclaw@<TAILSCALE_IP>
```

Then open `http://localhost:18795`.

## All Four Tunnels (Sol + Harmoniqa + Riz-E + Larry)

```bash
ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> \
  -L 18789:127.0.0.1:18789 \
  -L 18791:127.0.0.1:18791 \
  -L 18792:127.0.0.1:18792 \
  -L 18793:127.0.0.1:18793 \
  -L 18795:127.0.0.1:18795 \
  openclaw@<TAILSCALE_IP>
```

## File Transfer

Always use `cat | ssh` pattern (NOT scp — triggers fail2ban):

```bash
# Upload a file to Larry's workspace
cat myfile.md | ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> \
  openclaw@<TAILSCALE_IP> 'cat > ~/larry/data/workspace/myfile.md'

# Upload a config file
cat openclaw.json | ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> \
  openclaw@<TAILSCALE_IP> 'cat > ~/larry/data/config/openclaw.json'

# Upload extension file
cat index.ts | ssh -o IdentitiesOnly=yes -i ~/.ssh/<SSH_KEY> \
  openclaw@<TAILSCALE_IP> 'cat > ~/larry/extensions/larry-legal/index.ts'
```

## Custom Extension: larry-legal

6 tools registered via the `larry-legal` extension at `~/larry/extensions/larry-legal/`:

| Tool | Purpose |
|------|---------|
| `assess_limitation` | Calculate Ontario limitation periods, returns alert level |
| `search_canlii` | Search Canadian case law/legislation via CanLII |
| `analyze_case` | Fetch and analyze a court decision from CanLII URL |
| `create_matter` | Create new client matter file with YAML frontmatter |
| `draft_correspondence` | Generate formal legal letters with tone control |
| `fill_court_form` | Generate Ontario court forms (4A, 7A, 14A, 14F, 18A, 18B) |

Extension files:
- `index.ts` — Main plugin with all tool implementations
- `types.ts` — TypeScript type definitions
- `openclaw.plugin.json` — Plugin manifest

## Model Providers

| Provider | Models | API Key Source |
|----------|--------|----------------|
| `anthropic` | claude-sonnet-4-6 (default), claude-opus-4-6 | `ANTHROPIC_API_KEY` env |
| `google` | gemini-2.5-flash, gemini-2.5-pro, gemini-3.1-pro-preview | `GEMINI_API_KEY` env |
| `deepseek` | deepseek-chat | `DEEPSEEK_API_KEY` env |
| `ollama` | qwen3:32b, qwen3:8b, devstral:24b | Mac M4 via Tailscale |

## Persona

Larry is configured as a "Senior Associate" legal assistant via `SOUL.md`:
- Formal, precise, objective — no hedging or filler
- Citation verification mandatory (must use search_canlii before citing)
- Limitation period monitoring on every matter access
- Always includes legal disclaimer
- Responds to nickname: Lar
- Memory organized as: Matters/, Research/, People/, Precedents/, Templates/

## API Keys

All keys stored in `~/larry/.env` on the server:

| Env Var | Service |
|---------|---------|
| `ANTHROPIC_API_KEY` | Anthropic (Claude) |
| `GEMINI_API_KEY` | Google Gemini (embeddings + inference) |
| `DEEPSEEK_API_KEY` | DeepSeek |
| `LARRY_GATEWAY_TOKEN` | OpenClaw gateway auth |
| `TELEGRAM_BOT_TOKEN` | Telegram bot |
| `TELEGRAM_ALLOWED_USERS` | Allowed Telegram user IDs |

## Local Source Files

| Directory | Purpose |
|-----------|---------|
| `/Users/ahsan/Documents/WORK/clawbot/larry/` | All deployment files |
| `/Users/ahsan/Documents/WORK/clawbot/larry/Dockerfile` | Docker image definition |
| `/Users/ahsan/Documents/WORK/clawbot/larry/docker-compose.yml` | Compose config |
| `/Users/ahsan/Documents/WORK/clawbot/larry/.env` | Env template (keys filled on server) |
| `/Users/ahsan/Documents/WORK/clawbot/larry/data/config/openclaw.json` | Agent config |
| `/Users/ahsan/Documents/WORK/clawbot/larry/data/workspace/SOUL.md` | Senior Associate persona |
| `/Users/ahsan/Documents/WORK/clawbot/larry/data/workspace/MEMORY.md` | Knowledge index |
| `/Users/ahsan/Documents/WORK/clawbot/larry/data/workspace/HEARTBEAT.md` | Proactive schedule |
| `/Users/ahsan/Documents/WORK/clawbot/larry/extensions/larry-legal/` | Custom legal tools extension |

## Differences from Other Bots

- **No Zapier MCP bridge** — Larry has different access needs (legal, not e-commerce)
- **Custom extension** — `larry-legal` with 6 legal-specific tools
- **CanLII integration** — Search Canadian case law (needs API key for full functionality)
- **Matter management** — Creates/tracks client matter files with limitation monitoring
- **Court form generation** — Ontario Superior Court forms (4A, 7A, 14A, 14F, 18A, 18B)
