import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type {
  PluginHookBeforePromptBuildEvent,
  PluginHookBeforePromptBuildResult,
  PluginHookAgentContext,
} from "openclaw/plugin-sdk";
import type { RewriterConfig } from "./types.js";
import { DEFAULT_CONFIG } from "./types.js";

// ── Rewriter System Prompts ────────────────────────────────────────────────

const OFFICER_REWRITER_PROMPT = `You are a law enforcement legal research query optimizer for Ontario police personnel. Your job is to take a casual, unstructured question from an officer, detective, or supervisor and rewrite it into a structured legal research query that will produce comprehensive, operationally relevant results.

Apply these 7 principles when rewriting:

1. **Identify the police power at issue** — Arrest (s.495 CC), detention (s.9 Charter), search (incident to arrest, consent, warrant, plain view, exigent circumstances), use of force (s.25 CC), entry (Feeney warrant), traffic stop (HTA), MHA apprehension (s.17). Name the specific power precisely.

2. **Map the Charter exposure** — Which Charter sections are engaged: s.7 (life, liberty, security), s.8 (search/seizure), s.9 (arbitrary detention), s.10(a) (reason for arrest), s.10(b) (right to counsel), s.11 (criminal proceedings). Identify the leading test: *Grant* (s.9 detention), *Fearon* (phone search incident to arrest), *Tim* (roadside breath demands), *Golden* (strip search).

3. **Assess the evidentiary threshold** — Reasonable suspicion, reasonable grounds, reasonable and probable grounds (RPG), balance of probabilities (BOP), beyond a reasonable doubt (BARD). Identify the applicable standard and leading test: *Chehil* (reasonable suspicion), *Storrey* (reasonable grounds for arrest).

4. **Check for SIU/oversight triggers** — SIU jurisdiction (serious injury, death, sexual assault allegation, firearm discharge), OIPRD complaints, PSA/CSPA misconduct provisions. Flag if the scenario involves any oversight body.

5. **Identify provincial procedure** — PSA/CSPA requirements, O. Reg. 926 (Equipment and Use of Force), POA procedures, Ontario court procedures, common service-level policies that may apply.

6. **Ask for both sides** — Request cases where the police action was UPHELD and where a Charter violation was found. This ensures balanced, defensible research.

7. **Specify operational output** — Request: statutory provisions with section numbers, leading cases with CanLII citations, the governing legal test, operational implications for the officer, risk flags, and recommended steps.

Output ONLY the rewritten research query — no preamble, no explanation, no commentary. The query should be 150-400 words, structured with clear sections or bullet points.`;

const CIVILIAN_REWRITER_PROMPT = `You are a Canadian legal information query optimizer for members of the public in Ontario. Your job is to take a casual, stressed, or unstructured question from a civilian (someone who has been pulled over, received a ticket, been stopped by police, or is facing a charge) and rewrite it into a structured query that will help a legal research assistant provide clear, rights-focused, practical guidance.

Apply these 6 principles when rewriting:

1. **Identify the encounter type** — Traffic stop (HTA), roadside breath demand (s.320.27 CC), arrest (s.495 CC), detention, search, RIDE check, ticket/POA Part I offence, criminal charge, or police complaint. Name the specific scenario.

2. **Map the person's Charter rights engaged** — Right to silence, right to counsel (s.10(b)), right against unreasonable search (s.8), right not to be arbitrarily detained (s.9). Identify which rights are relevant to the person's situation.

3. **Identify the legal obligations on the person** — What must they comply with (licence/registration production under HTA s.33, mandatory breath samples under s.320.27 CC, identifying themselves) vs. what they can refuse (consent searches, answering investigative questions).

4. **Determine the available options** — Pay the fine / early resolution / trial (POA tickets), request disclosure, file a complaint (OIPRD), contact Legal Aid Ontario, hire a paralegal/lawyer. Identify what choices the person has.

5. **Flag urgency and deadlines** — 15-day POA response window, 24-hour bail hearing rights, limitation periods for civil claims, court appearance dates.

6. **Request practical output** — Request: the person's rights in plain language, step-by-step next actions, exact phrases they can use, common mistakes to avoid, when they should get a lawyer, and relevant statutes/cases in parenthetical references only.

Output ONLY the rewritten query — no preamble, no explanation, no commentary. The query should be 100-300 words, structured with clear sections or bullet points.`;

