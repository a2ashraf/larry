import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type {
  IntakeData,
  ConflictMatch,
  UrgencyLevel,
  UrgencyScore,
  RetainerType,
  ReferralEntry,
} from "./types.js";
import * as fs from "fs";
import * as path from "path";

// ─── Workspace Path ─────────────────────────────────────────────────────────

const workspacePath = process.env.HOME
  ? path.join(process.env.HOME, ".openclaw", "workspace")
  : "/home/node/.openclaw/workspace";

// ─── Utility: Levenshtein Distance & Similarity ────────────────────────────

function levenshtein(a: string, b: string): number {
  const la = a.length,
    lb = b.length;
  const dp: number[][] = Array.from({ length: la + 1 }, () =>
    Array(lb + 1).fill(0)
  );
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;
  for (let i = 1; i <= la; i++)
    for (let j = 1; j <= lb; j++)
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
  return dp[la][lb];
}

function similarity(a: string, b: string): number {
  if (a.length === 0 && b.length === 0) return 1;
  const dist = levenshtein(a.toLowerCase(), b.toLowerCase());
  return 1 - dist / Math.max(a.length, b.length);
}

// ─── Utility: Sanitize filename ─────────────────────────────────────────────

function sanitize(name: string): string {
  return name.replace(/[^a-zA-Z0-9]/g, "_");
}

// ─── Utility: Ensure directory exists ───────────────────────────────────────

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// ─── Utility: Parse YAML frontmatter ────────────────────────────────────────

function parseFrontmatter(content: string): Record<string, string> {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const yaml: Record<string, string> = {};
  const lines = match[1].split("\n");
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const value = line.slice(colonIdx + 1).trim();
    if (key && value) {
      yaml[key] = value;
    }
  }
  return yaml;
}

// ─── Utility: Calculate limitation date ─────────────────────────────────────

function calculateLimitationDate(incidentDate: string): string {
  const incident = new Date(incidentDate);
  const limitation = new Date(incident);
  limitation.setFullYear(limitation.getFullYear() + 2);
  return limitation.toISOString().split("T")[0];
}

function daysUntilLimitation(incidentDate: string): number {
  const limitationDate = calculateLimitationDate(incidentDate);
  const limitation = new Date(limitationDate);
  const now = new Date();
  const diffMs = limitation.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

// ─── Utility: Read all .md files from a directory ───────────────────────────

function readMdFiles(
  dirPath: string
): Array<{ filename: string; path: string; content: string }> {
  const results: Array<{ filename: string; path: string; content: string }> =
    [];
  if (!fs.existsSync(dirPath)) return results;

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith(".md")) {
      const filePath = path.join(dirPath, entry.name);
      try {
        const content = fs.readFileSync(filePath, "utf-8");
        results.push({ filename: entry.name, path: filePath, content });
      } catch {
        // skip unreadable files
      }
    }
  }
  return results;
}

// ─── Utility: Documents needed by matter type ───────────────────────────────

function getDocumentsNeeded(matterType: string): string[] {
  const mt = matterType.toLowerCase();

  const commonDocs = [
    "Government-issued photo ID",
    "Any correspondence related to this matter",
    "Contact information for all involved parties",
  ];

  if (mt.includes("personal injury") || mt.includes("motor vehicle")) {
    return [
      ...commonDocs,
      "Police report / collision report",
      "Medical records and hospital discharge summary",
      "Photographs of injuries (all stages of recovery)",
      "Photographs of property damage",
      "Insurance policy and claim number",
      "Proof of income / pay stubs (last 3 months)",
      "Employer letter confirming time off work",
      "Receipts for out-of-pocket expenses",
      "Physiotherapy / treatment records",
    ];
  }

  if (mt.includes("contract") || mt.includes("breach")) {
    return [
      ...commonDocs,
      "Copy of the contract / agreement",
      "All amendments and addenda",
      "Invoices and payment records",
      "Email correspondence regarding the dispute",
      "Evidence of damages suffered",
      "Records of any attempts to resolve the dispute",
    ];
  }

  if (mt.includes("wrongful dismissal") || mt.includes("employment")) {
    return [
      ...commonDocs,
      "Employment contract / offer letter",
      "Termination letter",
      "Record of Employment (ROE)",
      "Pay stubs (last 6 months)",
      "Benefits summary",
      "Performance reviews",
      "Any severance offer received",
      "Job search records (for mitigation)",
    ];
  }

  if (mt.includes("landlord") || mt.includes("tenant") || mt.includes("eviction")) {
    return [
      ...commonDocs,
      "Lease agreement",
      "Notice of termination (N-form)",
      "Rent receipts / payment history",
      "Photographs of the unit (if maintenance issue)",
      "Correspondence with landlord / tenant",
      "LTB application (if filed)",
    ];
  }

  if (mt.includes("defamation")) {
    return [
      ...commonDocs,
      "Screenshots / copies of the defamatory statements",
      "URLs where statements were published",
      "Evidence of publication to third parties",
      "Evidence of damages to reputation",
      "Any retractions or corrections requested",
    ];
  }

  if (mt.includes("family") || mt.includes("divorce") || mt.includes("custody")) {
    return [
      ...commonDocs,
      "Marriage certificate",
      "Separation agreement (if any)",
      "Financial disclosure: tax returns (3 years)",
      "Financial disclosure: bank statements (6 months)",
      "Financial disclosure: pay stubs (3 months)",
      "Property ownership documents",
      "Pension / RRSP statements",
      "Children's school and medical records",
    ];
  }

  // Default
  return [
    ...commonDocs,
    "Any contracts or agreements relevant to the matter",
    "Timeline of events with dates",
    "Evidence of financial loss or damages",
    "Witness contact information (if any)",
  ];
}

