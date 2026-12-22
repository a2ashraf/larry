import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type {
  LarryLegalConfig,
  AlertLevel,
  LimitationResult,
  Jurisdiction,
  SearchType,
  CanliiResult,
  MatterData,
  MatterFile,
  CorrespondenceTone,
  OntarioFormId,
} from "./types.js";
import { ONTARIO_FORMS } from "./types.js";
import * as fs from "fs";
import * as path from "path";

// ─── Limitation Period Rules ─────────────────────────────────────────────────

interface LimitationRule {
  years: number;
  authority: string;
  notice_days?: number;
  notice_authority?: string;
}

const LIMITATION_RULES: Record<string, LimitationRule> = {
  "personal injury": { years: 2, authority: "Limitations Act, 2002, s. 4" },
  "motor vehicle accident": { years: 2, authority: "Limitations Act, 2002, s. 4" },
  "medical malpractice": { years: 2, authority: "Limitations Act, 2002, s. 4" },
  "contract": { years: 2, authority: "Limitations Act, 2002, s. 4" },
  "contract breach": { years: 2, authority: "Limitations Act, 2002, s. 4" },
  "property damage": { years: 2, authority: "Limitations Act, 2002, s. 4" },
  "negligence": { years: 2, authority: "Limitations Act, 2002, s. 4" },
  "defamation": { years: 2, authority: "Limitations Act, 2002, s. 4; Libel and Slander Act, s. 6" },
  "wrongful dismissal": { years: 2, authority: "Limitations Act, 2002, s. 4" },
  "municipal": {
    years: 2,
    authority: "Limitations Act, 2002, s. 4",
    notice_days: 10,
    notice_authority: "Municipal Act, 2001, s. 44(10)",
  },
  "municipal claim": {
    years: 2,
    authority: "Limitations Act, 2002, s. 4",
    notice_days: 10,
    notice_authority: "Municipal Act, 2001, s. 44(10)",
  },
};

const ULTIMATE_LIMITATION_YEARS = 15;

function calculateLimitation(incidentDate: string, claimType: string): LimitationResult {
  const normalizedType = (claimType || "general").toLowerCase().trim();
  const rule = LIMITATION_RULES[normalizedType] || { years: 2, authority: "Limitations Act, 2002, s. 4 (default 2-year basic limitation)" };

  const incident = new Date(incidentDate);
  const limitation = new Date(incident);
  limitation.setFullYear(limitation.getFullYear() + rule.years);

  const now = new Date();
  const diffMs = limitation.getTime() - now.getTime();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  let alertLevel: AlertLevel;
  let message: string;

  if (daysRemaining <= 0) {
    alertLevel = "EXPIRED";
    message = `LIMITATION HAS EXPIRED. The ${rule.years}-year limitation period expired on ${limitation.toISOString().split("T")[0]} (${Math.abs(daysRemaining)} days ago).`;
  } else if (daysRemaining <= 90) {
    alertLevel = "URGENT_WARNING";
    message = `URGENT: Only ${daysRemaining} days remaining until limitation expires on ${limitation.toISOString().split("T")[0]}. Immediate action required.`;
  } else if (daysRemaining <= 180) {
    alertLevel = "CAUTION";
    message = `CAUTION: ${daysRemaining} days remaining until limitation expires on ${limitation.toISOString().split("T")[0]}. Action should be taken promptly.`;
  } else {
    alertLevel = "OK";
    message = `Limitation period expires on ${limitation.toISOString().split("T")[0]} (${daysRemaining} days remaining).`;
  }

  if (rule.notice_days) {
    message += `\n\nNOTE: ${rule.notice_authority} requires ${rule.notice_days} days written notice to the municipality. Verify notice was served.`;
  }

  return {
    claim_type: claimType,
    incident_date: incidentDate,
    limitation_date: limitation.toISOString().split("T")[0],
    days_remaining: daysRemaining,
    alert_level: alertLevel,
    message,
    authority: rule.authority,
  };
}

// ─── CanLII Search ───────────────────────────────────────────────────────────

const CANLII_DB_MAP: Record<string, string> = {
  ON: "on",
  BC: "bc",
  AB: "ab",
  federal: "ca",
};

