import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type {
  ClauseType,
  RiskLevel,
  IdentifiedClause,
  ContractType,
  PrivilegeType,
} from "./types.js";
import { extractPdfText, resolveDocPath } from "./pdf-utils.js";
import { CLAUSE_LIBRARY, PLAYBOOK_STANDARDS } from "./clause-library.js";
import * as fs from "fs";
import * as path from "path";

// ---- LCS Diff Utilities (pure TypeScript, no dependencies) ----

/**
 * Compute the Longest Common Subsequence table for two arrays of strings.
 * Returns a 2D table where lcs[i][j] is the length of LCS of a[0..i-1] and b[0..j-1].
 */
function computeLcsTable(a: string[], b: string[]): number[][] {
  const m = a.length;
  const n = b.length;
  const table: number[][] = Array.from({ length: m + 1 }, () =>
    new Array(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        table[i][j] = table[i - 1][j - 1] + 1;
      } else {
        table[i][j] = Math.max(table[i - 1][j], table[i][j - 1]);
      }
    }
  }

  return table;
}

/**
 * Produce a line-by-line diff using LCS backtracking.
 * Returns an array of diff entries with type: "unchanged", "addition", or "deletion".
 */
function lcsLineDiff(
  a: string[],
  b: string[]
): { type: "unchanged" | "addition" | "deletion"; line: string }[] {
  const table = computeLcsTable(a, b);
  const result: { type: "unchanged" | "addition" | "deletion"; line: string }[] = [];

  let i = a.length;
  let j = b.length;

  // Backtrack through the LCS table
  const stack: { type: "unchanged" | "addition" | "deletion"; line: string }[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      stack.push({ type: "unchanged", line: a[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || table[i][j - 1] >= table[i - 1][j])) {
      stack.push({ type: "addition", line: b[j - 1] });
      j--;
    } else {
      stack.push({ type: "deletion", line: a[i - 1] });
      i--;
    }
  }

  // Reverse since we built it backwards
  stack.reverse();
  result.push(...stack);

  return result;
}

// ---- Helper: Extract surrounding paragraph around a keyword match ----

function extractSurroundingText(
  text: string,
  keyword: string,
  maxChars: number = 500
): string {
  const lowerText = text.toLowerCase();
  const lowerKeyword = keyword.toLowerCase();
  const idx = lowerText.indexOf(lowerKeyword);

  if (idx === -1) return "";

  // Find the start of the surrounding context (previous double newline or start of text)
  let start = idx;
  const searchBack = Math.max(0, idx - 200);
  const prevBreak = lowerText.lastIndexOf("\n\n", idx);
  if (prevBreak >= searchBack) {
    start = prevBreak + 2;
  } else {
    const prevNewline = lowerText.lastIndexOf("\n", idx);
    start = prevNewline >= searchBack ? prevNewline + 1 : searchBack;
  }

  // Find the end of the surrounding context (next double newline or limit)
  let end = idx + keyword.length;
  const searchForward = Math.min(text.length, idx + 300);
  const nextBreak = lowerText.indexOf("\n\n", idx + keyword.length);
  if (nextBreak !== -1 && nextBreak <= searchForward) {
    end = nextBreak;
  } else {
    const nextNewline = lowerText.indexOf("\n", idx + keyword.length);
    end = nextNewline !== -1 && nextNewline <= searchForward ? nextNewline : searchForward;
  }

  let extracted = text.substring(start, end).trim();

  // Enforce max length
  if (extracted.length > maxChars) {
    extracted = extracted.substring(0, maxChars) + "...";
  }

  return extracted;
}

// ---- Helper: Extract dates from text ----

function extractDatesFromText(text: string): Date[] {
  const dates: Date[] = [];

  // Match patterns: YYYY-MM-DD, DD/MM/YYYY, Month DD YYYY, DD Month YYYY
  const patterns = [
    /\b(\d{4})-(\d{2})-(\d{2})\b/g,
    /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g,
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})\b/gi,
    /\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December),?\s+(\d{4})\b/gi,
  ];

  const monthMap: Record<string, number> = {
    january: 0, february: 1, march: 2, april: 3,
    may: 4, june: 5, july: 6, august: 7,
    september: 8, october: 9, november: 10, december: 11,
  };

  // YYYY-MM-DD
  let match;
  const isoRegex = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
  while ((match = isoRegex.exec(text)) !== null) {
    const d = new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
    if (!isNaN(d.getTime())) dates.push(d);
  }

  // DD/MM/YYYY
  const slashRegex = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g;
  while ((match = slashRegex.exec(text)) !== null) {
    const d = new Date(parseInt(match[3]), parseInt(match[2]) - 1, parseInt(match[1]));
    if (!isNaN(d.getTime())) dates.push(d);
  }

  // Month DD, YYYY
  const monthDayRegex =
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})\b/gi;
  while ((match = monthDayRegex.exec(text)) !== null) {
    const m = monthMap[match[1].toLowerCase()];
    if (m !== undefined) {
      const d = new Date(parseInt(match[3]), m, parseInt(match[2]));
      if (!isNaN(d.getTime())) dates.push(d);
    }
  }

  // DD Month YYYY
  const dayMonthRegex =
    /\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December),?\s+(\d{4})\b/gi;
  while ((match = dayMonthRegex.exec(text)) !== null) {
    const m = monthMap[match[2].toLowerCase()];
    if (m !== undefined) {
      const d = new Date(parseInt(match[3]), m, parseInt(match[1]));
      if (!isNaN(d.getTime())) dates.push(d);
    }
  }

  return dates;
}

