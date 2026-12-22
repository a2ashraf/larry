# Larry — Canadian Legal Research Assistant

Larry is a Canadian legal research and decision-support assistant built on [OpenClaw](https://github.com/openclaw/openclaw). He serves Ontario police personnel, lawyers and members of the public via Telegram, WhatsApp and web chat.

| Path | Contents |
|------|----------|
| `extensions/` | OpenClaw plugins (legal, research, docket, intake, drafting, docreview, billing, a2j, feedback, reference, location, rewriter) |
| `Dockerfile`, `docker-compose.yml` | Container build and deployment |
| `data/workspace/` | Persona and behaviour files (SOUL, CIVILIAN, HEARTBEAT) |
| `data/config/openclaw.example.json` | Redacted config template; copy to `openclaw.json` and fill in |
| `website/` | Next.js web chat front end |
| `library/` | Ontario statute and rules source documents |
| `demos/` | Sample research memos |
| `scripts/` | Statute download and user-management helpers |
| `docs/` | Overview and operations guides |

## Setup
1. `cp .env.example .env` and fill in provider keys and tokens.
2. `cp data/config/openclaw.example.json data/config/openclaw.json` and replace every `REDACTED` value.
3. Set `LARRY_ADMIN_EMAIL`, and replace `<ADMIN_EMAIL>` in `data/workspace/*.md`.
4. `docker compose up -d --build`

Hostnames, IPs and keys in `docs/` are placeholders. Larry is a research aid, not legal advice.