async function searchCanlii(
  query: string,
  jurisdiction: Jurisdiction,
  type: SearchType,
  apiKey?: string
): Promise<string> {
  const db = CANLII_DB_MAP[jurisdiction] || "on";

  if (apiKey) {
    // Use CanLII API
    const baseUrl = "https://api.canlii.org/v1";
    const searchPath = type === "case"
      ? `/${db}/search`
      : `/${db}/legislationSearch`;

    try {
      const url = `${baseUrl}${searchPath}?query=${encodeURIComponent(query)}&api_key=${apiKey}&resultCount=10`;
      const response = await fetch(url);

      if (!response.ok) {
        return `CanLII API error (${response.status}). Falling back to web search. Try using the xurl tool to search https://www.canlii.org/en/#search/type=${type === "case" ? "decision" : "legislation"}&text=${encodeURIComponent(query)}&jId=${db}`;
      }

      const data = await response.json() as any;
      const results = data.results || data.legislationResults || [];

      if (results.length === 0) {
        return `No ${type} results found on CanLII for "${query}" in jurisdiction ${jurisdiction}.`;
      }

      const formatted = results.slice(0, 10).map((r: any, i: number) => {
        if (type === "case") {
          return `${i + 1}. **${r.title || "Untitled"}**\n   Citation: ${r.citation || "N/A"}\n   Date: ${r.date || "N/A"}\n   URL: https://www.canlii.org${r.path || ""}`;
        } else {
          return `${i + 1}. **${r.title || "Untitled"}**\n   Citation: ${r.citation || "N/A"}\n   URL: https://www.canlii.org${r.path || ""}`;
        }
      });

      return `**CanLII ${type} search results for "${query}" (${jurisdiction}):**\n\n${formatted.join("\n\n")}`;
    } catch (err: any) {
      return `CanLII API request failed: ${err.message}. Try using the xurl tool to search https://www.canlii.org/en/#search/type=${type === "case" ? "decision" : "legislation"}&text=${encodeURIComponent(query)}&jId=${db}`;
    }
  }

  // No API key — return instructions for web-based search
  return `No CanLII API key configured. Use the **xurl** tool to fetch results from:\n\nhttps://www.canlii.org/en/#search/type=${type === "case" ? "decision" : "legislation"}&text=${encodeURIComponent(query)}&jId=${db}\n\nAlternatively, apply for a free CanLII API key at: https://www.canlii.org/en/info/api.html`;
}

// ─── Create Matter ───────────────────────────────────────────────────────────

function createMatterFile(data: MatterData, workspacePath: string): MatterFile {
  const limitation = calculateLimitation(data.incident_date, data.claim_type);
  const sanitizedClient = data.client.replace(/[^a-zA-Z0-9]/g, "_");
  const sanitizedOpposing = data.opposing.replace(/[^a-zA-Z0-9]/g, "_");
  const filename = `${sanitizedClient}_v_${sanitizedOpposing}.md`;
  const mattersDir = path.join(workspacePath, "Matters");
  const filePath = path.join(mattersDir, filename);

  // Ensure Matters directory exists
  if (!fs.existsSync(mattersDir)) {
    fs.mkdirSync(mattersDir, { recursive: true });
  }

  const today = new Date().toISOString().split("T")[0];
  const court = data.court || "Ontario Superior Court of Justice";

  const content = `---
client: ${data.client}
opposing: ${data.opposing}
matter_type: ${data.claim_type}
court: ${court}
court_file_no: ${data.court_file_no || "TBD"}
incident_date: ${data.incident_date}
limitation_date: ${limitation.limitation_date}
status: Intake
next_deadline: ${limitation.limitation_date}
next_deadline_desc: Limitation period expires
retainer_signed: false
---

# ${data.client} v. ${data.opposing} — ${data.claim_type}

## Timeline

- **${data.incident_date}** — Incident date
- **${today}** — Matter opened, initial intake

## Key Issues

*To be determined after initial consultation.*

## Notes

- Limitation period: ${limitation.days_remaining} days remaining (expires ${limitation.limitation_date})
- Authority: ${limitation.authority}
${limitation.alert_level !== "OK" ? `- **${limitation.alert_level}**: ${limitation.message}` : ""}
`;

  fs.writeFileSync(filePath, content, "utf-8");

  return {
    filename,
    path: filePath,
    limitation_date: limitation.limitation_date,
    alert_level: limitation.alert_level,
  };
}