// ---- Plugin Registration ----

const plugin = {
  id: "larry-docreview",
  name: "Larry Document Review Tools",
  description:
    "PDF extraction, clause identification, version diffing, playbook checking, privilege logging, Bates numbering, and eDiscovery triage",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {},
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;

    logger.info("Larry Document Review extension loading...");

    const workspacePath = process.env.HOME
      ? path.join(process.env.HOME, ".openclaw", "workspace")
      : "/home/node/.openclaw/workspace";

    // ── Tool 1: extract_document_text ─────────────────────────────────────

    api.registerTool({
      name: "extract_document_text",
      description:
        "Extract text content from a document in the Documents/ folder. Supports PDF files (via pdf-parse), plain text (.txt), and Markdown (.md). Returns the full text, page count (for PDFs), and metadata. Use this to ingest documents before running clause identification, playbook checks, or eDiscovery triage.",
      parameters: {
        type: "object",
        properties: {
          filename: {
            type: "string",
            description:
              "Name of the file in the Documents/ folder (e.g., 'contract.pdf', 'agreement.txt')",
          },
        },
        required: ["filename"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const filePath = resolveDocPath(workspacePath, args.filename);

          if (!fs.existsSync(filePath)) {
            return {
              content: [
                {
                  type: "text",
                  text: `File not found: ${args.filename}\n\nLooked in: ${path.join(workspacePath, "Documents")}\n\nMake sure the file has been uploaded to the Documents/ folder in the workspace.`,
                },
              ],
            };
          }

          const ext = path.extname(args.filename).toLowerCase();

          if (ext === ".pdf") {
            const result = await extractPdfText(filePath);
            let output = `**Document:** ${args.filename}\n`;
            output += `**Pages:** ${result.pages}\n`;
            if (result.metadata && Object.keys(result.metadata).length > 0) {
              output += `**Metadata:** ${JSON.stringify(result.metadata, null, 2)}\n`;
            }
            output += `\n---\n\n${result.text}`;
            return {
              content: [{ type: "text", text: output }],
            };
          }

          if (ext === ".txt" || ext === ".md") {
            const content = fs.readFileSync(filePath, "utf-8");
            const lineCount = content.split("\n").length;
            let output = `**Document:** ${args.filename}\n`;
            output += `**Lines:** ${lineCount}\n`;
            output += `**Size:** ${fs.statSync(filePath).size} bytes\n`;
            output += `\n---\n\n${content}`;
            return {
              content: [{ type: "text", text: output }],
            };
          }

          // Attempt to read as plain text for other extensions
          try {
            const content = fs.readFileSync(filePath, "utf-8");
            let output = `**Document:** ${args.filename}\n`;
            output += `**Size:** ${fs.statSync(filePath).size} bytes\n`;
            output += `**Note:** Unrecognized file extension (${ext}). Attempting plain text read.\n`;
            output += `\n---\n\n${content}`;
            return {
              content: [{ type: "text", text: output }],
            };
          } catch {
            return {
              content: [
                {
                  type: "text",
                  text: `Unsupported file type: ${ext}. Supported formats: .pdf, .txt, .md`,
                },
              ],
            };
          }
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `Error extracting document text: ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 2: identify_clauses ──────────────────────────────────────────

    api.registerTool({
      name: "identify_clauses",
      description:
        "Scan contract text to identify key clauses, assess risk levels, and flag deviations from standard benchmarks. Matches clauses by keyword search, extracts surrounding text, and evaluates risk indicators. Returns identified clauses with risk assessments and a list of expected but missing clauses. Use after extracting text from a contract document.",
      parameters: {
        type: "object",
        properties: {
          contract_text: {
            type: "string",
            description: "The full text of the contract to analyze",
          },
          contract_type: {
            type: "string",
            description: "Type of contract being analyzed",
            enum: [
              "employment",
              "commercial",
              "lease",
              "nda",
              "services",
              "purchase",
            ],
          },
        },
        required: ["contract_text", "contract_type"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const contractText: string = args.contract_text;
          const contractType: ContractType = args.contract_type as ContractType;
          const lowerText = contractText.toLowerCase();

          const clauseDefs = CLAUSE_LIBRARY[contractType];
          if (!clauseDefs || clauseDefs.length === 0) {
            return {
              content: [
                {
                  type: "text",
                  text: `No clause definitions found for contract type: ${contractType}. Available types: ${Object.keys(CLAUSE_LIBRARY).join(", ")}`,
                },
              ],
            };
          }

          const identifiedClauses: IdentifiedClause[] = [];
          const missingClauses: string[] = [];

          for (const clauseDef of clauseDefs) {
            // Search for any matching keyword
            let foundKeyword: string | null = null;
            let extractedText = "";

            for (const keyword of clauseDef.keywords) {
              if (lowerText.includes(keyword.toLowerCase())) {
                foundKeyword = keyword;
                extractedText = extractSurroundingText(
                  contractText,
                  keyword,
                  500
                );
                break;
              }
            }

            if (!foundKeyword || !extractedText) {
              missingClauses.push(clauseDef.type);
              continue;
            }

            // Assess risk level based on risk indicators present in the extracted text
            const lowerExtracted = extractedText.toLowerCase();
            const triggeredIndicators: string[] = [];

            for (const indicator of clauseDef.risk_indicators) {
              if (lowerExtracted.includes(indicator.toLowerCase())) {
                triggeredIndicators.push(indicator);
              }
            }

            let riskLevel: RiskLevel;
            let recommendation: string;

            if (triggeredIndicators.length >= 2) {
              riskLevel = "high";
              recommendation = `HIGH RISK: Multiple risk indicators found (${triggeredIndicators.join(", ")}). Benchmark: ${clauseDef.standard_benchmark}. This clause requires immediate review and likely renegotiation.`;
            } else if (triggeredIndicators.length === 1) {
              riskLevel = "medium";
              recommendation = `MEDIUM RISK: Risk indicator found (${triggeredIndicators[0]}). Benchmark: ${clauseDef.standard_benchmark}. Consider negotiating to align with standard practice.`;
            } else {
              riskLevel = "low";
              recommendation = `LOW RISK: No risk indicators detected. Benchmark: ${clauseDef.standard_benchmark}. Clause appears to meet standard expectations, but review for specific terms.`;
            }

            identifiedClauses.push({
              type: clauseDef.type,
              text: extractedText,
              risk_level: riskLevel,
              recommendation,
            });
          }

          // Format output
          let output = `## Clause Analysis: ${contractType.toUpperCase()} Contract\n\n`;
          output += `**Clauses Found:** ${identifiedClauses.length} of ${clauseDefs.length} expected\n`;
          output += `**Missing Clauses:** ${missingClauses.length > 0 ? missingClauses.join(", ") : "None"}\n\n`;

          const highRisk = identifiedClauses.filter((c) => c.risk_level === "high");
          const medRisk = identifiedClauses.filter((c) => c.risk_level === "medium");

          if (highRisk.length > 0) {
            output += `**HIGH RISK CLAUSES: ${highRisk.length}**\n`;
          }
          if (medRisk.length > 0) {
            output += `**MEDIUM RISK CLAUSES: ${medRisk.length}**\n`;
          }

          output += "\n---\n\n";

          for (const clause of identifiedClauses) {
            const riskEmoji =
              clause.risk_level === "high"
                ? "[HIGH]"
                : clause.risk_level === "medium"
                ? "[MEDIUM]"
                : "[LOW]";

            output += `### ${clause.type.replace(/_/g, " ").toUpperCase()} ${riskEmoji}\n\n`;
            output += `**Extracted Text:**\n> ${clause.text}\n\n`;
            output += `**Assessment:** ${clause.recommendation}\n\n`;
            output += "---\n\n";
          }

          if (missingClauses.length > 0) {
            output += `### MISSING CLAUSES\n\n`;
            output += `The following clauses were expected for a ${contractType} contract but were not found:\n\n`;
            for (const missing of missingClauses) {
              const def = clauseDefs.find((d) => d.type === missing);
              output += `- **${missing.replace(/_/g, " ").toUpperCase()}**: Expected keywords: ${def ? def.keywords.join(", ") : "N/A"}. Benchmark: ${def ? def.standard_benchmark : "N/A"}\n`;
            }
            output += `\nMissing clauses should be added or confirmed as intentionally excluded.\n`;
          }

          return {
            content: [{ type: "text", text: output }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `Error identifying clauses: ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 3: compare_versions ──────────────────────────────────────────

    api.registerTool({
      name: "compare_versions",
      description:
        "Compare two versions of a document using line-by-line LCS (Longest Common Subsequence) diff. Returns additions, deletions, and a formatted diff output with +/- markers and summary statistics. Use this to track changes between contract drafts or document revisions.",
      parameters: {
        type: "object",
        properties: {
          text_a: {
            type: "string",
            description: "The text of version A (original / earlier version)",
          },
          text_b: {
            type: "string",
            description: "The text of version B (revised / later version)",
          },
          label_a: {
            type: "string",
            description: "Label for version A (default: 'Version A')",
          },
          label_b: {
            type: "string",
            description: "Label for version B (default: 'Version B')",
          },
        },
        required: ["text_a", "text_b"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const labelA = args.label_a || "Version A";
          const labelB = args.label_b || "Version B";

          const linesA = (args.text_a || "").split("\n");
          const linesB = (args.text_b || "").split("\n");

          const diffEntries = lcsLineDiff(linesA, linesB);

          const additions: string[] = [];
          const deletions: string[] = [];
          let modificationCount = 0;

          // Build formatted diff output
          let diffOutput = `## Document Comparison: ${labelA} vs ${labelB}\n\n`;
          diffOutput += "```diff\n";

          for (const entry of diffEntries) {
            switch (entry.type) {
              case "addition":
                additions.push(entry.line);
                diffOutput += `+ ${entry.line}\n`;
                break;
              case "deletion":
                deletions.push(entry.line);
                diffOutput += `- ${entry.line}\n`;
                break;
              case "unchanged":
                diffOutput += `  ${entry.line}\n`;
                break;
            }
          }

          diffOutput += "```\n\n";

          // Estimate modifications: paired adjacent deletions and additions
          // are likely modifications rather than pure add/remove
          const pairedMods: { old: string; new: string }[] = [];
          let delIdx = 0;
          let addIdx = 0;

          // Simple heuristic: walk through diff entries and pair consecutive del+add
          for (let k = 0; k < diffEntries.length - 1; k++) {
            if (
              diffEntries[k].type === "deletion" &&
              diffEntries[k + 1].type === "addition"
            ) {
              pairedMods.push({
                old: diffEntries[k].line,
                new: diffEntries[k + 1].line,
              });
              modificationCount++;
            }
          }

          // Summary
          let summary = `## Summary\n\n`;
          summary += `| Metric | Count |\n`;
          summary += `|--------|-------|\n`;
          summary += `| Lines in ${labelA} | ${linesA.length} |\n`;
          summary += `| Lines in ${labelB} | ${linesB.length} |\n`;
          summary += `| Additions | ${additions.length} |\n`;
          summary += `| Deletions | ${deletions.length} |\n`;
          summary += `| Likely Modifications | ${modificationCount} |\n`;
          summary += `| Unchanged Lines | ${diffEntries.filter((e) => e.type === "unchanged").length} |\n`;

          if (additions.length === 0 && deletions.length === 0) {
            summary += `\n**The two versions are identical.**\n`;
          } else {
            const changePercent = (
              ((additions.length + deletions.length) /
                Math.max(linesA.length, linesB.length, 1)) *
              100
            ).toFixed(1);
            summary += `\n**Change Magnitude:** ${changePercent}% of lines affected\n`;
          }

          if (pairedMods.length > 0) {
            summary += `\n### Key Modifications\n\n`;
            for (const mod of pairedMods.slice(0, 20)) {
              if (mod.old.trim() || mod.new.trim()) {
                summary += `- **Was:** ${mod.old.trim() || "(empty line)"}\n`;
                summary += `  **Now:** ${mod.new.trim() || "(empty line)"}\n\n`;
              }
            }
            if (pairedMods.length > 20) {
              summary += `\n*(${pairedMods.length - 20} more modifications not shown)*\n`;
            }
          }

          return {
            content: [{ type: "text", text: diffOutput + summary }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `Error comparing versions: ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 4: check_against_playbook ────────────────────────────────────

    api.registerTool({
      name: "check_against_playbook",
      description:
        "Check a contract against the firm's playbook standards for a given contract type. Verifies required clauses are present and assesses compliance with best practices. Returns missing clauses, deviations, compliant items, and actionable recommendations. Use after extracting contract text to ensure it meets minimum Ontario legal practice standards.",
      parameters: {
        type: "object",
        properties: {
          contract_text: {
            type: "string",
            description: "The full text of the contract to check",
          },
          contract_type: {
            type: "string",
            description: "Type of contract being checked",
            enum: ["employment", "commercial", "lease", "nda"],
          },
        },
        required: ["contract_text", "contract_type"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const contractText: string = args.contract_text;
          const contractType: ContractType = args.contract_type as ContractType;
          const lowerText = contractText.toLowerCase();

          const standards = PLAYBOOK_STANDARDS[contractType];
          if (!standards) {
            return {
              content: [
                {
                  type: "text",
                  text: `No playbook standards defined for contract type: ${contractType}. Available types: ${Object.keys(PLAYBOOK_STANDARDS).join(", ")}`,
                },
              ],
            };
          }

          const clauseDefs = CLAUSE_LIBRARY[contractType] || [];

          const missingClauses: string[] = [];
          const compliant: string[] = [];
          const deviations: string[] = [];
          const recommendations: string[] = [];

          // Check required clauses
          for (const requiredClause of standards.required_clauses) {
            const clauseDef = clauseDefs.find((d) => d.type === requiredClause);
            if (!clauseDef) {
              missingClauses.push(requiredClause);
              recommendations.push(
                `Add a ${requiredClause.replace(/_/g, " ")} clause (no definition available for this contract type)`
              );
              continue;
            }

            // Search for any keyword
            let found = false;
            for (const keyword of clauseDef.keywords) {
              if (lowerText.includes(keyword.toLowerCase())) {
                found = true;
                break;
              }
            }

            if (!found) {
              missingClauses.push(requiredClause);
              recommendations.push(
                `REQUIRED: Add ${requiredClause.replace(/_/g, " ")} clause. Benchmark: ${clauseDef.standard_benchmark}`
              );
            } else {
              // Check for risk indicators in the clause
              const extractedText = extractSurroundingText(
                contractText,
                clauseDef.keywords[0],
                500
              );
              const lowerExtracted = extractedText.toLowerCase();
              const triggeredIndicators: string[] = [];

              for (const indicator of clauseDef.risk_indicators) {
                if (lowerExtracted.includes(indicator.toLowerCase())) {
                  triggeredIndicators.push(indicator);
                }
              }

              if (triggeredIndicators.length > 0) {
                deviations.push(
                  `${requiredClause.replace(/_/g, " ")}: risk indicators found (${triggeredIndicators.join(", ")})`
                );
                recommendations.push(
                  `REVISE: ${requiredClause.replace(/_/g, " ")} clause deviates from benchmark. Risk indicators: ${triggeredIndicators.join(", ")}. Benchmark: ${clauseDef.standard_benchmark}`
                );
              } else {
                compliant.push(requiredClause.replace(/_/g, " "));
              }
            }
          }

          // Assess best practices
          const bestPracticeResults: { practice: string; met: boolean; note: string }[] = [];

          for (const practice of standards.best_practices) {
            // Simple heuristic: extract key terms from the practice and search for them
            const practiceTerms = practice.toLowerCase().split(/\s+/);
            const significantTerms = practiceTerms.filter(
              (t) => t.length > 4 && !["should", "include", "clause"].includes(t)
            );

            let matchCount = 0;
            for (const term of significantTerms) {
              if (lowerText.includes(term)) matchCount++;
            }

            const met = significantTerms.length > 0 && matchCount >= Math.ceil(significantTerms.length * 0.5);
            bestPracticeResults.push({
              practice,
              met,
              note: met
                ? "Appears addressed in contract text"
                : "Not clearly addressed in contract text",
            });

            if (!met) {
              recommendations.push(`BEST PRACTICE: ${practice}`);
            }
          }

          // Format output
          let output = `## Playbook Compliance Check: ${contractType.toUpperCase()} Contract\n\n`;

          // Score
          const totalChecks = standards.required_clauses.length + standards.best_practices.length;
          const passedChecks = compliant.length + bestPracticeResults.filter((b) => b.met).length;
          const score = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 0;

          output += `**Compliance Score:** ${score}% (${passedChecks}/${totalChecks} checks passed)\n\n`;

          if (missingClauses.length > 0) {
            output += `### Missing Required Clauses\n\n`;
            for (const mc of missingClauses) {
              output += `- **${mc.replace(/_/g, " ").toUpperCase()}** -- REQUIRED but not found\n`;
            }
            output += "\n";
          }

          if (deviations.length > 0) {
            output += `### Deviations from Standards\n\n`;
            for (const dev of deviations) {
              output += `- ${dev}\n`;
            }
            output += "\n";
          }

          if (compliant.length > 0) {
            output += `### Compliant Clauses\n\n`;
            for (const c of compliant) {
              output += `- ${c.toUpperCase()} -- meets benchmark\n`;
            }
            output += "\n";
          }

          output += `### Best Practices Assessment\n\n`;
          for (const bp of bestPracticeResults) {
            const status = bp.met ? "MET" : "NOT MET";
            output += `- [${status}] ${bp.practice}\n`;
          }

          if (recommendations.length > 0) {
            output += `\n### Recommendations\n\n`;
            for (let i = 0; i < recommendations.length; i++) {
              output += `${i + 1}. ${recommendations[i]}\n`;
            }
          }

          return {
            content: [{ type: "text", text: output }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `Error checking against playbook: ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 5: generate_privilege_log ────────────────────────────────────

    api.registerTool({
      name: "generate_privilege_log",
      description:
        "Create a privilege log entry for a document and append it to the running privilege log (Documents/privilege_log.md). Each entry records the document ID, date, author, recipients, description, privilege type (solicitor-client, litigation, settlement, or common interest), and the basis for claiming privilege. Returns the formatted entry and running total. Use during document review to maintain a complete privilege log for production.",
      parameters: {
        type: "object",
        properties: {
          doc_id: {
            type: "string",
            description: "Document identifier (e.g., Bates number or filename)",
          },
          date: {
            type: "string",
            description: "Date of the document (YYYY-MM-DD)",
          },
          author: {
            type: "string",
            description: "Author of the document",
          },
          recipients: {
            type: "array",
            items: { type: "string" },
            description: "List of recipients",
          },
          description: {
            type: "string",
            description: "Brief description of the document contents",
          },
          privilege_type: {
            type: "string",
            description: "Type of privilege claimed",
            enum: [
              "solicitor_client",
              "litigation",
              "settlement",
              "common_interest",
            ],
          },
          basis: {
            type: "string",
            description:
              "Legal basis for claiming privilege (e.g., 'Communication between solicitor and client for purpose of obtaining legal advice')",
          },
        },
        required: [
          "doc_id",
          "date",
          "author",
          "recipients",
          "description",
          "privilege_type",
          "basis",
        ],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const docsDir = path.join(workspacePath, "Documents");
          if (!fs.existsSync(docsDir)) {
            fs.mkdirSync(docsDir, { recursive: true });
          }

          const logPath = path.join(docsDir, "privilege_log.md");
          const recipientsList = (args.recipients as string[]).join("; ");

          const privilegeLabels: Record<string, string> = {
            solicitor_client: "Solicitor-Client Privilege",
            litigation: "Litigation Privilege",
            settlement: "Settlement Privilege",
            common_interest: "Common Interest Privilege",
          };

          const privilegeLabel =
            privilegeLabels[args.privilege_type] || args.privilege_type;

          // Check if log file exists; if not, create with header
          let entryCount = 0;
          if (!fs.existsSync(logPath)) {
            const header = `# Privilege Log\n\n| # | Doc ID | Date | Author | Recipients | Description | Privilege Type | Basis |\n|---|--------|------|--------|------------|-------------|----------------|-------|\n`;
            fs.writeFileSync(logPath, header, "utf-8");
          } else {
            // Count existing entries (lines that start with | and have a number)
            const existing = fs.readFileSync(logPath, "utf-8");
            const lines = existing.split("\n");
            for (const line of lines) {
              if (line.match(/^\|\s*\d+\s*\|/)) {
                entryCount++;
              }
            }
          }

          entryCount++;

          // Append the new entry
          const entryRow = `| ${entryCount} | ${args.doc_id} | ${args.date} | ${args.author} | ${recipientsList} | ${args.description} | ${privilegeLabel} | ${args.basis} |\n`;

          fs.appendFileSync(logPath, entryRow, "utf-8");

          let output = `**Privilege Log Entry Added (#${entryCount})**\n\n`;
          output += `| Field | Value |\n`;
          output += `|-------|-------|\n`;
          output += `| Doc ID | ${args.doc_id} |\n`;
          output += `| Date | ${args.date} |\n`;
          output += `| Author | ${args.author} |\n`;
          output += `| Recipients | ${recipientsList} |\n`;
          output += `| Description | ${args.description} |\n`;
          output += `| Privilege Type | ${privilegeLabel} |\n`;
          output += `| Basis | ${args.basis} |\n`;
          output += `\n**Log file:** ${logPath}\n`;
          output += `**Total entries in log:** ${entryCount}\n`;

          return {
            content: [{ type: "text", text: output }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `Error generating privilege log entry: ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 6: bates_number ──────────────────────────────────────────────

    api.registerTool({
      name: "bates_number",
      description:
        "Assign sequential Bates numbers to a set of documents. Each document receives a range based on its page count. Numbers are zero-padded to 6 digits with a prefix (e.g., DEF000001-DEF000015). Returns per-document assignments, total pages, and the next available number. Use when preparing documents for production in litigation.",
      parameters: {
        type: "object",
        properties: {
          prefix: {
            type: "string",
            description:
              "Bates number prefix (e.g., 'DEF' for defendant, 'PLT' for plaintiff)",
          },
          start_number: {
            type: "number",
            description: "Starting number for Bates numbering (e.g., 1)",
          },
          documents: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                  description: "Document name or identifier",
                },
                page_count: {
                  type: "number",
                  description: "Number of pages in the document",
                },
              },
              required: ["name", "page_count"],
            },
            description: "Array of documents with name and page count",
          },
        },
        required: ["prefix", "start_number", "documents"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const prefix: string = args.prefix;
          const startNumber: number = args.start_number;
          const documents: { name: string; page_count: number }[] =
            args.documents;

          if (!documents || documents.length === 0) {
            return {
              content: [
                {
                  type: "text",
                  text: "No documents provided. Please provide an array of documents with name and page_count.",
                },
              ],
            };
          }

          const pad = (n: number): string => String(n).padStart(6, "0");

          let currentNumber = startNumber;
          let totalPages = 0;

          const assignments: {
            doc_name: string;
            range_start: string;
            range_end: string;
            page_count: number;
          }[] = [];

          for (const doc of documents) {
            const rangeStart = `${prefix}${pad(currentNumber)}`;
            const rangeEnd = `${prefix}${pad(currentNumber + doc.page_count - 1)}`;

            assignments.push({
              doc_name: doc.name,
              range_start: rangeStart,
              range_end: rangeEnd,
              page_count: doc.page_count,
            });

            totalPages += doc.page_count;
            currentNumber += doc.page_count;
          }

          let output = `## Bates Numbering Assignment\n\n`;
          output += `**Prefix:** ${prefix}\n`;
          output += `**Starting Number:** ${startNumber}\n`;
          output += `**Total Documents:** ${documents.length}\n`;
          output += `**Total Pages:** ${totalPages}\n`;
          output += `**Next Available Number:** ${prefix}${pad(currentNumber)}\n\n`;

          output += `| Document | Pages | Bates Range |\n`;
          output += `|----------|-------|-------------|\n`;

          for (const a of assignments) {
            output += `| ${a.doc_name} | ${a.page_count} | ${a.range_start} - ${a.range_end} |\n`;
          }

          output += `\n**Full range:** ${prefix}${pad(startNumber)} to ${prefix}${pad(currentNumber - 1)}\n`;

          return {
            content: [{ type: "text", text: output }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `Error assigning Bates numbers: ${err.message}`,
              },
            ],
          };
        }
      },
    });

    // ── Tool 7: ediscovery_triage ─────────────────────────────────────────

    api.registerTool({
      name: "ediscovery_triage",
      description:
        "Score a document for eDiscovery relevance (0-100) based on key term frequency, date relevance, custodian mentions, and privilege indicators. Returns a breakdown of the score by factor and a recommendation (Review, Flag, or Skip). Use during document review to prioritize which documents need full review versus which can be deprioritized.",
      parameters: {
        type: "object",
        properties: {
          document_text: {
            type: "string",
            description: "The full text of the document to triage",
          },
          key_terms: {
            type: "array",
            items: { type: "string" },
            description:
              "List of key terms/phrases relevant to the matter (e.g., ['breach', 'termination', 'October 2024'])",
          },
          date_range: {
            type: "object",
            properties: {
              start: {
                type: "string",
                description: "Start date of relevant period (YYYY-MM-DD)",
              },
              end: {
                type: "string",
                description: "End date of relevant period (YYYY-MM-DD)",
              },
            },
            description:
              "Optional date range for relevance scoring. Documents with dates in this range score higher.",
          },
          custodians: {
            type: "array",
            items: { type: "string" },
            description:
              "Optional list of custodian names to search for (e.g., ['John Smith', 'Jane Doe'])",
          },
          privilege_keywords: {
            type: "array",
            items: { type: "string" },
            description:
              "Optional list of privilege-related keywords to detect (defaults to: privileged, without prejudice, solicitor-client, attorney-client, legal advice, litigation privilege)",
          },
        },
        required: ["document_text", "key_terms"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const docText: string = args.document_text;
          const lowerText = docText.toLowerCase();
          const keyTerms: string[] = args.key_terms;

          // ── Factor 1: Key Term Frequency (max 40 points) ──

          let totalTermHits = 0;
          const termBreakdown: { term: string; count: number }[] = [];

          for (const term of keyTerms) {
            const lowerTerm = term.toLowerCase();
            let count = 0;
            let searchIdx = 0;

            while (true) {
              const found = lowerText.indexOf(lowerTerm, searchIdx);
              if (found === -1) break;
              count++;
              searchIdx = found + lowerTerm.length;
            }

            termBreakdown.push({ term, count });
            totalTermHits += count;
          }

          // Normalize: scale based on total hits relative to document length
          // More hits in a shorter document = more relevant
          const docWords = docText.split(/\s+/).length;
          const termDensity =
            docWords > 0 ? (totalTermHits / docWords) * 1000 : 0;

          // Score: 0-40 points. Density of 5+ per 1000 words = max score
          const termScore = Math.min(40, Math.round(termDensity * 8));

          // ── Factor 2: Date Relevance (max 20 points) ──

          let dateScore = 0;
          let dateNote = "No date range specified";

          if (args.date_range && args.date_range.start && args.date_range.end) {
            const rangeStart = new Date(args.date_range.start);
            const rangeEnd = new Date(args.date_range.end);
            const docDates = extractDatesFromText(docText);

            if (docDates.length > 0) {
              let inRangeCount = 0;
              for (const d of docDates) {
                if (d >= rangeStart && d <= rangeEnd) {
                  inRangeCount++;
                }
              }

              if (inRangeCount > 0) {
                // At least one date in range = significant relevance
                dateScore = Math.min(20, 10 + inRangeCount * 5);
                dateNote = `${inRangeCount} of ${docDates.length} dates fall within relevant period`;
              } else {
                dateScore = 0;
                dateNote = `${docDates.length} dates found but none within ${args.date_range.start} to ${args.date_range.end}`;
              }
            } else {
              dateScore = 5; // Neutral: no dates found, cannot exclude
              dateNote = "No dates detected in document";
            }
          }

          // ── Factor 3: Custodian Mentions (max 20 points) ──

          let custodianScore = 0;
          let custodianNote = "No custodians specified";
          const custodianHits: string[] = [];

          if (args.custodians && args.custodians.length > 0) {
            for (const custodian of args.custodians as string[]) {
              if (lowerText.includes(custodian.toLowerCase())) {
                custodianHits.push(custodian);
              }
            }

            if (custodianHits.length > 0) {
              custodianScore = Math.min(
                20,
                custodianHits.length * 10
              );
              custodianNote = `Custodians found: ${custodianHits.join(", ")}`;
            } else {
              custodianScore = 0;
              custodianNote = "No custodian names found in document";
            }
          }

          // ── Factor 4: Privilege Indicators (max 20 points) ──

          const defaultPrivilegeKeywords = [
            "privileged",
            "without prejudice",
            "solicitor-client",
            "attorney-client",
            "legal advice",
            "litigation privilege",
          ];
          const privKeywords: string[] =
            args.privilege_keywords && args.privilege_keywords.length > 0
              ? args.privilege_keywords
              : defaultPrivilegeKeywords;

          let privilegeScore = 0;
          const privilegeHits: string[] = [];

          for (const pk of privKeywords) {
            if (lowerText.includes(pk.toLowerCase())) {
              privilegeHits.push(pk);
            }
          }

          if (privilegeHits.length > 0) {
            privilegeScore = Math.min(20, privilegeHits.length * 10);
          }

          const privilegeNote =
            privilegeHits.length > 0
              ? `Privilege indicators found: ${privilegeHits.join(", ")}`
              : "No privilege indicators detected";

          // ── Total Score & Recommendation ──

          const totalScore = termScore + dateScore + custodianScore + privilegeScore;

          let recommendation: string;
          if (totalScore >= 60) {
            recommendation = "REVIEW - High relevance. This document should be reviewed in full by counsel.";
          } else if (totalScore >= 30) {
            recommendation = "FLAG - Moderate relevance. Flag for secondary review; may contain relevant material.";
          } else {
            recommendation = "SKIP - Low relevance. Deprioritize unless other factors indicate significance.";
          }

          // Privilege-specific override
          if (privilegeHits.length > 0) {
            recommendation +=
              "\n\nPRIVILEGE ALERT: This document contains privilege indicators. If privileged, it must be logged and withheld from production. Use generate_privilege_log to record the privilege claim.";
          }

          // Format output
          let output = `## eDiscovery Triage Report\n\n`;
          output += `**Relevance Score:** ${totalScore}/100\n\n`;

          output += `| Factor | Points | Details |\n`;
          output += `|--------|--------|---------|\n`;
          output += `| Key Term Frequency | ${termScore}/40 | ${totalTermHits} hits across ${keyTerms.length} terms (${termDensity.toFixed(1)} per 1000 words) |\n`;
          output += `| Date Relevance | ${dateScore}/20 | ${dateNote} |\n`;
          output += `| Custodian Mentions | ${custodianScore}/20 | ${custodianNote} |\n`;
          output += `| Privilege Indicators | ${privilegeScore}/20 | ${privilegeNote} |\n`;
          output += `\n**Recommendation:** ${recommendation}\n`;

          // Term-level breakdown
          if (termBreakdown.some((t) => t.count > 0)) {
            output += `\n### Key Term Breakdown\n\n`;
            output += `| Term | Occurrences |\n`;
            output += `|------|-------------|\n`;
            for (const t of termBreakdown) {
              output += `| ${t.term} | ${t.count} |\n`;
            }
          }

          // Document stats
          output += `\n### Document Statistics\n\n`;
          output += `- **Word count:** ${docWords}\n`;
          output += `- **Character count:** ${docText.length}\n`;

          return {
            content: [{ type: "text", text: output }],
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `Error in eDiscovery triage: ${err.message}`,
              },
            ],
          };
        }
      },
    });

    logger.info("Larry Document Review extension loaded -- 7 tools registered");
  },
};

export default plugin;