// ─── Plugin Registration ────────────────────────────────────────────────────

const plugin = {
  id: "larry-intake",
  name: "Larry Intake Tools",
  description:
    "Client intake, conflict checking, urgency triage, retainer generation, and referral directory",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {},
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;

    logger.info("Larry Intake extension loading...");

    // ── Tool 1: intake_form ───────────────────────────────────────────────

    api.registerTool({
      name: "intake_form",
      description:
        "Process a new client intake. Validates client information, calculates limitation dates, creates People/ profile, Matters/ file, and Intake/ record. Use this when a new potential client contacts Larry with a legal matter.",
      parameters: {
        type: "object",
        properties: {
          client_name: {
            type: "string",
            description: "Full name of the client",
          },
          client_email: {
            type: "string",
            description: "Client email address",
          },
          client_phone: {
            type: "string",
            description: "Client phone number",
          },
          matter_type: {
            type: "string",
            description:
              "Type of legal matter (e.g., Personal Injury, Contract Breach, Wrongful Dismissal)",
          },
          opposing_party: {
            type: "string",
            description: "Name of the opposing party",
          },
          incident_date: {
            type: "string",
            description: "Date of the incident (YYYY-MM-DD format)",
          },
          incident_description: {
            type: "string",
            description: "Description of the incident and legal issue",
          },
          injuries: {
            type: "string",
            description:
              "Description of injuries sustained (if applicable)",
          },
          urgency_notes: {
            type: "string",
            description:
              "Any notes about urgency (upcoming deadlines, ongoing harm, etc.)",
          },
        },
        required: [
          "client_name",
          "client_email",
          "client_phone",
          "matter_type",
          "opposing_party",
          "incident_date",
          "incident_description",
        ],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          // Validate required fields
          const requiredFields = [
            "client_name",
            "client_email",
            "client_phone",
            "matter_type",
            "opposing_party",
            "incident_date",
            "incident_description",
          ];
          const missing = requiredFields.filter(
            (f) => !args[f] || String(args[f]).trim() === ""
          );
          if (missing.length > 0) {
            return {
              content: [
                {
                  type: "text",
                  text: `**Intake Error:** Missing required fields: ${missing.join(", ")}. Please provide all required information.`,
                },
              ],
            };
          }

          const today = new Date().toISOString().split("T")[0];
          const limitationDate = calculateLimitationDate(args.incident_date);
          const daysLeft = daysUntilLimitation(args.incident_date);
          const sanitizedClient = sanitize(args.client_name);
          const sanitizedOpposing = sanitize(args.opposing_party);

          // 1. Create People/ profile
          const peopleDir = path.join(workspacePath, "People");
          ensureDir(peopleDir);
          const profilePath = path.join(
            peopleDir,
            `${sanitizedClient}.md`
          );
          const profileContent = `---
name: ${args.client_name}
email: ${args.client_email}
phone: ${args.client_phone}
role: client
intake_date: ${today}
---

# ${args.client_name}

- **Email:** ${args.client_email}
- **Phone:** ${args.client_phone}
- **Role:** Client
- **Intake Date:** ${today}

## Matters

- ${args.client_name} v. ${args.opposing_party} (${args.matter_type})
`;
          fs.writeFileSync(profilePath, profileContent, "utf-8");

          // 2. Create Matters/ file
          const mattersDir = path.join(workspacePath, "Matters");
          ensureDir(mattersDir);
          const matterFilename = `${sanitizedClient}_v_${sanitizedOpposing}.md`;
          const matterPath = path.join(mattersDir, matterFilename);
          const matterContent = `---
client: ${args.client_name}
opposing: ${args.opposing_party}
matter_type: ${args.matter_type}
incident_date: ${args.incident_date}
limitation_date: ${limitationDate}
status: Intake
next_deadline: ${limitationDate}
next_deadline_desc: Limitation period expires
retainer_signed: false
---

# ${args.client_name} v. ${args.opposing_party} -- ${args.matter_type}

## Timeline

- **${args.incident_date}** -- Incident date
- **${today}** -- Matter opened, initial intake

## Incident Description

${args.incident_description}
${args.injuries ? `\n## Injuries\n\n${args.injuries}` : ""}
${args.urgency_notes ? `\n## Urgency Notes\n\n${args.urgency_notes}` : ""}

## Key Issues

*To be determined after initial consultation.*

## Notes

- Limitation period: ${daysLeft} days remaining (expires ${limitationDate})
- Authority: Limitations Act, 2002, s. 4
`;
          fs.writeFileSync(matterPath, matterContent, "utf-8");

          // 3. Create Intake/ record
          const intakeDir = path.join(workspacePath, "Intake");
          ensureDir(intakeDir);
          const intakeFilename = `${today}_${sanitizedClient}.md`;
          const intakePath = path.join(intakeDir, intakeFilename);
          const intakeContent = `---
client_name: ${args.client_name}
client_email: ${args.client_email}
client_phone: ${args.client_phone}
matter_type: ${args.matter_type}
opposing_party: ${args.opposing_party}
incident_date: ${args.incident_date}
intake_date: ${today}
limitation_date: ${limitationDate}
status: Pending Review
---

# Client Intake Form

## Client Information

- **Name:** ${args.client_name}
- **Email:** ${args.client_email}
- **Phone:** ${args.client_phone}

## Matter Details

- **Type:** ${args.matter_type}
- **Opposing Party:** ${args.opposing_party}
- **Incident Date:** ${args.incident_date}
- **Limitation Date:** ${limitationDate} (${daysLeft} days remaining)

## Incident Description

${args.incident_description}
${args.injuries ? `\n## Injuries\n\n${args.injuries}` : ""}
${args.urgency_notes ? `\n## Urgency Notes\n\n${args.urgency_notes}` : ""}

## Next Steps

- [ ] Run conflict check
- [ ] Triage urgency
- [ ] Send retainer agreement
- [ ] Collect supporting documents
- [ ] Schedule initial consultation
`;
          fs.writeFileSync(intakePath, intakeContent, "utf-8");

          // 4. Build response
          let response = `**Intake Completed Successfully**\n\n`;
          response += `**Files Created:**\n`;
          response += `- Client Profile: \`People/${sanitizedClient}.md\`\n`;
          response += `- Matter File: \`Matters/${matterFilename}\`\n`;
          response += `- Intake Record: \`Intake/${intakeFilename}\`\n\n`;
          response += `**Limitation Period:**\n`;
          response += `- Expires: ${limitationDate}\n`;
          response += `- Days Remaining: ${daysLeft}\n`;

          if (daysLeft <= 0) {
            response += `\n**WARNING: LIMITATION HAS EXPIRED.** The 2-year basic limitation period under the Limitations Act, 2002 has passed. Verify discoverability arguments before proceeding.`;
          } else if (daysLeft <= 90) {
            response += `\n**URGENT: Only ${daysLeft} days until limitation expires.** Immediate action required. Prioritize issuing proceedings.`;
          } else if (daysLeft <= 180) {
            response += `\n**CAUTION: ${daysLeft} days until limitation expires.** Action should be taken promptly.`;
          }

          response += `\n\n**Recommended Next Steps:**\n`;
          response += `1. Run \`conflict_check\` for "${args.opposing_party}"\n`;
          response += `2. Run \`triage_urgency\` to assess priority\n`;
          response += `3. Generate retainer with \`generate_retainer\`\n`;
          response += `4. Send \`intake_confirmation\` to client`;

          return {
            content: [{ type: "text", text: response }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `**Intake Error:** ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 2: conflict_check ────────────────────────────────────────────

    api.registerTool({
      name: "conflict_check",
      description:
        "Check for conflicts of interest by searching all Matters/ and People/ files for matching party names using fuzzy string matching. Returns exact matches, likely matches (>80% similarity), and possible matches (>60% similarity). ALWAYS run this before accepting a new client.",
      parameters: {
        type: "object",
        properties: {
          party_name: {
            type: "string",
            description: "Name of the party to check for conflicts",
          },
          check_type: {
            type: "string",
            description:
              "Type of check: 'all' (both clients and opposing), 'client' (clients only), 'opposing' (opposing parties only)",
            enum: ["all", "client", "opposing"],
          },
        },
        required: ["party_name"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const partyName = String(args.party_name).trim();
          const checkType = args.check_type || "all";
          const matches: ConflictMatch[] = [];

          // Scan Matters/ directory
          const mattersDir = path.join(workspacePath, "Matters");
          const matterFiles = readMdFiles(mattersDir);

          for (const file of matterFiles) {
            const fm = parseFrontmatter(file.content);

            // Check client field
            if (
              fm.client &&
              (checkType === "all" || checkType === "client")
            ) {
              const score = similarity(partyName, fm.client);
              if (score > 0.6) {
                matches.push({
                  matter_file: file.filename,
                  party_name: fm.client,
                  role: "client",
                  similarity_score: Math.round(score * 100) / 100,
                });
              }
            }

            // Check opposing field
            if (
              fm.opposing &&
              (checkType === "all" || checkType === "opposing")
            ) {
              const score = similarity(partyName, fm.opposing);
              if (score > 0.6) {
                matches.push({
                  matter_file: file.filename,
                  party_name: fm.opposing,
                  role: "opposing",
                  similarity_score: Math.round(score * 100) / 100,
                });
              }
            }

            // Check parties field (comma-separated list)
            if (fm.parties && checkType === "all") {
              const parties = fm.parties
                .split(",")
                .map((p: string) => p.trim());
              for (const p of parties) {
                if (!p) continue;
                const score = similarity(partyName, p);
                if (score > 0.6) {
                  matches.push({
                    matter_file: file.filename,
                    party_name: p,
                    role: "witness",
                    similarity_score: Math.round(score * 100) / 100,
                  });
                }
              }
            }
          }

          // Scan People/ directory
          const peopleDir = path.join(workspacePath, "People");
          const peopleFiles = readMdFiles(peopleDir);

          for (const file of peopleFiles) {
            const fm = parseFrontmatter(file.content);

            if (fm.name) {
              const role = fm.role as "client" | "opposing" | "witness" || "client";
              if (
                checkType === "all" ||
                (checkType === "client" && role === "client") ||
                (checkType === "opposing" && role === "opposing")
              ) {
                const score = similarity(partyName, fm.name);
                if (score > 0.6) {
                  matches.push({
                    matter_file: `People/${file.filename}`,
                    party_name: fm.name,
                    role: role as "client" | "opposing" | "witness",
                    similarity_score: Math.round(score * 100) / 100,
                  });
                }
              }
            }
          }

          // Sort by similarity score descending
          matches.sort((a, b) => b.similarity_score - a.similarity_score);

          // Remove duplicates (same party_name + same file)
          const seen = new Set<string>();
          const uniqueMatches = matches.filter((m) => {
            const key = `${m.matter_file}:${m.party_name}:${m.role}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });

          if (uniqueMatches.length === 0) {
            return {
              content: [
                {
                  type: "text",
                  text: `**Conflict Check Result: CLEAR**\n\nNo conflicts identified for "${partyName}" across ${matterFiles.length} matter(s) and ${peopleFiles.length} people record(s).\n\nSearch type: ${checkType}\n\nIt is safe to proceed with intake, subject to further due diligence.`,
                },
              ],
            };
          }

          let response = `**Conflict Check Result: ${uniqueMatches.some((m) => m.similarity_score >= 0.8) ? "POTENTIAL CONFLICT FOUND" : "POSSIBLE MATCHES FOUND"}**\n\n`;
          response += `Searched for: "${partyName}" (type: ${checkType})\n`;
          response += `Scanned: ${matterFiles.length} matter(s), ${peopleFiles.length} people record(s)\n\n`;

          const exact = uniqueMatches.filter(
            (m) => m.similarity_score === 1.0
          );
          const likely = uniqueMatches.filter(
            (m) => m.similarity_score >= 0.8 && m.similarity_score < 1.0
          );
          const possible = uniqueMatches.filter(
            (m) => m.similarity_score >= 0.6 && m.similarity_score < 0.8
          );

          if (exact.length > 0) {
            response += `### Exact Matches\n\n`;
            for (const m of exact) {
              response += `- **${m.party_name}** (${m.role}) in \`${m.matter_file}\` -- Score: ${m.similarity_score}\n`;
            }
            response += `\n`;
          }

          if (likely.length > 0) {
            response += `### Likely Matches (>80% similarity)\n\n`;
            for (const m of likely) {
              response += `- **${m.party_name}** (${m.role}) in \`${m.matter_file}\` -- Score: ${m.similarity_score}\n`;
            }
            response += `\n`;
          }

          if (possible.length > 0) {
            response += `### Possible Matches (>60% similarity)\n\n`;
            for (const m of possible) {
              response += `- **${m.party_name}** (${m.role}) in \`${m.matter_file}\` -- Score: ${m.similarity_score}\n`;
            }
            response += `\n`;
          }

          if (exact.length > 0 || likely.length > 0) {
            response += `**ACTION REQUIRED:** Review the matching files before proceeding. If this party is an existing client and is now the opposing party in a new matter (or vice versa), this is a conflict of interest under the LSO Rules of Professional Conduct, Rule 3.4. Consult the responsible lawyer.`;
          } else {
            response += `**NOTE:** Only possible (low-confidence) matches found. Likely safe to proceed, but verify names manually.`;
          }

          return {
            content: [{ type: "text", text: response }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `**Conflict Check Error:** ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 3: triage_urgency ────────────────────────────────────────────

    api.registerTool({
      name: "triage_urgency",
      description:
        "Assess the urgency of a legal matter using rule-based scoring. Considers limitation proximity, physical injuries, ongoing harm, and existing court deadlines. Returns a score (1-10), level (CRITICAL/HIGH/MEDIUM/LOW), contributing factors, and a recommended course of action.",
      parameters: {
        type: "object",
        properties: {
          incident_date: {
            type: "string",
            description: "Date of the incident (YYYY-MM-DD format)",
          },
          matter_type: {
            type: "string",
            description: "Type of legal matter",
          },
          has_physical_injury: {
            type: "boolean",
            description: "Whether physical injuries are involved",
          },
          ongoing_harm: {
            type: "boolean",
            description:
              "Whether there is ongoing harm (e.g., eviction in progress, continuing harassment, active breach)",
          },
          court_deadline_days: {
            type: "number",
            description:
              "Days until an existing court deadline (if any). Omit if no court deadline.",
          },
          notes: {
            type: "string",
            description: "Additional context that may affect urgency",
          },
        },
        required: [
          "incident_date",
          "matter_type",
          "has_physical_injury",
          "ongoing_harm",
        ],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          let score = 3;
          const factors: string[] = [];

          // Limitation proximity
          const daysLeft = daysUntilLimitation(args.incident_date);

          if (daysLeft <= 0) {
            score += 4;
            factors.push(
              `Limitation period EXPIRED (${Math.abs(daysLeft)} days ago)`
            );
          } else if (daysLeft < 90) {
            score += 3;
            factors.push(
              `Limitation period expires in ${daysLeft} days (< 90 days)`
            );
          } else if (daysLeft < 180) {
            score += 2;
            factors.push(
              `Limitation period expires in ${daysLeft} days (< 180 days)`
            );
          } else if (daysLeft < 365) {
            score += 1;
            factors.push(
              `Limitation period expires in ${daysLeft} days (< 1 year)`
            );
          } else {
            factors.push(
              `Limitation period expires in ${daysLeft} days (adequate time)`
            );
          }

          // Physical injury
          if (args.has_physical_injury) {
            score += 2;
            factors.push("Physical injuries reported");
          }

          // Ongoing harm
          if (args.ongoing_harm) {
            score += 2;
            factors.push(
              "Ongoing harm present (may require injunctive relief)"
            );
          }

          // Existing court deadline
          if (
            args.court_deadline_days !== undefined &&
            args.court_deadline_days !== null
          ) {
            const courtDays = Number(args.court_deadline_days);
            if (courtDays < 14) {
              score += 3;
              factors.push(
                `Court deadline in ${courtDays} days (< 2 weeks -- IMMINENT)`
              );
            } else if (courtDays < 30) {
              score += 1;
              factors.push(
                `Court deadline in ${courtDays} days (< 30 days)`
              );
            } else {
              factors.push(
                `Court deadline in ${courtDays} days (manageable)`
              );
            }
          }

          // Cap score at 10
          score = Math.min(score, 10);

          // Determine level
          let level: UrgencyLevel;
          if (score >= 8) {
            level = "CRITICAL";
          } else if (score >= 6) {
            level = "HIGH";
          } else if (score >= 4) {
            level = "MEDIUM";
          } else {
            level = "LOW";
          }

          // Recommendation per level
          const recommendations: Record<UrgencyLevel, string> = {
            CRITICAL:
              "Immediate action required. Contact client within 24 hours. Issue proceedings or seek injunctive relief without delay. This matter should be the top priority on the docket.",
            HIGH: "Prioritize this matter. Schedule initial consultation within 48 hours. Begin drafting originating documents. Set calendar reminders for key deadlines.",
            MEDIUM:
              "Standard priority. Schedule consultation within 1 week. Collect documents and begin file review. Monitor limitation date and set reminders.",
            LOW: "Normal intake process. Schedule consultation at next available slot. Collect documents at client convenience. No immediate time pressure.",
          };

          const result: UrgencyScore = {
            score,
            level,
            factors,
            recommendation: recommendations[level],
          };

          let response = `**Urgency Triage Result**\n\n`;
          response += `**Score:** ${result.score}/10\n`;
          response += `**Level:** ${result.level}\n\n`;
          response += `**Contributing Factors:**\n`;
          for (const f of result.factors) {
            response += `- ${f}\n`;
          }
          response += `\n**Recommendation:**\n${result.recommendation}`;

          if (args.notes) {
            response += `\n\n**Additional Notes:** ${args.notes}`;
          }

          return {
            content: [{ type: "text", text: response }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `**Triage Error:** ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 4: generate_retainer ─────────────────────────────────────────

    api.registerTool({
      name: "generate_retainer",
      description:
        "Generate a complete retainer agreement template for an Ontario legal engagement. Supports hourly, contingency, flat fee, and block fee structures. Includes LSO-compliant provisions for trust accounts, withdrawal, and client rights.",
      parameters: {
        type: "object",
        properties: {
          client_name: {
            type: "string",
            description: "Full legal name of the client",
          },
          matter_description: {
            type: "string",
            description:
              "Description of the legal matter and scope of representation",
          },
          fee_type: {
            type: "string",
            description: "Fee structure type",
            enum: ["hourly", "contingency", "flat", "block"],
          },
          hourly_rate: {
            type: "number",
            description:
              "Hourly rate in CAD (default: $350). Used for hourly and block fee types.",
          },
          contingency_percentage: {
            type: "number",
            description:
              "Contingency fee percentage (default: 33%). Used for contingency fee type.",
          },
          flat_fee: {
            type: "number",
            description:
              "Flat fee amount in CAD. Required for flat fee type.",
          },
          block_hours: {
            type: "number",
            description:
              "Number of hours in the block. Required for block fee type.",
          },
          retainer_deposit: {
            type: "number",
            description:
              "Retainer deposit amount in CAD (default: $5,000). Held in trust.",
          },
        },
        required: ["client_name", "matter_description", "fee_type"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const today = new Date().toISOString().split("T")[0];
          const clientName = args.client_name;
          const matterDesc = args.matter_description;
          const feeType = args.fee_type as RetainerType;
          const hourlyRate = args.hourly_rate || 350;
          const contingencyPct = args.contingency_percentage || 33;
          const flatFee = args.flat_fee || 0;
          const blockHours = args.block_hours || 0;
          const retainerDeposit = args.retainer_deposit || 5000;

          let feeSection = "";

          switch (feeType) {
            case "hourly":
              feeSection = `## 3. Fee Arrangement -- Hourly

The Lawyer will charge for services on an hourly basis as follows:

- **Lawyer rate:** $${hourlyRate.toFixed(2)} per hour
- **Law Clerk / Paralegal rate:** $${(hourlyRate * 0.5).toFixed(2)} per hour
- **Student-at-Law rate:** $${(hourlyRate * 0.35).toFixed(2)} per hour

Time will be recorded in increments of **0.1 hours (6 minutes)**. All time spent on the matter, including telephone calls, correspondence, research, drafting, court appearances, travel, and file review, will be billed.

**Estimated hours:** The Lawyer estimates this matter will require approximately [__] to [__] hours to complete, though this estimate is not a cap or guarantee.

**Disbursements:** In addition to legal fees, the Client is responsible for all reasonable disbursements, including but not limited to: court filing fees, process server fees, photocopying, expert reports, medical records, travel, and long-distance communications.

**HST:** Harmonized Sales Tax (13%) will be applied to all fees and taxable disbursements in accordance with the Excise Tax Act.`;
              break;

            case "contingency":
              feeSection = `## 3. Fee Arrangement -- Contingency

The Lawyer will represent the Client on a contingency fee basis as follows:

- **Contingency percentage:** ${contingencyPct}% of the gross recovery

The contingency fee is calculated on the total amount recovered, whether by settlement, judgment, or otherwise, before deduction of disbursements.

If the matter is resolved:
- Before the commencement of proceedings: **${contingencyPct}%**
- After commencement but before trial: **${contingencyPct}%**
- At trial or after: **${Math.min(contingencyPct + 5, 50)}%**

**If no recovery:** If no amount is recovered, no legal fees will be charged. However, the Client remains responsible for all disbursements incurred.

**Disbursements:** The Client is responsible for all reasonable disbursements as they are incurred. Disbursements include but are not limited to: court filing fees, medical records, expert reports, process server fees, and travel expenses. HST (13%) applies to taxable disbursements.

**Court approval:** Pursuant to the Solicitors Act, R.S.O. 1990, c. S.15, s. 28.1, this contingency fee agreement is subject to review and approval by the court upon request of either party.`;
              break;

            case "flat":
              feeSection = `## 3. Fee Arrangement -- Flat Fee

The Lawyer will perform the services described above for a flat fee of:

- **Flat fee:** $${flatFee.toFixed(2)} (plus HST)

**Included in the flat fee:**
- All consultations and meetings related to this matter
- Drafting and review of documents
- Correspondence with opposing parties
- Routine court filings

**Not included in the flat fee (billed separately):**
- Court appearances beyond the initial hearing
- Expert reports and assessments
- Mediation or arbitration beyond the first session
- Appeals
- Disbursements (filing fees, process server, photocopying, etc.)

**HST:** Harmonized Sales Tax (13%) will be applied to the flat fee and taxable disbursements.

**Payment terms:** The flat fee is due in full upon execution of this agreement, or in two equal instalments: 50% upon signing and 50% within 30 days.`;
              break;

            case "block":
              feeSection = `## 3. Fee Arrangement -- Block Fee

The Client will purchase a block of the Lawyer's time as follows:

- **Block size:** ${blockHours} hours
- **Hourly rate:** $${hourlyRate.toFixed(2)} per hour
- **Block fee:** $${(blockHours * hourlyRate).toFixed(2)} (plus HST)

Time will be recorded in increments of **0.1 hours (6 minutes)** and deducted from the block.

**Monthly statements:** The Lawyer will provide monthly statements showing time used, time remaining, and a summary of work performed.

**Replenishment:** When the block is depleted to 5 hours or fewer, the Lawyer will notify the Client. The Client may purchase an additional block at the then-current rate.

**Unused hours:** Unused hours do not expire and are non-refundable, except upon termination of the retainer (see Section 7).

**Disbursements:** Disbursements are billed separately and are not deducted from the block. HST (13%) applies to all fees and taxable disbursements.`;
              break;
          }

          const retainer = `# RETAINER AGREEMENT

**Date:** ${today}

---

## 1. Parties

This Retainer Agreement is between:

**Client:** ${clientName}
(hereinafter "the Client")

**Lawyer:** [Lawyer Name], Barrister & Solicitor
LSO #: [______]
[Firm Name]
[Address]
[Phone] | [Email]
(hereinafter "the Lawyer")

## 2. Scope of Representation

The Client retains the Lawyer to provide legal services in connection with:

${matterDesc}

The scope of this retainer is limited to the above matter. Any additional legal matters will require a separate retainer agreement. The Lawyer does not undertake to represent the Client in any appeal unless specifically agreed in writing.

${feeSection}

## 4. Retainer Deposit

Upon execution of this agreement, the Client shall pay a retainer deposit of:

- **Retainer deposit:** $${retainerDeposit.toFixed(2)}

This deposit will be held in the Lawyer's trust account in accordance with the Law Society of Ontario By-Law 9 (Trust Accounts). The deposit will be applied against fees and disbursements as they are invoiced. The Client authorizes the Lawyer to transfer funds from trust to the Lawyer's general account upon delivery of an invoice.

If the retainer deposit is exhausted, the Client will replenish the deposit upon request. The Lawyer reserves the right to cease work on the matter if the retainer deposit is not maintained.

## 5. Payment Terms

Accounts will be rendered monthly (or upon completion of a significant stage of the matter) and are due and payable **within 30 days** of the invoice date.

Interest will be charged on overdue accounts at a rate of **1.5% per month (19.56% per annum)** calculated from the date the account is rendered.

The Client has the right to have any account reviewed by an Assessment Officer of the Superior Court of Justice under the Solicitors Act.

## 6. Trust Account

All funds received from the Client or on the Client's behalf will be deposited into the Lawyer's trust account and held in accordance with Law Society of Ontario By-Law 9.

The Lawyer will maintain proper trust records and provide a trust ledger statement upon request.

## 7. Withdrawal and Termination

**By the Client:** The Client may terminate this retainer at any time by providing written notice. The Client will be responsible for fees and disbursements incurred up to the date of termination. Any unused retainer deposit will be refunded.

**By the Lawyer:** The Lawyer may withdraw from representation if:
- The Client fails to pay accounts when due or maintain the retainer deposit
- The Client fails to provide instructions or cooperate
- The Client instructs the Lawyer to act in a way that is unethical or contrary to the Rules of Professional Conduct
- There is a material breakdown in the solicitor-client relationship
- The Lawyer is required to withdraw under the Law Society of Ontario Rules of Professional Conduct

Upon withdrawal, the Lawyer will give reasonable notice, take steps to protect the Client's interests, and return all documents to the Client.

## 8. Client's Rights

The Client has the following rights:
- To be kept informed of the status of the matter
- To be consulted before any significant decisions are made
- To receive prompt responses to reasonable communications
- To have the Lawyer's bills assessed by the court
- To fire the Lawyer at any time
- To complain to the Law Society of Ontario (1-800-668-7380, www.lso.ca) if dissatisfied with the Lawyer's conduct
- To contact the Lawyer Referral Service (1-855-947-5255) for a second opinion

## 9. Entire Agreement

This agreement constitutes the entire retainer between the Client and the Lawyer. Any changes must be in writing and signed by both parties.

---

## Signatures

**Client:**

Name: ${clientName}
Signature: ________________________
Date: ________________________

**Lawyer:**

Name: [Lawyer Name]
Signature: ________________________
Date: ________________________

---

*This retainer agreement complies with the Law Society of Ontario Rules of Professional Conduct and By-Laws. The Client acknowledges receiving a copy of this agreement.*`;

          return {
            content: [{ type: "text", text: retainer }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `**Retainer Generation Error:** ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 5: referral_directory ─────────────────────────────────────────

    api.registerTool({
      name: "referral_directory",
      description:
        "Search or add entries to the referral directory of external lawyers and professionals. Use 'search' to find referrals by practice area or location. Use 'add' to register a new referral contact.",
      parameters: {
        type: "object",
        properties: {
          action: {
            type: "string",
            description: "Action to perform",
            enum: ["search", "add"],
          },
          practice_area: {
            type: "string",
            description:
              "Practice area to search for (e.g., 'Family Law', 'Criminal Defence', 'Immigration')",
          },
          location: {
            type: "string",
            description:
              "Location to filter by (e.g., 'Toronto', 'Ottawa', 'Hamilton')",
          },
          name: {
            type: "string",
            description: "Name of the referral contact (for 'add' action)",
          },
          firm: {
            type: "string",
            description: "Firm name (for 'add' action)",
          },
          phone: {
            type: "string",
            description: "Phone number (for 'add' action)",
          },
          email: {
            type: "string",
            description: "Email address (for 'add' action)",
          },
          notes: {
            type: "string",
            description:
              "Additional notes about the referral (for 'add' action)",
          },
        },
        required: ["action"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const referralsDir = path.join(
            workspacePath,
            "People",
            "referrals"
          );
          ensureDir(referralsDir);

          if (args.action === "add") {
            // Validate required fields for add
            if (!args.name) {
              return {
                content: [
                  {
                    type: "text",
                    text: `**Error:** 'name' is required when adding a referral.`,
                  },
                ],
              };
            }

            const sanitizedName = sanitize(args.name);
            const filePath = path.join(
              referralsDir,
              `${sanitizedName}.md`
            );

            const practiceAreas = args.practice_area
              ? args.practice_area
                  .split(",")
                  .map((a: string) => a.trim())
                  .join(", ")
              : "General";

            const content = `---
name: ${args.name}
firm: ${args.firm || "Independent"}
practice_areas: ${practiceAreas}
location: ${args.location || "Ontario"}
phone: ${args.phone || ""}
email: ${args.email || ""}
notes: ${args.notes || ""}
role: referral
---

# ${args.name}

- **Firm:** ${args.firm || "Independent"}
- **Practice Areas:** ${practiceAreas}
- **Location:** ${args.location || "Ontario"}
- **Phone:** ${args.phone || "N/A"}
- **Email:** ${args.email || "N/A"}
${args.notes ? `\n## Notes\n\n${args.notes}` : ""}
`;
            fs.writeFileSync(filePath, content, "utf-8");

            return {
              content: [
                {
                  type: "text",
                  text: `**Referral Added:** ${args.name}\n\nSaved to: \`People/referrals/${sanitizedName}.md\`\n\n- **Firm:** ${args.firm || "Independent"}\n- **Practice Areas:** ${practiceAreas}\n- **Location:** ${args.location || "Ontario"}`,
                },
              ],
            };
          }

          // Search action
          const files = readMdFiles(referralsDir);

          if (files.length === 0) {
            return {
              content: [
                {
                  type: "text",
                  text: `**Referral Directory:** No referrals found. Use the \`referral_directory\` tool with action "add" to add referral contacts.`,
                },
              ],
            };
          }

          const entries: Array<{
            name: string;
            firm: string;
            practice_areas: string;
            location: string;
            phone: string;
            email: string;
            notes: string;
          }> = [];

          for (const file of files) {
            const fm = parseFrontmatter(file.content);
            entries.push({
              name: fm.name || file.filename.replace(".md", ""),
              firm: fm.firm || "",
              practice_areas: fm.practice_areas || "",
              location: fm.location || "",
              phone: fm.phone || "",
              email: fm.email || "",
              notes: fm.notes || "",
            });
          }

          // Filter by practice area
          let filtered = entries;
          if (args.practice_area) {
            const searchArea = args.practice_area.toLowerCase();
            filtered = filtered.filter((e) =>
              e.practice_areas.toLowerCase().includes(searchArea)
            );
          }

          // Filter by location
          if (args.location) {
            const searchLoc = args.location.toLowerCase();
            filtered = filtered.filter((e) =>
              e.location.toLowerCase().includes(searchLoc)
            );
          }

          if (filtered.length === 0) {
            let msg = `**Referral Directory:** No referrals found`;
            if (args.practice_area)
              msg += ` for practice area "${args.practice_area}"`;
            if (args.location) msg += ` in "${args.location}"`;
            msg += `.\n\nTotal referrals in directory: ${entries.length}`;
            return {
              content: [{ type: "text", text: msg }],
            };
          }

          let response = `**Referral Directory Results** (${filtered.length} found)\n\n`;

          for (const e of filtered) {
            response += `### ${e.name}\n`;
            response += `- **Firm:** ${e.firm || "N/A"}\n`;
            response += `- **Practice Areas:** ${e.practice_areas || "N/A"}\n`;
            response += `- **Location:** ${e.location || "N/A"}\n`;
            response += `- **Phone:** ${e.phone || "N/A"}\n`;
            response += `- **Email:** ${e.email || "N/A"}\n`;
            if (e.notes) response += `- **Notes:** ${e.notes}\n`;
            response += `\n`;
          }

          return {
            content: [{ type: "text", text: response }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `**Referral Directory Error:** ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 6: intake_confirmation ───────────────────────────────────────

    api.registerTool({
      name: "intake_confirmation",
      description:
        "Generate a client-friendly intake confirmation message from an existing matter file. Includes matter summary, next steps, document checklist, limitation warning, and contact placeholder. Use this after completing intake to send the client a professional confirmation.",
      parameters: {
        type: "object",
        properties: {
          matter_name: {
            type: "string",
            description:
              "Filename of the matter in the Matters/ directory (e.g., 'Smith_v_Jones.md')",
          },
        },
        required: ["matter_name"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const matterName = args.matter_name.endsWith(".md")
            ? args.matter_name
            : args.matter_name + ".md";
          const matterPath = path.join(
            workspacePath,
            "Matters",
            matterName
          );

          if (!fs.existsSync(matterPath)) {
            return {
              content: [
                {
                  type: "text",
                  text: `**Error:** Matter file not found: \`Matters/${matterName}\`\n\nCheck the filename and try again. Use exact filename from the Matters/ directory.`,
                },
              ],
            };
          }

          const content = fs.readFileSync(matterPath, "utf-8");
          const fm = parseFrontmatter(content);

          const client = fm.client || "Client";
          const opposing = fm.opposing || "Opposing Party";
          const matterType = fm.matter_type || "Legal Matter";
          const incidentDate = fm.incident_date || "N/A";
          const limitationDate = fm.limitation_date || "N/A";
          const status = fm.status || "Intake";

          // Calculate days remaining
          let daysLeft = 0;
          let limitationWarning = "";
          if (fm.incident_date) {
            daysLeft = daysUntilLimitation(fm.incident_date);
            if (daysLeft <= 0) {
              limitationWarning = `**IMPORTANT NOTICE:** The standard 2-year limitation period under the Limitations Act, 2002 may have expired for this matter. We will investigate whether any exceptions apply (discoverability, minor, incapacity). Time is of the essence.`;
            } else if (daysLeft <= 90) {
              limitationWarning = `**URGENT NOTICE:** The limitation period for your claim expires on ${limitationDate} (${daysLeft} days from today). It is critical that we act quickly to preserve your legal rights.`;
            } else if (daysLeft <= 180) {
              limitationWarning = `**NOTICE:** The limitation period for your claim expires on ${limitationDate} (${daysLeft} days from today). While there is still time, we recommend proceeding promptly.`;
            } else {
              limitationWarning = `The limitation period for your claim expires on ${limitationDate} (${daysLeft} days from today). We have adequate time to prepare, but will monitor this deadline closely.`;
            }
          }

          // Get documents needed
          const docsNeeded = getDocumentsNeeded(matterType);

          const confirmation = `# Intake Confirmation

Dear ${client},

Thank you for contacting our office regarding your legal matter. This letter confirms the details of your intake and outlines the next steps.

## Matter Summary

- **Matter:** ${client} v. ${opposing}
- **Type:** ${matterType}
- **Incident Date:** ${incidentDate}
- **Current Status:** ${status}

## Limitation Period

${limitationWarning}

## Next Steps

1. **Retainer Agreement:** We will prepare a retainer agreement outlining our fee structure, scope of representation, and your rights as a client. This must be signed before we can formally commence representation.

2. **Document Collection:** Please gather the documents listed below and provide them to our office at your earliest convenience. Copies are acceptable; please retain your originals.

3. **Initial Assessment:** Once we have your signed retainer and supporting documents, we will conduct a thorough review of your matter and provide you with an initial legal assessment, including an evaluation of the strengths and risks of your case.

4. **Conflict Check:** We will conduct a conflict of interest check to ensure there are no impediments to our representation.

5. **Strategy Discussion:** We will schedule a meeting to discuss the recommended legal strategy, timeline, and expected costs.

## Documents Needed

Please provide the following documents:

${docsNeeded.map((d, i) => `${i + 1}. ${d}`).join("\n")}

## Contact Information

**[Firm Name]**
[Address Line 1]
[Address Line 2]
[City, Province, Postal Code]

**Phone:** [Phone Number]
**Email:** [Email Address]
**Office Hours:** Monday to Friday, 9:00 AM to 5:00 PM

If you have any questions or need to reach us urgently, please do not hesitate to call.

---

*This confirmation is for informational purposes only and does not constitute legal advice or create a solicitor-client relationship. A solicitor-client relationship is only established upon execution of a retainer agreement.*`;

          return {
            content: [{ type: "text", text: confirmation }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `**Intake Confirmation Error:** ${err.message}`,
              },
            ],
          };
        }
      },
    });

    logger.info("Larry Intake extension loaded -- 6 tools registered");
  },
};

export default plugin;