// ─── Court Form Templates ────────────────────────────────────────────────────

function generateFormContent(formId: OntarioFormId, data: Record<string, any>): string {
  const form = ONTARIO_FORMS[formId];
  if (!form) {
    return `Unknown form ID: ${formId}. Available forms: ${Object.keys(ONTARIO_FORMS).join(", ")}`;
  }

  switch (formId) {
    case "4A":
      return generateForm4A(data);
    case "7A":
      return generateForm7A(data);
    case "14A":
      return generateForm14A(data);
    case "14F":
      return generateForm14F(data);
    case "18A":
      return generateForm18A(data);
    case "18B":
      return generateForm18B(data);
    default:
      return `Form ${formId} template not yet implemented.`;
  }
}

function generateForm4A(d: Record<string, any>): string {
  return `# FORM 4A — GENERAL HEADING OF DOCUMENTS
## (Courts of Justice Act, Rules of Civil Procedure, Rule 4.02)

**Court File No.:** ${d.court_file_no || "________________"}

### ${d.court || "ONTARIO SUPERIOR COURT OF JUSTICE"}

**B E T W E E N:**

**${(d.plaintiff || "________________").toUpperCase()}**
${" ".repeat(50)}Plaintiff

— and —

**${(d.defendant || "________________").toUpperCase()}**
${" ".repeat(50)}Defendant

---
*Proceeding commenced at ${d.city || "________________"}*
`;
}

function generateForm7A(d: Record<string, any>): string {
  return `# FORM 7A — REQUEST TO CLERK
## (Courts of Justice Act, Rules of Civil Procedure, Rule 7.01)

**Court File No.:** ${d.court_file_no || "________________"}

### ${d.court || "ONTARIO SUPERIOR COURT OF JUSTICE"}

**B E T W E E N:**

**${(d.plaintiff || "________________").toUpperCase()}**
${" ".repeat(50)}Plaintiff

— and —

**${(d.defendant || "________________").toUpperCase()}**
${" ".repeat(50)}Defendant

## REQUEST TO CLERK

TO THE CLERK OF THE COURT:

I request: ${d.request_type || "(specify the relief requested)"}

${d.request_details || ""}

Date: ${d.date || new Date().toISOString().split("T")[0]}

${d.lawyer_name || "________________"}
${d.lawyer_address || "________________"}
Tel: ${d.lawyer_phone || "________________"}
Fax: ${d.lawyer_fax || "________________"}

Lawyer for the ${d.party || "Plaintiff"}
`;
}

function generateForm14A(d: Record<string, any>): string {
  return `# FORM 14A — STATEMENT OF CLAIM (GENERAL)
## (Courts of Justice Act, Rules of Civil Procedure, Rule 14.01)

**Court File No.:** ${d.court_file_no || "________________"}

### ${d.court || "ONTARIO SUPERIOR COURT OF JUSTICE"}

**B E T W E E N:**

**${(d.plaintiff || "________________").toUpperCase()}**
${" ".repeat(50)}Plaintiff

— and —

**${(d.defendant || "________________").toUpperCase()}**
${" ".repeat(50)}Defendant

## STATEMENT OF CLAIM

**TO THE DEFENDANT(S):**

A LEGAL PROCEEDING HAS BEEN COMMENCED AGAINST YOU by the Plaintiff. The Claim made against you is set out in the following pages.

IF YOU WISH TO DEFEND THIS PROCEEDING, you or an Ontario lawyer acting for you must prepare a Statement of Defence in Form 18A prescribed by the Rules of Civil Procedure, serve it on the Plaintiff's lawyer or, where the Plaintiff does not have a lawyer, serve it on the Plaintiff, and file it, with proof of service, in this court office, WITHIN TWENTY DAYS after this Statement of Claim is served on you, if you are served in Ontario.

If you are served in another province or territory of Canada or in the United States of America, the period for serving and filing your Statement of Defence is forty days. If you are served outside Canada and the United States of America, the period is sixty days.

IF YOU FAIL TO DEFEND THIS PROCEEDING, JUDGMENT MAY BE GIVEN AGAINST YOU IN YOUR ABSENCE AND WITHOUT FURTHER NOTICE TO YOU. IF YOU WISH TO DEFEND THIS PROCEEDING BUT ARE UNABLE TO PAY LEGAL FEES, LEGAL AID MAY BE AVAILABLE TO YOU BY CONTACTING A LOCAL LEGAL AID OFFICE.

## CLAIM

1. The Plaintiff claims:

${d.relief_sought || "   (a) [Specify the relief sought]"}

## FACTS

${d.facts || "2. [Set out the material facts relied upon]"}

Date: ${d.date || new Date().toISOString().split("T")[0]}

${d.lawyer_name || "________________"}
LSUC#: ${d.lsuc_number || "________________"}
${d.firm_name || "________________"}
${d.lawyer_address || "________________"}
Tel: ${d.lawyer_phone || "________________"}
Fax: ${d.lawyer_fax || "________________"}
Email: ${d.lawyer_email || "________________"}

Lawyer for the Plaintiff
`;
}