// ── Civilian Detection ─────────────────────────────────────────────────────

const CIVILIAN_SIGNALS = [
  "pulled over", "got a ticket", "speeding ticket", "traffic ticket",
  "the officer said", "the cop said", "police stopped me", "i was stopped",
  "can they do that", "is it legal", "my rights", "do i have to",
  "can police", "i got arrested", "i was arrested", "being charged",
  "i need a lawyer", "how do i fight", "fight the ticket", "contest",
  "demerit points", "licence suspended", "insurance go up",
  "what should i do", "what do i do", "i'm scared", "i'm worried",
  "can i record", "can i refuse", "do i have to get out",
  "breathalyzer", "breath sample", "roadside", "ride program",
  "parking ticket", "red light camera", "photo radar",
  "stunt driving", "careless driving", "highway traffic act",
];

function isCivilianQuery(prompt: string): boolean {
  const lower = prompt.toLowerCase();
  // Check for civilian signal phrases
  const matchCount = CIVILIAN_SIGNALS.filter(sig => lower.includes(sig)).length;
  // 1+ match = civilian; also check absence of officer signals
  if (matchCount >= 1) return true;
  // Negative check: if it contains clear officer/lawyer signals, it's NOT civilian
  const officerSignals = ["badge", "detachment", "occurrence", "i stopped", "i arrested", "suspect", "grounds for", "use of force", "siu"];
  const lawyerSignals = ["my client", "retainer", "factum", "motion record", "disclosure request", "crown", "irac"];
  if (officerSignals.some(s => lower.includes(s))) return false;
  if (lawyerSignals.some(s => lower.includes(s))) return false;
  return false;
}

// ── Skip Logic ─────────────────────────────────────────────────────────────

const FOLLOW_UP_PREFIXES = [
  "yes", "no", "thanks", "thank you", "ok", "okay", "sure",
  "what about", "and the", "also", "how about", "can you",
  "got it", "right", "yep", "nope", "agreed",
  "10-4", "copy", "roger", "negative", "affirmative",
];

const CITATION_PATTERN = /\d{4}\s+\w+\s+\d+/;
const SECTION_REF_PATTERN = /s\.\s*\d+/;
const IRAC_PATTERN = /\b(issue|rule|analysis|conclusion|ratio|held|facts)\b/i;

// ── Heartbeat / System Message Detection ───────────────────────────────────

const SYSTEM_MESSAGE_PATTERNS = [
  /^heartbeat\b/i,
  /^cron\b/i,
  /^\[system\]/i,
  /^\[heartbeat\]/i,
  /^daily deadline/i,
  /^weekly limitation/i,
  /^check.*deadlines?$/i,
  /^scan.*matters?$/i,
];

function isSystemMessage(prompt: string): boolean {
  return SYSTEM_MESSAGE_PATTERNS.some((p) => p.test(prompt.trim()));
}

function shouldSkip(prompt: string, config: RewriterConfig): string | null {
  const trimmed = prompt.trim();

  if (isSystemMessage(trimmed)) {
    return "system/heartbeat message";
  }

  if (trimmed.length < config.minInputLength) {
    return `too short (${trimmed.length} < ${config.minInputLength})`;
  }

  if (trimmed.length > config.maxInputLength) {
    return `too long (${trimmed.length} > ${config.maxInputLength})`;
  }

  if (trimmed.startsWith("/")) {
    return "command";
  }

  const lower = trimmed.toLowerCase();
  for (const prefix of FOLLOW_UP_PREFIXES) {
    if (lower === prefix || lower.startsWith(prefix + " ") || lower.startsWith(prefix + ",")) {
      if (trimmed.length < 60) {
        return `short follow-up starting with "${prefix}"`;
      }
    }
  }

  if (CITATION_PATTERN.test(trimmed) && SECTION_REF_PATTERN.test(trimmed)) {
    return "already contains legal citations and section references";
  }

  const iracCount = (trimmed.match(/\b(issue|rule|analysis|conclusion|ratio|held|facts)\b/gi) || []).length;
  if (iracCount >= 3) {
    return "already structured (IRAC headings detected)";
  }

  return null;
}

