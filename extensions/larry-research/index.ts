import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type { Jurisdiction } from "./types.js";
import { LEGISLATION_PORTALS } from "./types.js";

// ─── Helpers ────────────────────────────────────────────────────────────────

const JURISDICTION_NAMES: Record<Jurisdiction, string> = {
  ON: "Ontario",
  BC: "British Columbia",
  AB: "Alberta",
  SK: "Saskatchewan",
  MB: "Manitoba",
  QC: "Quebec",
  NB: "New Brunswick",
  NS: "Nova Scotia",
  PE: "Prince Edward Island",
  NL: "Newfoundland and Labrador",
  federal: "Federal (Canada)",
};

function getJurisdictionName(code: string): string {
  return JURISDICTION_NAMES[code as Jurisdiction] || code;
}

// ─── Plugin Registration ────────────────────────────────────────────────────

const plugin = {
  id: "larry-research",
  name: "Larry Research Tools",
  description:
    "Enhanced legal research tools — legislation search, IRAC memos, precedent similarity, headnotes, legislation tracking, jurisdiction comparison",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {},
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;

    logger.info("Larry Research extension loading...");

    // ── Tool 1: search_legislation ────────────────────────────────────────

    api.registerTool({
      name: "search_legislation",
      description:
        "Search provincial or federal legislation portals for statutes, regulations, and legislative provisions. Maps the jurisdiction to its official legislation portal URL and returns search instructions. Use this when you need to find the text of a specific statute or regulation, or browse legislation by topic.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description:
              "Search query — statute name, topic, or keywords (e.g., 'Limitations Act', 'employment standards', 'residential tenancy')",
          },
          jurisdiction: {
            type: "string",
            description: "Jurisdiction code",
            enum: [
              "ON",
              "BC",
              "AB",
              "SK",
              "MB",
              "QC",
              "NB",
              "NS",
              "PE",
              "NL",
              "federal",
            ],
          },
          statute_name: {
            type: "string",
            description:
              "Specific statute name to search for (optional — narrows search to a particular Act)",
          },
        },
        required: ["query", "jurisdiction"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const jurisdiction = args.jurisdiction as Jurisdiction;
        const portal = LEGISLATION_PORTALS[jurisdiction];

        if (!portal) {
          return {
            content: [
              {
                type: "text",
                text: `Unknown jurisdiction: ${args.jurisdiction}. Supported jurisdictions: ${Object.keys(LEGISLATION_PORTALS).join(", ")}`,
              },
            ],
          };
        }

        const jurisdictionName = getJurisdictionName(jurisdiction);
        const query = args.query as string;
        const statuteName = args.statute_name as string | undefined;

        let searchTarget = query;
        if (statuteName) {
          searchTarget = `${statuteName} ${query}`;
        }

        // Build the search URL with query parameter where possible
        let directSearchUrl: string;
        switch (jurisdiction) {
          case "ON":
            directSearchUrl = `${portal.searchUrl}?search=${encodeURIComponent(searchTarget)}`;
            break;
          case "BC":
            directSearchUrl = `${portal.searchUrl}?q=${encodeURIComponent(searchTarget)}`;
            break;
          case "federal":
            directSearchUrl = `${portal.searchUrl}?txtS3archA1l=${encodeURIComponent(searchTarget)}&txtT1tl3=${encodeURIComponent(statuteName || "")}&ddC0teleworlds=0`;
            break;
          case "QC":
            directSearchUrl = `${portal.searchUrl}?search=${encodeURIComponent(searchTarget)}`;
            break;
          case "NB":
            directSearchUrl = `${portal.searchUrl}?q=${encodeURIComponent(searchTarget)}`;
            break;
          default:
            directSearchUrl = portal.searchUrl;
            break;
        }

        let instructions = `**Legislation Search: ${jurisdictionName}**\n\n`;
        instructions += `**Portal:** ${portal.name}\n`;
        instructions += `**Query:** ${searchTarget}\n\n`;
        instructions += `**Step 1 — Search the official portal:**\n`;
        instructions += `Use the **xurl** tool to fetch results from:\n${directSearchUrl}\n\n`;
        instructions += `**Step 2 — If the portal search does not return useful results, use Brave search:**\n`;
        instructions += `Search: site:${new URL(portal.baseUrl).hostname} ${searchTarget}\n\n`;

        if (statuteName) {
          instructions += `**Step 3 — Look for the specific statute:**\n`;
          instructions += `Find "${statuteName}" in the results and retrieve the full text or relevant sections.\n\n`;
        }

        instructions += `**Step 4 — Extract and present:**\n`;
        instructions += `- Full title of the statute/regulation\n`;
        instructions += `- Relevant section numbers and text\n`;
        instructions += `- Date of last amendment (if visible)\n`;
        instructions += `- Direct URL to the provision\n`;

        if (jurisdiction === "ON") {
          instructions += `\n**Note:** Ontario e-Laws consolidates statutes and regulations as of the "e-Laws currency date" shown on each page. Always note this date when citing.`;
        }

        return {
          content: [{ type: "text", text: instructions }],
        };
      },
    });

    // ── Tool 2: research_memo ─────────────────────────────────────────────

    api.registerTool({
      name: "research_memo",
      description:
        "Generate a structured IRAC (Issue, Rule, Analysis, Conclusion) legal research memo. Returns a detailed research framework that guides the LLM through issue identification, applicable rules (statutes and case law), analysis applying law to facts, and a conclusion. Instructs verification of all citations via search_canlii before including them.",
      parameters: {
        type: "object",
        properties: {
          issue: {
            type: "string",
            description:
              "The legal issue or question to research (e.g., 'Is the employer liable for constructive dismissal where the employee's hours were reduced by 50%?')",
          },
          jurisdiction: {
            type: "string",
            description: "Jurisdiction for the analysis (default: ON)",
          },
          facts: {
            type: "string",
            description:
              "Relevant facts of the situation — include dates, parties, key events, and any documents referenced",
          },
          relevant_statutes: {
            type: "string",
            description:
              "Known relevant statutes to consider (optional — e.g., 'Employment Standards Act, 2000; Common law wrongful dismissal')",
          },
        },
        required: ["issue", "facts"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const issue = args.issue as string;
        const jurisdiction = (args.jurisdiction as string) || "ON";
        const facts = args.facts as string;
        const relevantStatutes = args.relevant_statutes as string | undefined;
        const jurisdictionName = getJurisdictionName(jurisdiction);

        let memo = `# IRAC RESEARCH MEMO\n\n`;
        memo += `**Jurisdiction:** ${jurisdictionName} (${jurisdiction})\n`;
        memo += `**Date:** ${new Date().toISOString().split("T")[0]}\n\n`;
        memo += `---\n\n`;

        // Issue
        memo += `## I. ISSUE\n\n`;
        memo += `${issue}\n\n`;
        memo += `Restate the issue as a precise legal question that can be answered yes or no, framed in terms of the applicable legal test.\n\n`;

        // Rule
        memo += `## II. RULE\n\n`;
        memo += `### A. Statutory Framework\n\n`;
        if (relevantStatutes) {
          memo += `The following statutes have been identified as potentially relevant:\n`;
          memo += `- ${relevantStatutes.split(/[;,]/).map((s: string) => s.trim()).filter(Boolean).join("\n- ")}\n\n`;
          memo += `**Action:** Use **search_legislation** with jurisdiction="${jurisdiction}" to retrieve the exact text of each statute's relevant provisions. Use **search_canlii** with type="legislation" to find any recent amendments.\n\n`;
        } else {
          memo += `**Action:** Use **search_legislation** with jurisdiction="${jurisdiction}" to identify the governing statute(s) for this issue. Then use **search_canlii** with type="legislation" to verify currency.\n\n`;
        }

        memo += `### B. Case Law\n\n`;
        memo += `**Action:** Use **search_canlii** to find leading cases on this issue. Search for:\n`;
        memo += `1. The legal test or doctrine name (e.g., "constructive dismissal test")\n`;
        memo += `2. Key factual elements (e.g., "reduction in hours constructive dismissal")\n`;
        memo += `3. Any specific case names already known\n\n`;
        memo += `**CRITICAL:** Every case citation MUST be verified via **search_canlii** before inclusion. Do NOT cite a case unless you have confirmed it exists and the citation is correct. If search_canlii cannot find a case, do NOT include it.\n\n`;

        memo += `For each relevant case, note:\n`;
        memo += `- Full citation\n`;
        memo += `- Court and date\n`;
        memo += `- Key ratio decidendi\n`;
        memo += `- How the facts compare to the present situation\n\n`;

        // Analysis
        memo += `## III. ANALYSIS\n\n`;
        memo += `### Facts\n\n`;
        memo += `${facts}\n\n`;
        memo += `### Application of Law to Facts\n\n`;
        memo += `Apply each element of the legal test to the facts:\n\n`;
        memo += `1. **Element 1:** [State the legal element] — Apply to the facts. Cite supporting authority.\n`;
        memo += `2. **Element 2:** [State the legal element] — Apply to the facts. Cite supporting authority.\n`;
        memo += `3. **Continue for each element of the test...**\n\n`;
        memo += `Address counterarguments and distinguish unfavourable cases.\n\n`;

        // Conclusion
        memo += `## IV. CONCLUSION\n\n`;
        memo += `State a clear conclusion answering the issue. Identify the strength of the position (strong/moderate/weak) and any caveats or areas requiring further investigation.\n\n`;
        memo += `---\n\n`;

        memo += `**Research Instructions:**\n`;
        memo += `- Complete each "Action" step above using the appropriate tools\n`;
        memo += `- Do NOT hallucinate or fabricate any case citation — every case must be verified via search_canlii\n`;
        memo += `- If a case cannot be verified, note it as "citation unverified" and exclude from the analysis\n`;
        memo += `- Save the completed memo in Research/memos/ for future reference\n`;
        memo += `- Flag any limitation period concerns via assess_limitation\n`;

        return {
          content: [{ type: "text", text: memo }],
        };
      },
    });

    // ── Tool 3: find_similar_precedents ───────────────────────────────────

    api.registerTool({
      name: "find_similar_precedents",
      description:
        "Search the agent's local memory (Precedents/ and Research/ folders) for semantically similar saved cases and research. Uses built-in memory_search to find previously analyzed cases, saved headnotes, and research memos that relate to the given topic. Zero external dependencies — works entirely from cached research.",
      parameters: {
        type: "object",
        properties: {
          topic: {
            type: "string",
            description:
              "Legal topic or factual scenario to find similar precedents for (e.g., 'slip and fall on icy sidewalk municipal liability')",
          },
          claim_type: {
            type: "string",
            description:
              "Type of claim to narrow the search (optional — e.g., 'negligence', 'breach of contract', 'constructive dismissal')",
          },
          jurisdiction: {
            type: "string",
            description:
              "Jurisdiction to prioritize (optional — e.g., 'ON', 'BC', 'federal')",
          },
        },
        required: ["topic"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const topic = args.topic as string;
        const claimType = args.claim_type as string | undefined;
        const jurisdiction = args.jurisdiction as string | undefined;

        let searchQuery = topic;
        if (claimType) {
          searchQuery += ` ${claimType}`;
        }
        if (jurisdiction) {
          searchQuery += ` ${getJurisdictionName(jurisdiction)}`;
        }

        let instructions = `**Precedent Search (Local Memory)**\n\n`;
        instructions += `**Query:** ${searchQuery}\n\n`;
        instructions += `Use the **memory_search** tool to search for similar cases and research in these locations:\n\n`;
        instructions += `1. **Precedents/** — Previously saved case summaries and analyses\n`;
        instructions += `2. **Research/case_summaries/** — Cases analyzed via the analyze_case tool\n`;
        instructions += `3. **Research/memos/** — Past IRAC research memos\n`;
        instructions += `4. **Matters/** — Existing matter files that may reference similar issues\n\n`;
        instructions += `**Search queries to run (use memory_search for each):**\n`;
        instructions += `- "${topic}"\n`;
        if (claimType) {
          instructions += `- "${claimType} ${topic}"\n`;
        }
        instructions += `- Key legal concepts extracted from the topic\n\n`;
        instructions += `**For each match found, present:**\n`;
        instructions += `- Case name and citation\n`;
        instructions += `- Court, jurisdiction, and date\n`;
        instructions += `- Why it is similar (factual or legal parallels)\n`;
        instructions += `- Key ratio or holding that applies\n`;
        instructions += `- Whether it supports or distinguishes the current situation\n\n`;
        instructions += `**If no local results are found:**\n`;
        instructions += `Advise that no previously cached precedents match, and suggest using **search_canlii** to find new cases on this topic. Any new cases found and analyzed should be saved to Precedents/ for future retrieval.\n`;

        return {
          content: [{ type: "text", text: instructions }],
        };
      },
    });

    // ── Tool 4: extract_headnotes ─────────────────────────────────────────

    api.registerTool({
      name: "extract_headnotes",
      description:
        "Extract structured headnotes from a court decision. Accepts either the full case text or a CanLII URL. Returns a structured extraction covering: style of cause, court, date, judge, ratio decidendi, holdings, headnotes, distinguishing features, and statutory provisions cited. Save the result to Precedents/ for future memory_search retrieval.",
      parameters: {
        type: "object",
        properties: {
          case_text: {
            type: "string",
            description:
              "Full text of the court decision (provide this OR case_url, not both)",
          },
          case_url: {
            type: "string",
            description:
              "CanLII URL of the decision to fetch and extract headnotes from (provide this OR case_text, not both)",
          },
        },
        required: [],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const caseText = args.case_text as string | undefined;
        const caseUrl = args.case_url as string | undefined;

        if (!caseText && !caseUrl) {
          return {
            content: [
              {
                type: "text",
                text: "Error: You must provide either `case_text` (the full decision text) or `case_url` (a CanLII URL to fetch). Neither was provided.",
              },
            ],
          };
        }

        let instructions = `**Headnote Extraction**\n\n`;

        if (caseUrl && !caseText) {
          instructions += `**Step 1 — Fetch the decision:**\n`;
          instructions += `Use the **xurl** tool to retrieve the full text from:\n${caseUrl}\n\n`;
          instructions += `**Step 2 — Extract the following structured headnotes:**\n\n`;
        } else {
          instructions += `Extract the following structured headnotes from the provided case text:\n\n`;
        }

        instructions += `### Required Fields\n\n`;
        instructions += `1. **Style of Cause** — Full case name (e.g., "Smith v. Jones")\n`;
        instructions += `2. **Court** — Full court name and level (e.g., "Ontario Superior Court of Justice")\n`;
        instructions += `3. **Date of Decision** — YYYY-MM-DD\n`;
        instructions += `4. **Judge(s)** — Presiding judge(s) name(s)\n`;
        instructions += `5. **Ratio Decidendi** — The core legal principle(s) established or applied (numbered list)\n`;
        instructions += `6. **Holdings** — Specific orders or dispositions made by the court (numbered list)\n`;
        instructions += `7. **Headnotes** — Brief summary of each key legal issue addressed (bulleted)\n`;
        instructions += `8. **Distinguishing Features** — Unique factual or legal elements that make this case notable or distinguish it from similar cases\n`;
        instructions += `9. **Key Statutory Provisions Cited** — List of statutes and specific sections referenced in the decision\n\n`;

        instructions += `### Output Format\n\n`;
        instructions += `Present the extraction using the exact field names above in a clean markdown structure. Be precise and concise — headnotes should capture the essence without lengthy quotation.\n\n`;

        instructions += `### Preservation\n\n`;
        instructions += `After extraction, save the headnotes as a markdown file in **Precedents/** with the filename format: \`[CaseName]_[Year]_headnotes.md\`. Include YAML frontmatter with: case_name, citation, court, date, jurisdiction, claim_type (if identifiable). This enables future retrieval via find_similar_precedents.\n`;

        if (caseText) {
          instructions += `\n---\n\n**Case Text Provided:**\n\n${caseText.substring(0, 50000)}`;
          if (caseText.length > 50000) {
            instructions += `\n\n[Text truncated at 50,000 characters. Full text was ${caseText.length} characters.]`;
          }
        }

        return {
          content: [{ type: "text", text: instructions }],
        };
      },
    });

    // ── Tool 5: track_legislation_changes ─────────────────────────────────

    api.registerTool({
      name: "track_legislation_changes",
      description:
        "Track recent changes, amendments, and proposed bills affecting a specific statute. Constructs targeted search queries for gazette notices, legislative assembly records, committee reports, and recent amendments. Use this to check whether a statute you are citing is still current or has pending changes.",
      parameters: {
        type: "object",
        properties: {
          statute_name: {
            type: "string",
            description:
              "Name of the statute to track (e.g., 'Limitations Act, 2002', 'Employment Standards Act, 2000')",
          },
          jurisdiction: {
            type: "string",
            description: "Jurisdiction code (default: ON)",
          },
        },
        required: ["statute_name"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const statuteName = args.statute_name as string;
        const jurisdiction = (args.jurisdiction as string) || "ON";
        const jurisdictionName = getJurisdictionName(jurisdiction);

        // Build jurisdiction-specific gazette and assembly URLs
        const gazetteInfo: Record<string, { gazette: string; assembly: string; bills: string }> = {
          ON: {
            gazette: "https://www.ontario.ca/search/ontario-gazette",
            assembly: "https://www.ola.org/en/legislative-business/bills",
            bills: "https://www.ola.org/en/legislative-business/bills/current",
          },
          BC: {
            gazette: "https://www.bclaws.gov.bc.ca/civix/content/bcgaz1/",
            assembly: "https://www.leg.bc.ca/parliamentary-business/legislation",
            bills: "https://www.leg.bc.ca/parliamentary-business/legislation",
          },
          AB: {
            gazette: "https://kings-printer.alberta.ca/alberta-gazette",
            assembly: "https://www.assembly.ab.ca/assembly-business/bills",
            bills: "https://www.assembly.ab.ca/assembly-business/bills",
          },
          federal: {
            gazette: "https://www.gazette.gc.ca/rp-pr/publications-eng.html",
            assembly: "https://www.parl.ca/legisinfo/en/bills",
            bills: "https://www.parl.ca/legisinfo/en/bills",
          },
        };

        const info = gazetteInfo[jurisdiction] || gazetteInfo["ON"];

        let instructions = `**Legislation Change Tracking: ${statuteName}**\n\n`;
        instructions += `**Jurisdiction:** ${jurisdictionName}\n`;
        instructions += `**Date:** ${new Date().toISOString().split("T")[0]}\n\n`;
        instructions += `---\n\n`;

        instructions += `### Step 1 — Check the current consolidated version\n\n`;
        instructions += `Use **search_legislation** with query="${statuteName}" and jurisdiction="${jurisdiction}" to confirm you have the most recent consolidated version. Note the "e-Laws currency date" or equivalent.\n\n`;

        instructions += `### Step 2 — Search for recent amendments\n\n`;
        instructions += `Use **Brave search** with the following queries:\n\n`;
        instructions += `1. \`"${statuteName}" amendment ${new Date().getFullYear()} ${jurisdictionName}\`\n`;
        instructions += `2. \`"${statuteName}" bill ${jurisdictionName} legislature\`\n`;
        instructions += `3. \`site:${new URL(info.assembly).hostname} "${statuteName}"\`\n\n`;

        instructions += `### Step 3 — Check the gazette for proclamations\n\n`;
        instructions += `Review the ${jurisdictionName} Gazette for recent proclamation notices:\n`;
        instructions += `- Gazette: ${info.gazette}\n`;
        instructions += `- Search for: "${statuteName}"\n\n`;

        instructions += `### Step 4 — Check current/pending bills\n\n`;
        instructions += `Review the legislative assembly for bills that may amend this statute:\n`;
        instructions += `- Bills page: ${info.bills}\n`;
        instructions += `- Use **xurl** to fetch the current session's bill list and search for references to "${statuteName}"\n\n`;

        instructions += `### Step 5 — Report findings\n\n`;
        instructions += `Present a summary with:\n`;
        instructions += `- **Current version:** Date of last consolidation\n`;
        instructions += `- **Recent amendments:** Any amendments enacted in the past 12 months (with Bill number and Royal Assent date)\n`;
        instructions += `- **Pending changes:** Any bills currently before the legislature that would amend this statute (with status: first reading, committee, third reading, etc.)\n`;
        instructions += `- **Regulatory changes:** Any associated regulations that have been recently amended\n`;
        instructions += `- **Practical impact:** Brief note on how any changes affect the current analysis\n`;

        return {
          content: [{ type: "text", text: instructions }],
        };
      },
    });

    // ── Tool 6: compare_jurisdictions ──────────────────────────────────────

    api.registerTool({
      name: "compare_jurisdictions",
      description:
        "Compare how a legal topic is treated across multiple Canadian jurisdictions. Produces a structured comparison table covering the governing statute, key provisions, notable differences, and leading case in each jurisdiction. Requires at least 2 jurisdictions. Use this when a client has multi-provincial exposure or when advising on the most favourable forum.",
      parameters: {
        type: "object",
        properties: {
          legal_topic: {
            type: "string",
            description:
              "The legal topic or area to compare (e.g., 'limitation periods for personal injury', 'employment standards minimum notice', 'residential tenancy security deposits')",
          },
          jurisdictions: {
            type: "array",
            items: {
              type: "string",
              enum: [
                "ON",
                "BC",
                "AB",
                "SK",
                "MB",
                "QC",
                "NB",
                "NS",
                "PE",
                "NL",
                "federal",
              ],
            },
            description:
              "Array of jurisdiction codes to compare (minimum 2)",
          },
        },
        required: ["legal_topic", "jurisdictions"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const legalTopic = args.legal_topic as string;
        const jurisdictions = args.jurisdictions as string[];

        if (!jurisdictions || jurisdictions.length < 2) {
          return {
            content: [
              {
                type: "text",
                text: "Error: At least 2 jurisdictions are required for comparison. Provide an array of jurisdiction codes (e.g., [\"ON\", \"BC\"]).",
              },
            ],
          };
        }

        const jurisdictionList = jurisdictions
          .map((j: string) => `${getJurisdictionName(j)} (${j})`)
          .join(", ");

        let instructions = `**Jurisdiction Comparison: ${legalTopic}**\n\n`;
        instructions += `**Jurisdictions:** ${jurisdictionList}\n`;
        instructions += `**Date:** ${new Date().toISOString().split("T")[0]}\n\n`;
        instructions += `---\n\n`;

        instructions += `### Research Steps\n\n`;
        instructions += `For EACH jurisdiction listed below, complete the following:\n\n`;

        jurisdictions.forEach((j: string, i: number) => {
          const name = getJurisdictionName(j);
          instructions += `**${i + 1}. ${name} (${j})**\n`;
          instructions += `   - Use **search_legislation** (query="${legalTopic}", jurisdiction="${j}") to find the governing statute\n`;
          instructions += `   - Use **search_canlii** (query="${legalTopic}", jurisdiction="${j}") to find the leading case\n`;
          instructions += `   - Note the key provisions, thresholds, and any unique features\n\n`;
        });

        instructions += `### Output Format\n\n`;
        instructions += `Present the comparison as a markdown table with the following columns:\n\n`;
        instructions += `| Jurisdiction | Governing Statute | Key Provisions | Notable Differences | Leading Case |\n`;
        instructions += `|---|---|---|---|---|\n`;

        jurisdictions.forEach((j: string) => {
          const name = getJurisdictionName(j);
          instructions += `| ${name} | [Statute name and section] | [Key rules, thresholds, requirements] | [What sets this jurisdiction apart] | [Case name and citation] |\n`;
        });

        instructions += `\n### Additional Analysis\n\n`;
        instructions += `After completing the table, provide:\n\n`;
        instructions += `1. **Key Differences Summary** — The most significant variations between jurisdictions\n`;
        instructions += `2. **Practical Implications** — Which jurisdiction is most/least favourable and why\n`;
        instructions += `3. **Conflict of Laws Note** — If relevant, note any choice-of-law considerations (e.g., which jurisdiction's law applies when the parties or events span provinces)\n`;
        instructions += `4. **Federal Overlay** — If the topic has a federal dimension (e.g., federally regulated employers, Charter issues), note how federal law interacts\n\n`;

        instructions += `**CRITICAL:** All case citations must be verified via **search_canlii** before inclusion. Do NOT fabricate any citation.\n\n`;
        instructions += `Save the completed comparison in **Research/comparisons/** for future reference.\n`;

        return {
          content: [{ type: "text", text: instructions }],
        };
      },
    });

    logger.info("Larry Research extension loaded — 6 tools registered");
  },
};

export default plugin;