function generateForm14F(d: Record<string, any>): string {
  return `# FORM 14F — INFORMATION FOR COURT USE
## (Courts of Justice Act, Rules of Civil Procedure, Rule 14.01)

**Court File No.:** ${d.court_file_no || "________________"}

### ${d.court || "ONTARIO SUPERIOR COURT OF JUSTICE"}

**B E T W E E N:**

**${(d.plaintiff || "________________").toUpperCase()}**
${" ".repeat(50)}Plaintiff

— and —

**${(d.defendant || "________________").toUpperCase()}**
${" ".repeat(50)}Defendant

## INFORMATION FOR COURT USE

**1. This proceeding is:** ${d.proceeding_type || "an action"}

**2. Has it been commenced under the Class Proceedings Act, 1992?** ${d.class_proceeding || "No"}

**3. Nature of proceeding:** ${d.nature || "(specify)"}

**4. The claim in this proceeding (if monetary):**
   - is for $ ${d.amount || "________________"}
   - ${d.exceeds_jurisdiction ? "exceeds" : "is within"} the monetary jurisdiction of the court

**5. This proceeding involves:** ${d.involves || "(specify)"}

Date: ${d.date || new Date().toISOString().split("T")[0]}

${d.lawyer_name || "________________"}
Lawyer for the ${d.party || "Plaintiff"}
`;
}

function generateForm18A(d: Record<string, any>): string {
  return `# FORM 18A — STATEMENT OF DEFENCE
## (Courts of Justice Act, Rules of Civil Procedure, Rule 18.01)

**Court File No.:** ${d.court_file_no || "________________"}

### ${d.court || "ONTARIO SUPERIOR COURT OF JUSTICE"}

**B E T W E E N:**

**${(d.plaintiff || "________________").toUpperCase()}**
${" ".repeat(50)}Plaintiff

— and —

**${(d.defendant || "________________").toUpperCase()}**
${" ".repeat(50)}Defendant

## STATEMENT OF DEFENCE

1. The Defendant admits the allegations contained in paragraphs ${d.admitted_paragraphs || "________________"} of the Statement of Claim.

2. The Defendant denies the allegations contained in paragraphs ${d.denied_paragraphs || "________________"} of the Statement of Claim.

3. The Defendant has no knowledge in respect of the allegations contained in paragraphs ${d.no_knowledge_paragraphs || "________________"} of the Statement of Claim.

${d.defence_facts || "4. [Set out the material facts on which the defendant relies for the defence]"}

Date: ${d.date || new Date().toISOString().split("T")[0]}

${d.lawyer_name || "________________"}
LSUC#: ${d.lsuc_number || "________________"}
${d.firm_name || "________________"}
${d.lawyer_address || "________________"}
Tel: ${d.lawyer_phone || "________________"}
Fax: ${d.lawyer_fax || "________________"}
Email: ${d.lawyer_email || "________________"}

Lawyer for the Defendant
`;
}