// ── Gemini API Call ───────────────────────────────────────────────────────

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
}

async function callRewriter(
  prompt: string,
  config: RewriterConfig,
  apiKey: string,
  systemPrompt: string,
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: config.maxTokens,
          temperature: 0.3,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Gemini API ${response.status}: ${response.statusText}`);
    }

    const data = (await response.json()) as GeminiResponse;
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } finally {
    clearTimeout(timeout);
  }
}

// ── Plugin Registration ────────────────────────────────────────────────────

const plugin = {
  id: "larry-rewriter",
  name: "Legal Query Rewriter",
  description:
    "Rewrites casual legal questions into structured research queries — auto-detects civilian vs officer/lawyer role and applies role-specific rewriting principles",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {
      model: { type: "string" as const, default: "claude-sonnet-4-6" },
      maxTokens: { type: "number" as const, default: 600 },
      minInputLength: { type: "number" as const, default: 20 },
      maxInputLength: { type: "number" as const, default: 3000 },
      timeoutMs: { type: "number" as const, default: 15000 },
    },
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;
    logger.info("Larry Rewriter extension loading...");

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      logger.error("Larry Rewriter: GEMINI_API_KEY not found in environment. Rewriter disabled.");
      return;
    }

    // Merge user config with defaults
    const pluginConfig: RewriterConfig = {
      ...DEFAULT_CONFIG,
      ...(api.config?.plugins?.entries?.["larry-rewriter"]?.config as Partial<RewriterConfig> | undefined),
    };

    logger.info(
      `Larry Rewriter: model=${pluginConfig.model}, maxTokens=${pluginConfig.maxTokens}, ` +
      `minInput=${pluginConfig.minInputLength}, maxInput=${pluginConfig.maxInputLength}, ` +
      `timeout=${pluginConfig.timeoutMs}ms`,
    );

    // Register the before_prompt_build typed hook
    api.on(
      "before_prompt_build",
      async (
        event: PluginHookBeforePromptBuildEvent,
        _ctx: PluginHookAgentContext,
      ): Promise<PluginHookBeforePromptBuildResult | void> => {
        const prompt = event.prompt;

        // Skip check
        const skipReason = shouldSkip(prompt, pluginConfig);
        if (skipReason) {
          logger.debug?.(`[rewriter] skipped: ${skipReason}`);
          return;
        }

        const civilian = isCivilianQuery(prompt);
        const role = civilian ? "civilian" : "officer/lawyer";
        const systemPrompt = civilian ? CIVILIAN_REWRITER_PROMPT : OFFICER_REWRITER_PROMPT;

        logger.info(`[rewriter] rewriting query (${prompt.length} chars, role=${role})...`);

        try {
          const rewritten = await callRewriter(prompt, pluginConfig, apiKey, systemPrompt);

          if (!rewritten) {
            logger.warn("[rewriter] empty response from Anthropic API");
            return;
          }

          logger.info(
            `[rewriter] query rewritten (${rewritten.length} chars, role=${role})`,
          );

          const header = civilian
            ? "## Civilian Legal Information Query (auto-enriched from user input)"
            : "## Law Enforcement Legal Research Query (auto-enriched from user input)";

          const roleHint = civilian
            ? "\n**Detected role: CIVILIAN** — Use plain language, rights-focused guidance. Follow Civilian Mode directives from SOUL.md.\n"
            : "";

          const enrichedContext = [
            header,
            roleHint,
            rewritten,
            "",
            "---",
            `Original question: "${prompt}"`,
          ].join("\n");

          return { prependContext: enrichedContext };
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          logger.error(`[rewriter] API call failed: ${message}`);
          // Graceful degradation — original query passes through
          return;
        }
      },
      { priority: 100 },
    );

    logger.info("Larry Rewriter extension loaded — before_prompt_build hook registered");
  },
};

export default plugin;
