<div align="center">

<img src="docs/media/larry_video_1_small.gif" alt="Larry answering a legal research question on WhatsApp" width="320"/>

# Larry — Canadian Legal Research Assistant

**Ask a legal question on WhatsApp. Get a cited research memo back.**

![WhatsApp](https://img.shields.io/badge/Front_end-WhatsApp-25D366?logo=whatsapp&logoColor=white)
![Telegram](https://img.shields.io/badge/Also-Telegram-26A5E4?logo=telegram&logoColor=white)
![OpenClaw](https://img.shields.io/badge/Engine-OpenClaw-d94a38)
![Claude](https://img.shields.io/badge/LLM-Claude_Sonnet-D97757?logo=anthropic&logoColor=white)
![Gemini](https://img.shields.io/badge/Rewriter-Gemini_Flash-8E75B2?logo=googlegemini&logoColor=white)
![CanLII](https://img.shields.io/badge/Case_law-CanLII-8a1c1c)
![A2AJ](https://img.shields.io/badge/Open_data-A2AJ-1f4e79)
![Docker](https://img.shields.io/badge/Deploy-Docker-2496ED?logo=docker&logoColor=white)
![TypeScript](https://img.shields.io/badge/Plugins-TypeScript-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Web-Next.js-000000?logo=nextdotjs&logoColor=white)

</div>

---

## What is Larry?

Larry is a legal research and decision-support assistant for **Canadian, and especially Ontario, law**. A lawyer messages him on **WhatsApp** (or Telegram, or the web chat) the way they would message a junior associate. Behind the chat window, an **OpenClaw** agent engine does the work:

1. It rewrites and structures the question.
2. It searches **CanLII** and the open **A2AJ** database (180,000+ decisions, 5,700+ federal laws).
3. It checks statutory text against a local library of consolidated Ontario statutes.
4. It verifies every citation, then returns a structured memo with the authorities, the analysis and the gaps in the facts.

Larry serves three audiences and adapts tone and depth to each:

| Audience | Typical use |
|----------|-------------|
| **Lawyers** (criminal defence, Crown, civil litigation) | Charter challenges, limitation periods, equalization, precedent searches, factums, affidavits |
| **Ontario police personnel** | Police powers, grounds for arrest and search, evidentiary thresholds, oversight |
| **Members of the public** | Traffic stops, tickets, police encounters: rights, options, deadlines |

> Larry is a research aid. He is not a lawyer and does not give legal advice. Verify citations before relying on them.

## How it works

```mermaid
flowchart LR
    L["Lawyer<br/>WhatsApp / Telegram / Web"] -->|question| G["OpenClaw gateway<br/>(Docker)"]
    G --> R["larry-rewriter<br/>Gemini Flash<br/>detects role, structures query"]
    R --> A["OpenClaw agent<br/>Claude Sonnet<br/>46 tools in 12 plugins"]
    A <--> C["CanLII<br/>search_canlii, analyze_case"]
    A <--> J["A2AJ MCP<br/>180K+ decisions<br/>5.7K federal laws"]
    A <--> S["Statute library<br/>283+ Ontario statutes"]
    A --> M["Cited research memo<br/>.docx / chat reply"]
    M --> L
```

| Layer | Technology |
|-------|-----------|
| **Front end** | WhatsApp, through OpenClaw's built-in WhatsApp Web (Baileys) channel. No Meta Business account or per-message API cost. Telegram bot and a Next.js web chat sit alongside it. |
| **Engine** | [OpenClaw](https://github.com/openclaw/openclaw) running in Docker, with the plugins in `extensions/`. |
| **Models** | Claude Sonnet as the primary model. Gemini 2.5 Flash rewrites queries (about 1s). Gemini and DeepSeek are fallbacks. |
| **Sources** | CanLII, A2AJ (open data from Osgoode Hall Law School), and the local Ontario statute library, which takes priority for statutory text. |

## Example

A criminal defence lawyer asks:

> *Client stopped for a broken tail light. Officer smelled marijuana and searched the trunk without consent. 2 kg of cocaine. No s. 10(b) caution before the search. Can we get it excluded?*

Larry runs parallel searches on s. 8 odour-based searches, s. 10(b) and the *Grant* exclusion test. He then returns a memo with:

- An executive summary and the facts as instructed
- Critical factual gaps to chase: was the search under s. 12(3) of the *Cannabis Control Act*, incident to arrest, or at common law?
- A s. 8 analysis with the statutory text quoted and the leading authorities (*Caslake*, *Hosang*, and recent ONCA decisions)
- A s. 10(b) analysis and a s. 24(2) *Grant* analysis
- A verification line: **Citations Verified ✓ via A2AJ**

Full sample memos are in [`demos/`](demos):

| Memo | Topic |
|------|-------|
| [Q1: Charter exclusion](demos/Q1-Charter-Exclusion-Memo.md) | ss. 8, 10(b), 24(2): cannabis-odour vehicle search |
| [Q2: Limitation period](demos/Q2-Limitation-Period-Analysis.md) | Discovery under ss. 4 and 5 of the *Limitations Act, 2002* |
| [Q3: Matrimonial home](demos/Q3-Matrimonial-Home-Equalization.md) | *Family Law Act* equalization |

## Capabilities

| Plugin | What it does |
|--------|--------------|
| `larry-legal` | CanLII search, case analysis, limitation calculator, matter files, correspondence, Superior Court forms |
| `larry-research` | Multi-jurisdiction legislation search, IRAC research memos, headnotes, precedent search, province comparison |
| `larry-drafting` | Factums, affidavits, motion records, small claims forms, wills, employment letters, `.docx` export |
| `larry-docket` | Rules of Civil Procedure deadlines, service dates, filing checklists, court directory |
| `larry-intake` | Client intake, conflict check, urgency triage, retainer generation |
| `larry-docreview` | Clause scanner, document diff, playbook check, privilege log, Bates numbering, e-discovery triage |
| `larry-reference` | Ingest and search a private reference library |
| `larry-location` | Ontario Collision Reporting Centre finder |
| `larry-feedback` | Collects user feedback |
| `larry-rewriter` | `before_prompt_build` hook that detects the audience and structures the query |
| `larry-billing`, `larry-a2j` | Billing and access-to-justice tools, disabled in the police-facing deployment |

Also built in:
- **Charter analysis** using the leading tests (*Grant*, *Fearon*, *Golden*, *Storrey*)
- **283+ Ontario statutes** in `library/` and the e-Laws download script
- **Role detection**, so officer, lawyer and civilian queries each get the right depth
- An **OpenAI-compatible endpoint** (`POST /v1/chat/completions`) that the web chat uses

## Repository layout

| Path | Contents |
|------|----------|
| `extensions/` | The 12 OpenClaw plugins (TypeScript) |
| `Dockerfile`, `docker-compose.yml` | Container build and deployment |
| `data/workspace/` | Persona and behaviour files (`SOUL.md`, `CIVILIAN.md`, `HEARTBEAT.md`) |
| `data/config/openclaw.example.json` | Redacted config template |
| `website/` | Next.js landing page and web chat |
| `library/` | Ontario statute and rules source documents |
| `demos/` | Sample research memos |
| `scripts/` | Statute download and WhatsApp user helpers |
| `docs/` | [`overview.md`](docs/overview.md) (architecture and tools) and [`operations.md`](docs/operations.md) (running the server) |

## Getting started

```bash
git clone https://github.com/a2ashraf/larry.git && cd larry

cp .env.example .env                                            # provider keys, tokens
cp data/config/openclaw.example.json data/config/openclaw.json  # replace every REDACTED value
export LARRY_ADMIN_EMAIL=you@example.com                        # also replace <ADMIN_EMAIL> in data/workspace/*.md

docker compose up -d --build
```

Then link WhatsApp by scanning the QR code from the container logs. The WhatsApp channel uses an allowlist, so add each lawyer's number with `scripts/larry-add-whatsapp-user.sh`. See [`docs/overview.md`](docs/overview.md#whatsapp-channel) for the details.

The web chat in `website/` is a standard Next.js app. Set `LARRY_GATEWAY_URL` to your gateway and run `npm install && npm run dev`.

**Needs:** Docker, an Anthropic API key, and optionally Gemini, DeepSeek and Brave Search keys.

## Notes

- Hostnames, IPs, phone numbers and keys in `docs/` are placeholders.
- Larry stores no personal information beyond the session, in line with MFIPPA and FIPPA.
- Built on [OpenClaw](https://github.com/openclaw/openclaw). Case law data from [CanLII](https://www.canlii.org) and [A2AJ](https://a2aj.ca). Statutes from Ontario e-Laws.