function generateForm18B(d: Record<string, any>): string {
  return `# FORM 18B — NOTICE OF INTENT TO DEFEND
## (Courts of Justice Act, Rules of Civil Procedure, Rule 18.02)

**Court File No.:** ${d.court_file_no || "________________"}

### ${d.court || "ONTARIO SUPERIOR COURT OF JUSTICE"}

**B E T W E E N:**

**${(d.plaintiff || "________________").toUpperCase()}**
${" ".repeat(50)}Plaintiff

— and —

**${(d.defendant || "________________").toUpperCase()}**
${" ".repeat(50)}Defendant

## NOTICE OF INTENT TO DEFEND

The Defendant intends to defend this proceeding.

Date: ${d.date || new Date().toISOString().split("T")[0]}

${d.lawyer_name || "________________"}
LSUC#: ${d.lsuc_number || "________________"}
${d.firm_name || "________________"}
${d.lawyer_address || "________________"}
Tel: ${d.lawyer_phone || "________________"}
Fax: ${d.lawyer_fax || "________________"}
Email: ${d.lawyer_email || "________________"}

Lawyer for the Defendant
`;
}

// ─── Plugin Registration ─────────────────────────────────────────────────────

const plugin = {
  id: "larry-legal",
  name: "Larry Legal Tools",
  description: "Canadian legal research, drafting, intake triage, and matter management tools",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {
      canliiApiKey: { type: "string" as const },
      defaultJurisdiction: { type: "string" as const },
    },
  },

  register(api: OpenClawPluginApi) {
    const rawConfig = (api.pluginConfig as Record<string, unknown>) || {};
    const config: LarryLegalConfig = {
      canliiApiKey: (rawConfig.canliiApiKey as string) || undefined,
      defaultJurisdiction: (rawConfig.defaultJurisdiction as string) || "ON",
    };
    const logger = api.logger;

    logger.info("Larry Legal extension loading...");

    // ── Tool 1: assess_limitation ──────────────────────────────────────────

    api.registerTool({
      name: "assess_limitation",
      description:
        "Calculate the limitation period for an Ontario civil claim. Returns the limitation date, days remaining, alert level (EXPIRED/URGENT_WARNING/CAUTION/OK), and the governing statutory authority. Use this whenever a client mentions an incident date or when opening a matter file.",
      parameters: {
        type: "object",
        properties: {
          incident_date: {
            type: "string",
            description: "Date of the incident (YYYY-MM-DD format)",
          },
          claim_type: {
            type: "string",
            description:
              "Type of claim: personal injury, motor vehicle accident, medical malpractice, contract, contract breach, property damage, negligence, defamation, wrongful dismissal, municipal, municipal claim",
          },
          jurisdiction: {
            type: "string",
            description: "Jurisdiction (default: ON). Currently only Ontario rules are implemented.",
            enum: ["ON"],
          },
        },
        required: ["incident_date", "claim_type"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const result = calculateLimitation(args.incident_date, args.claim_type);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      },
    });

    // ── Tool 2: search_canlii ──────────────────────────────────────────────

    api.registerTool({
      name: "search_canlii",
      description:
        "Search Canadian case law and legislation via the CanLII database. Returns case citations, dates, and URLs. ALWAYS use this tool to verify a case exists before citing it. If no API key is configured, returns instructions for web-based search via the xurl tool.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search query (case name, legal topic, statute section, etc.)",
          },
          jurisdiction: {
            type: "string",
            description: "Jurisdiction: ON (Ontario), BC (British Columbia), AB (Alberta), federal",
            enum: ["ON", "BC", "AB", "federal"],
          },
          type: {
            type: "string",
            description: "Search type: case (court decisions) or legislation (statutes/regulations)",
            enum: ["case", "legislation"],
          },
        },
        required: ["query"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const jurisdiction = (args.jurisdiction || config.defaultJurisdiction || "ON") as Jurisdiction;
        const searchType = (args.type || "case") as SearchType;
        const result = await searchCanlii(args.query, jurisdiction, searchType, config.canliiApiKey);
        return {
          content: [{ type: "text", text: result }],
        };
      },
    });

    // ── Tool 3: analyze_case ───────────────────────────────────────────────

    api.registerTool({
      name: "analyze_case",
      description:
        "Fetch the full text of a court decision from a CanLII URL and return it for structured analysis. The LLM will then extract: Judge, Counsel, Verdict, Damages, Key Principles (Ratio Decidendi), and Cited Cases. Use after finding a case with search_canlii.",
      parameters: {
        type: "object",
        properties: {
          url: {
            type: "string",
            description: "Full CanLII URL of the decision (e.g., https://www.canlii.org/en/on/onsc/doc/...)",
          },
        },
        required: ["url"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        // This tool fetches the case text. The LLM handles the actual analysis.
        // We return instructions for the LLM to structure its analysis.
        return {
          content: [
            {
              type: "text",
              text: `Please use the **xurl** tool to fetch the full text from: ${args.url}\n\nThen analyze the decision and extract the following structured information:\n\n1. **Case Name & Citation**\n2. **Court**\n3. **Judge(s)**\n4. **Date of Decision**\n5. **Parties** (Plaintiff/Applicant and Defendant/Respondent)\n6. **Counsel** (lawyers for each party)\n7. **Verdict/Disposition**\n8. **Damages Awarded** (if applicable — specify amounts)\n9. **Key Principles / Ratio Decidendi** (numbered list)\n10. **Cited Cases** (list of key authorities relied upon)\n\nPresent the analysis in the structured format above. Cache the result in Research/case_summaries/ for future reference.`,
            },
          ],
        };
      },
    });

    // ── Tool 4: create_matter ──────────────────────────────────────────────

    api.registerTool({
      name: "create_matter",
      description:
        "Create a new client matter file in the Matters/ folder with YAML frontmatter, automatic limitation period calculation, and a running timeline. Use this during intake when a new client or new legal issue is identified.",
      parameters: {
        type: "object",
        properties: {
          client: {
            type: "string",
            description: "Client name (e.g., 'John Smith')",
          },
          opposing: {
            type: "string",
            description: "Opposing party name (e.g., 'Bob Jones')",
          },
          claim_type: {
            type: "string",
            description: "Type of claim (e.g., 'Personal Injury', 'Contract Breach')",
          },
          incident_date: {
            type: "string",
            description: "Date of incident (YYYY-MM-DD format)",
          },
          court: {
            type: "string",
            description: "Court name (default: Ontario Superior Court of Justice)",
          },
          court_file_no: {
            type: "string",
            description: "Court file number if already assigned",
          },
        },
        required: ["client", "opposing", "claim_type", "incident_date"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          // Resolve workspace path — try common OpenClaw workspace locations
          const possiblePaths = [
            "/home/node/.openclaw/workspace",
            process.env.HOME + "/.openclaw/workspace",
            process.cwd() + "/workspace",
          ];

          let workspacePath = possiblePaths[0];
          for (const p of possiblePaths) {
            if (fs.existsSync(p)) {
              workspacePath = p;
              break;
            }
          }

          const result = createMatterFile(args as MatterData, workspacePath);

          let response = `**Matter Created:** ${result.filename}\n\n`;
          response += `- **Path:** ${result.path}\n`;
          response += `- **Limitation Date:** ${result.limitation_date}\n`;
          response += `- **Alert Level:** ${result.alert_level}\n`;

          if (result.alert_level === "EXPIRED") {
            response += `\n**WARNING: LIMITATION HAS EXPIRED.** This matter may be statute-barred. Verify discoverability arguments before proceeding.`;
          } else if (result.alert_level === "URGENT_WARNING") {
            response += `\n**URGENT: Limitation period expires within 90 days.** Prioritize issuing proceedings.`;
          } else if (result.alert_level === "CAUTION") {
            response += `\n**CAUTION: Limitation period expires within 6 months.** Schedule drafting of originating process.`;
          }

          return {
            content: [{ type: "text", text: response }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error creating matter file: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 5: draft_correspondence ───────────────────────────────────────

    api.registerTool({
      name: "draft_correspondence",
      description:
        "Generate a formal legal letter or correspondence. Returns structured letter content with proper legal formatting including date, salutation, body, and closing. The tone can be adjusted from aggressive to conciliatory.",
      parameters: {
        type: "object",
        properties: {
          recipient: {
            type: "string",
            description: "Recipient name and/or title (e.g., 'Jane Doe, Claims Adjuster, Aviva Insurance')",
          },
          topic: {
            type: "string",
            description: "Subject matter of the letter (e.g., 'Settlement demand — Smith v. Jones MVA')",
          },
          tone: {
            type: "string",
            description: "Tone of the letter",
            enum: ["aggressive", "firm", "conciliatory", "neutral"],
          },
          matter_ref: {
            type: "string",
            description: "Matter reference (filename in Matters/ folder) for context. Optional.",
          },
          key_points: {
            type: "string",
            description: "Key points to include in the letter (comma-separated or as a paragraph)",
          },
          without_prejudice: {
            type: "boolean",
            description: "Include 'WITHOUT PREJUDICE' marking (default: false)",
          },
        },
        required: ["recipient", "topic", "tone"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const today = new Date().toISOString().split("T")[0];
        const wpMarking = args.without_prejudice ? "\n**WITHOUT PREJUDICE**\n" : "";

        const toneGuidance: Record<string, string> = {
          aggressive:
            "Use assertive, demanding language. Reference consequences of non-compliance (litigation, costs). Short deadlines. No concessions.",
          firm:
            "Professional but unyielding. State position clearly with supporting authority. Reasonable but non-negotiable tone.",
          conciliatory:
            "Constructive and solution-oriented. Acknowledge other side's position. Propose compromise. Maintain client's interests while building rapport.",
          neutral:
            "Purely informational. No emotional language. State facts and legal position without characterization.",
        };

        let matterContext = "";
        if (args.matter_ref) {
          matterContext = `\n\nRefer to the matter file **${args.matter_ref}** in Matters/ for relevant facts, timeline, and claim details. Incorporate specific facts from the matter file into the letter.`;
        }

        const prompt = `Draft a formal legal letter with the following parameters:

**Date:** ${today}
${wpMarking}
**To:** ${args.recipient}
**Re:** ${args.topic}

**Tone:** ${args.tone} — ${toneGuidance[args.tone] || toneGuidance.neutral}

${args.key_points ? `**Key Points to Address:**\n${args.key_points}` : ""}
${matterContext}

**Format Requirements:**
- Formal salutation ("Dear [Name]:")
- Numbered paragraphs for substantive points
- Proper legal letter closing ("Yours truly," / "Yours very truly,")
- Signature block placeholder
- "cc: Client" line at bottom
- If WITHOUT PREJUDICE, include the marking prominently at top

Generate the full letter text now.`;

        return {
          content: [{ type: "text", text: prompt }],
        };
      },
    });

    // ── Tool 6: fill_court_form ────────────────────────────────────────────

    api.registerTool({
      name: "fill_court_form",
      description:
        "Generate the content of an Ontario Superior Court form with provided data. Supports forms: 4A (General Heading), 7A (Request to Clerk), 14A (Statement of Claim), 14F (Information for Court Use), 18A (Statement of Defence), 18B (Notice of Intent to Defend). Returns formatted text that follows the official form structure.",
      parameters: {
        type: "object",
        properties: {
          form_id: {
            type: "string",
            description: "Ontario court form identifier",
            enum: ["4A", "7A", "14A", "14F", "18A", "18B"],
          },
          data: {
            type: "object",
            description:
              "Form field data. Common fields: court_file_no, court, plaintiff, defendant, city, date, lawyer_name, lsuc_number, firm_name, lawyer_address, lawyer_phone, lawyer_fax, lawyer_email. Form-specific fields: 14A (relief_sought, facts), 14F (proceeding_type, nature, amount), 18A (admitted_paragraphs, denied_paragraphs, no_knowledge_paragraphs, defence_facts), 7A (request_type, request_details, party).",
          },
        },
        required: ["form_id", "data"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const formId = args.form_id as OntarioFormId;
        const data = args.data || {};
        const content = generateFormContent(formId, data);
        return {
          content: [{ type: "text", text: content }],
        };
      },
    });

    logger.info("Larry Legal extension loaded — 6 tools registered");
  },
};

export default plugin;
