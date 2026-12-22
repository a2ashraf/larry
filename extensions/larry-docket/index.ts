import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type {
  DeadlineEntry,
  GroupedDeadlines,
  DeadlineGroup,
  ServiceDateResult,
} from "./types.js";
import {
  RCP_RULES,
  COURT_DIRECTORY,
  FILING_CHECKLISTS,
  SERVICE_METHODS,
  calculateDeadline,
  formatDate,
  getOntarioHolidays,
} from "./rules-engine.js";
import * as fs from "fs";
import * as path from "path";

// ---- Helpers -------------------------------------------------------------------

function getWorkspacePath(): string {
  const possiblePaths = [
    "/home/node/.openclaw/workspace",
    (process.env.HOME || "") + "/.openclaw/workspace",
    process.cwd() + "/workspace",
  ];

  for (const p of possiblePaths) {
    if (p && fs.existsSync(p)) {
      return p;
    }
  }

  return process.env.HOME
    ? path.join(process.env.HOME, ".openclaw", "workspace")
    : "/home/node/.openclaw/workspace";
}

/**
 * Parse simple YAML frontmatter from a markdown file.
 * Returns key-value pairs from the --- delimited block at the top.
 */
function parseFrontmatter(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  const match = content.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!match) return result;

  const lines = match[1].split("\n");
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0) {
      const key = line.substring(0, colonIdx).trim();
      const value = line.substring(colonIdx + 1).trim();
      result[key] = value;
    }
  }
  return result;
}

/**
 * Update or add a YAML frontmatter field in a markdown file's content string.
 */
function updateFrontmatterField(content: string, key: string, value: string): string {
  const fmMatch = content.match(/^(---\s*\n)([\s\S]*?)(\n---)/);
  if (!fmMatch) {
    // No frontmatter exists — add one
    return `---\n${key}: ${value}\n---\n\n${content}`;
  }

  const fmBody = fmMatch[2];
  const lines = fmBody.split("\n");
  let found = false;
  const updatedLines = lines.map((line) => {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0) {
      const k = line.substring(0, colonIdx).trim();
      if (k === key) {
        found = true;
        return `${key}: ${value}`;
      }
    }
    return line;
  });

  if (!found) {
    updatedLines.push(`${key}: ${value}`);
  }

  return `${fmMatch[1]}${updatedLines.join("\n")}${fmMatch[3]}${content.substring(fmMatch[0].length)}`;
}

// ---- Plugin Registration -------------------------------------------------------

const plugin = {
  id: "larry-docket",
  name: "Larry Docket Tools",
  description: "Court deadlines, RCP date calculator, filing checklists, and Ontario court directory",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {},
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;

    logger.info("Larry Docket extension loading...");

    // ── Tool 1: calculate_rcp_deadline ────────────────────────────────────

    api.registerTool({
      name: "calculate_rcp_deadline",
      description:
        "Calculate a court deadline using Ontario Rules of Civil Procedure. Looks up the rule, applies R. 3.01 date computation logic (excluding weekends/holidays for short periods, adjusting for non-business days on long periods), and returns the exact deadline date with a full calculation breakdown. Use this whenever a deadline needs to be computed from a triggering event date.",
      parameters: {
        type: "object",
        properties: {
          rule_number: {
            type: "string",
            description:
              "RCP rule number (e.g., 'R.18.01', 'R.37.10(2)', 'R.61.04'). Available rules: " +
              Object.keys(RCP_RULES).join(", "),
          },
          start_date: {
            type: "string",
            description: "Triggering event date in YYYY-MM-DD format (e.g., date of service, date of order)",
          },
          description: {
            type: "string",
            description: "Optional description of the specific event triggering the deadline",
          },
        },
        required: ["rule_number", "start_date"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const ruleNumber = args.rule_number as string;
        const startDate = args.start_date as string;
        const userDesc = args.description as string | undefined;

        // Normalize rule number: accept with or without "R." prefix
        const normalizedRule = ruleNumber.startsWith("R.") ? ruleNumber : `R.${ruleNumber}`;

        const rule = RCP_RULES[normalizedRule];
        if (!rule) {
          const availableRules = Object.entries(RCP_RULES)
            .map(([k, v]) => `- **${k}**: ${v.description} (${v.days} days)`)
            .join("\n");
          return {
            content: [
              {
                type: "text",
                text: `Rule "${ruleNumber}" not found in the RCP database.\n\n**Available rules:**\n${availableRules}`,
              },
            ],
          };
        }

        if (rule.days === 0) {
          return {
            content: [
              {
                type: "text",
                text: `**${normalizedRule} — ${rule.description}**\n\n**Citation:** ${rule.citation}\n\n**Note:** This rule does not prescribe a fixed number of days. The deadline is as ordered or scheduled by the court. No automatic date calculation is possible.\n\n${userDesc ? `**Context:** ${userDesc}` : ""}`,
              },
            ],
          };
        }

        // Validate date format
        if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
          return {
            content: [
              {
                type: "text",
                text: `Invalid date format: "${startDate}". Please use YYYY-MM-DD format (e.g., 2026-03-15).`,
              },
            ],
          };
        }

        const { deadline, adjustments } = calculateDeadline(startDate, rule.days, rule.excludeWeekends);

        const today = new Date();
        const deadlineDate = new Date(deadline + "T00:00:00");
        const diffMs = deadlineDate.getTime() - today.getTime();
        const daysUntil = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        let urgency = "";
        if (daysUntil < 0) {
          urgency = `\n\n**DEADLINE HAS PASSED** (${Math.abs(daysUntil)} days ago)`;
        } else if (daysUntil <= 3) {
          urgency = `\n\n**URGENT: ${daysUntil} day(s) remaining**`;
        } else if (daysUntil <= 7) {
          urgency = `\n\n**WARNING: ${daysUntil} days remaining**`;
        } else {
          urgency = `\n\n${daysUntil} days from today.`;
        }

        let response = `**${normalizedRule} — ${rule.description}**\n\n`;
        response += `**Citation:** ${rule.citation}\n`;
        response += `**Start date:** ${startDate}\n`;
        response += `**Period:** ${rule.days} days`;
        response += rule.excludeWeekends ? " (excluding weekends and holidays)\n" : " (calendar days)\n";
        response += `**Deadline:** ${deadline}`;
        response += urgency;

        if (userDesc) {
          response += `\n\n**Event:** ${userDesc}`;
        }

        response += `\n\n**Calculation:**\n`;
        for (const adj of adjustments) {
          response += `- ${adj}\n`;
        }

        return {
          content: [{ type: "text", text: response }],
        };
      },
    });

    // ── Tool 2: list_matter_deadlines ─────────────────────────────────────

    api.registerTool({
      name: "list_matter_deadlines",
      description:
        "Scan all matter files in the Matters/ workspace directory and list upcoming court deadlines grouped by urgency: OVERDUE, THIS_WEEK, THIS_MONTH, UPCOMING. Reads YAML frontmatter fields (next_deadline, next_deadline_desc) from each .md file. Use this for a docket overview or to check what is coming due.",
      parameters: {
        type: "object",
        properties: {
          matter_name: {
            type: "string",
            description: "Optional: filter to a specific matter filename (without .md extension) to see only its deadline",
          },
        },
        required: [],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const workspacePath = getWorkspacePath();
          const mattersDir = path.join(workspacePath, "Matters");

          if (!fs.existsSync(mattersDir)) {
            return {
              content: [
                {
                  type: "text",
                  text: `No Matters/ directory found at ${mattersDir}. Create a matter first using the **create_matter** tool.`,
                },
              ],
            };
          }

          const files = fs.readdirSync(mattersDir).filter((f) => f.endsWith(".md"));

          if (files.length === 0) {
            return {
              content: [
                {
                  type: "text",
                  text: "No matter files found in Matters/ directory. Create a matter first using the **create_matter** tool.",
                },
              ],
            };
          }

          const filterName = args.matter_name as string | undefined;
          const entries: DeadlineEntry[] = [];

          for (const file of files) {
            const basename = file.replace(/\.md$/, "");

            // Apply filter if specified
            if (filterName && !basename.toLowerCase().includes(filterName.toLowerCase())) {
              continue;
            }

            const filePath = path.join(mattersDir, file);
            const content = fs.readFileSync(filePath, "utf-8");
            const fm = parseFrontmatter(content);

            if (fm.next_deadline) {
              entries.push({
                matter_name: basename.replace(/_/g, " "),
                filename: file,
                next_deadline: fm.next_deadline,
                next_deadline_desc: fm.next_deadline_desc || "No description",
                client: fm.client,
                opposing: fm.opposing,
                status: fm.status,
              });
            }
          }

          if (entries.length === 0) {
            const reason = filterName
              ? `No deadlines found for matters matching "${filterName}".`
              : "No matters have a next_deadline set in their frontmatter.";
            return {
              content: [{ type: "text", text: reason }],
            };
          }

          // Sort all entries by deadline date
          entries.sort((a, b) => a.next_deadline.localeCompare(b.next_deadline));

          // Group by urgency
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const todayStr = formatDate(today);

          const endOfWeek = new Date(today);
          endOfWeek.setDate(endOfWeek.getDate() + (7 - endOfWeek.getDay()));
          const endOfWeekStr = formatDate(endOfWeek);

          const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
          const endOfMonthStr = formatDate(endOfMonth);

          const grouped: GroupedDeadlines = {
            OVERDUE: [],
            THIS_WEEK: [],
            THIS_MONTH: [],
            UPCOMING: [],
          };

          for (const entry of entries) {
            if (entry.next_deadline < todayStr) {
              grouped.OVERDUE.push(entry);
            } else if (entry.next_deadline <= endOfWeekStr) {
              grouped.THIS_WEEK.push(entry);
            } else if (entry.next_deadline <= endOfMonthStr) {
              grouped.THIS_MONTH.push(entry);
            } else {
              grouped.UPCOMING.push(entry);
            }
          }

          // Format output
          let response = "**DOCKET - Upcoming Deadlines**\n\n";

          const groupLabels: Record<DeadlineGroup, string> = {
            OVERDUE: "OVERDUE",
            THIS_WEEK: "THIS WEEK",
            THIS_MONTH: "THIS MONTH",
            UPCOMING: "UPCOMING",
          };

          const groupOrder: DeadlineGroup[] = ["OVERDUE", "THIS_WEEK", "THIS_MONTH", "UPCOMING"];

          for (const group of groupOrder) {
            const items = grouped[group];
            if (items.length === 0) continue;

            response += `### ${groupLabels[group]} (${items.length})\n\n`;
            for (const item of items) {
              const parties = item.client && item.opposing
                ? ` — ${item.client} v. ${item.opposing}`
                : "";
              const status = item.status ? ` [${item.status}]` : "";
              response += `- **${item.next_deadline}** | ${item.matter_name}${parties}${status}\n`;
              response += `  ${item.next_deadline_desc}\n\n`;
            }
          }

          response += `\n**Total:** ${entries.length} matter(s) with deadlines`;

          return {
            content: [{ type: "text", text: response }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error reading matter deadlines: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 3: set_deadline ──────────────────────────────────────────────

    api.registerTool({
      name: "set_deadline",
      description:
        "Set or update the next deadline on a matter file. Updates the YAML frontmatter (next_deadline, next_deadline_desc) and appends a timeline entry. Use this after calculating a deadline with calculate_rcp_deadline or when the court sets a date.",
      parameters: {
        type: "object",
        properties: {
          matter_name: {
            type: "string",
            description: "Filename of the matter in Matters/ directory (with or without .md extension)",
          },
          deadline_date: {
            type: "string",
            description: "Deadline date in YYYY-MM-DD format",
          },
          description: {
            type: "string",
            description: "Description of the deadline (e.g., 'File Statement of Defence', 'Motion hearing date')",
          },
          rule_number: {
            type: "string",
            description: "Optional: RCP rule number that generated this deadline (e.g., 'R.18.01')",
          },
        },
        required: ["matter_name", "deadline_date", "description"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const workspacePath = getWorkspacePath();
          const mattersDir = path.join(workspacePath, "Matters");

          if (!fs.existsSync(mattersDir)) {
            return {
              content: [
                {
                  type: "text",
                  text: `No Matters/ directory found at ${mattersDir}. Create a matter first using the **create_matter** tool.`,
                },
              ],
            };
          }

          // Normalize filename
          let filename = args.matter_name as string;
          if (!filename.endsWith(".md")) {
            filename = filename + ".md";
          }

          const filePath = path.join(mattersDir, filename);

          if (!fs.existsSync(filePath)) {
            // Try to find a matching file
            const files = fs.readdirSync(mattersDir).filter((f) => f.endsWith(".md"));
            const searchTerm = filename.replace(/\.md$/, "").toLowerCase();
            const match = files.find((f) => f.toLowerCase().includes(searchTerm));

            if (match) {
              return {
                content: [
                  {
                    type: "text",
                    text: `File "${filename}" not found. Did you mean **${match}**? Try again with the exact filename.`,
                  },
                ],
              };
            }

            return {
              content: [
                {
                  type: "text",
                  text: `Matter file "${filename}" not found in ${mattersDir}. Available files:\n${files.map((f) => `- ${f}`).join("\n")}`,
                },
              ],
            };
          }

          const deadlineDate = args.deadline_date as string;
          const description = args.description as string;
          const ruleNumber = args.rule_number as string | undefined;

          // Validate date
          if (!/^\d{4}-\d{2}-\d{2}$/.test(deadlineDate)) {
            return {
              content: [
                {
                  type: "text",
                  text: `Invalid date format: "${deadlineDate}". Please use YYYY-MM-DD format.`,
                },
              ],
            };
          }

          // Read and update the file
          let content = fs.readFileSync(filePath, "utf-8");

          // Update frontmatter fields
          content = updateFrontmatterField(content, "next_deadline", deadlineDate);
          content = updateFrontmatterField(content, "next_deadline_desc", description);

          // Append timeline entry
          const today = formatDate(new Date());
          const ruleRef = ruleNumber ? ` (${ruleNumber})` : "";
          const timelineEntry = `- **${today}** — Deadline set: ${description} — due **${deadlineDate}**${ruleRef}\n`;

          // Find the Timeline section and append
          const timelineMatch = content.match(/## Timeline\s*\n/);
          if (timelineMatch && timelineMatch.index !== undefined) {
            const insertPos = timelineMatch.index + timelineMatch[0].length;
            // Find the end of the existing timeline entries (look for next blank line or next ## heading)
            const afterTimeline = content.substring(insertPos);
            const nextSectionMatch = afterTimeline.match(/\n\n## /);
            let insertAt: number;

            if (nextSectionMatch && nextSectionMatch.index !== undefined) {
              // Insert just before the blank line that precedes the next section
              insertAt = insertPos + nextSectionMatch.index;
              content =
                content.substring(0, insertAt) +
                "\n" +
                timelineEntry +
                content.substring(insertAt);
            } else {
              // No next section found — append at the end of the timeline section
              // Find the last timeline entry line
              const lines = afterTimeline.split("\n");
              let lastEntryIdx = 0;
              for (let i = 0; i < lines.length; i++) {
                if (lines[i].startsWith("- **")) {
                  lastEntryIdx = i;
                }
              }
              // Calculate the actual position to insert after the last entry
              let pos = insertPos;
              for (let i = 0; i <= lastEntryIdx; i++) {
                pos += lines[i].length + 1; // +1 for the newline
              }
              content = content.substring(0, pos) + timelineEntry + content.substring(pos);
            }
          } else {
            // No timeline section — append to end of file
            content += `\n## Timeline\n\n${timelineEntry}`;
          }

          fs.writeFileSync(filePath, content, "utf-8");

          let response = `**Deadline updated on ${filename}**\n\n`;
          response += `- **Deadline:** ${deadlineDate}\n`;
          response += `- **Description:** ${description}\n`;
          if (ruleNumber) {
            response += `- **Rule:** ${ruleNumber}\n`;
          }
          response += `\nTimeline entry appended to matter file.`;

          return {
            content: [{ type: "text", text: response }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error setting deadline: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 4: filing_checklist ──────────────────────────────────────────

    api.registerTool({
      name: "filing_checklist",
      description:
        "Get the filing checklist for a specific motion type in Ontario Superior Court. Returns a checkbox-format list of all required documents with form numbers and notes. Use this before preparing motion materials to ensure nothing is missed.",
      parameters: {
        type: "object",
        properties: {
          motion_type: {
            type: "string",
            description: "Type of motion",
            enum: [
              "summary_judgment",
              "default_judgment",
              "motion_to_strike",
              "motion_to_compel",
              "motion_for_summary_trial",
            ],
          },
        },
        required: ["motion_type"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const motionType = args.motion_type as string;
        const checklist = FILING_CHECKLISTS[motionType];

        if (!checklist) {
          const available = Object.entries(FILING_CHECKLISTS)
            .map(([k, v]) => `- **${k}**: ${v.display_name}`)
            .join("\n");
          return {
            content: [
              {
                type: "text",
                text: `Motion type "${motionType}" not found.\n\n**Available checklists:**\n${available}`,
              },
            ],
          };
        }

        let response = `**Filing Checklist: ${checklist.display_name}**\n\n`;

        for (let i = 0; i < checklist.items.length; i++) {
          const item = checklist.items[i];
          const formRef = item.form_number ? ` (Form ${item.form_number})` : "";
          response += `- [ ] **${item.item}**${formRef}\n`;
          if (item.notes) {
            response += `      ${item.notes}\n`;
          }
          response += "\n";
        }

        response += `---\n**Total items:** ${checklist.items.length}\n`;
        response += `**Tip:** Copy this checklist into the matter file and check off items as they are prepared.`;

        return {
          content: [{ type: "text", text: response }],
        };
      },
    });

    // ── Tool 5: court_directory ───────────────────────────────────────────

    api.registerTool({
      name: "court_directory",
      description:
        "Look up Ontario court contact information including address, phone, filing hours, and e-filing URL. Search by court name or city. Returns results for matching courts from the directory.",
      parameters: {
        type: "object",
        properties: {
          court_name: {
            type: "string",
            description: "Search by court name (e.g., 'Superior', 'Small Claims', 'Court of Appeal', 'Divisional')",
          },
          city: {
            type: "string",
            description: "Search by city (e.g., 'Toronto', 'Ottawa', 'Hamilton', 'London', 'Brampton', 'Newmarket')",
          },
        },
        required: [],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const searchName = (args.court_name as string || "").toLowerCase();
        const searchCity = (args.city as string || "").toLowerCase();

        // Filter courts
        const matches = Object.values(COURT_DIRECTORY).filter((court) => {
          const nameMatch = !searchName || court.name.toLowerCase().includes(searchName);
          const cityMatch = !searchCity || court.city.toLowerCase().includes(searchCity);
          return nameMatch && cityMatch;
        });

        if (matches.length === 0) {
          // Show all courts if no match
          const allCourts = Object.values(COURT_DIRECTORY)
            .map((c) => `- ${c.name} (${c.city})`)
            .join("\n");
          return {
            content: [
              {
                type: "text",
                text: `No courts found matching your search.\n\n**Available courts:**\n${allCourts}`,
              },
            ],
          };
        }

        let response = `**Ontario Court Directory** (${matches.length} result${matches.length > 1 ? "s" : ""})\n\n`;

        for (const court of matches) {
          response += `### ${court.name}\n\n`;
          response += `- **Address:** ${court.address}\n`;
          response += `- **Phone:** ${court.phone}\n`;
          response += `- **Filing Hours:** ${court.filing_hours}\n`;
          response += `- **E-Filing:** ${court.efiling_url}\n\n`;
        }

        return {
          content: [{ type: "text", text: response }],
        };
      },
    });

    // ── Tool 6: calculate_service_date ────────────────────────────────────

    api.registerTool({
      name: "calculate_service_date",
      description:
        "Calculate the deemed date of service under Ontario R. 16.06 based on the method of service used. Different service methods (personal, email, fax, mail, courier, document exchange) have different deemed service dates. Use this to determine when the clock starts for response deadlines.",
      parameters: {
        type: "object",
        properties: {
          service_method: {
            type: "string",
            description: "Method of service used",
            enum: ["personal", "email", "fax", "mail", "courier", "document_exchange"],
          },
          service_date: {
            type: "string",
            description: "Date the document was served/sent in YYYY-MM-DD format",
          },
        },
        required: ["service_method", "service_date"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const method = args.service_method as string;
        const serviceDate = args.service_date as string;

        const serviceInfo = SERVICE_METHODS[method];
        if (!serviceInfo) {
          const available = Object.entries(SERVICE_METHODS)
            .map(([k, v]) => `- **${k}**: ${v.description} (+${v.days} days)`)
            .join("\n");
          return {
            content: [
              {
                type: "text",
                text: `Service method "${method}" not recognized.\n\n**Available methods:**\n${available}`,
              },
            ],
          };
        }

        // Validate date
        if (!/^\d{4}-\d{2}-\d{2}$/.test(serviceDate)) {
          return {
            content: [
              {
                type: "text",
                text: `Invalid date format: "${serviceDate}". Please use YYYY-MM-DD format.`,
              },
            ],
          };
        }

        const serviceDateObj = new Date(serviceDate + "T00:00:00");
        const deemedDateObj = new Date(serviceDateObj);
        deemedDateObj.setDate(deemedDateObj.getDate() + serviceInfo.days);

        // If deemed date falls on a non-business day, advance to next business day
        const deemedDay = deemedDateObj.getDay();
        const isNonBusiness =
          deemedDay === 0 || deemedDay === 6 ||
          getOntarioHolidays(deemedDateObj.getFullYear()).some(
            (h) => formatDate(h) === formatDate(deemedDateObj)
          );

        let notes = "";
        let finalDeemedDate = formatDate(deemedDateObj);

        if (method === "personal") {
          notes = "Personal service is effective immediately on the date of service. No additional days are added.";
        } else if (method === "email" || method === "fax") {
          notes =
            "If the document was sent after 4:00 PM, it is deemed received on the next business day. " +
            "If sent before 4:00 PM on a business day, it is deemed received the same day. " +
            "The calculation below assumes service after 4:00 PM (worst case).";
        } else if (method === "mail") {
          notes =
            "Service by mail is deemed effective 5 days after the date of mailing. " +
            "Use registered or tracked mail when proof of service is critical.";
        } else if (method === "courier") {
          notes =
            "Service by courier is deemed effective 2 days after the date of pickup by the courier. " +
            "Retain the courier receipt as proof of service.";
        } else if (method === "document_exchange") {
          notes =
            "Service via document exchange is deemed effective the next business day after deposit.";
        }

        if (isNonBusiness && serviceInfo.days > 0) {
          // Advance to next business day
          while (
            deemedDateObj.getDay() === 0 ||
            deemedDateObj.getDay() === 6 ||
            getOntarioHolidays(deemedDateObj.getFullYear()).some(
              (h) => formatDate(h) === formatDate(deemedDateObj)
            )
          ) {
            deemedDateObj.setDate(deemedDateObj.getDate() + 1);
          }
          finalDeemedDate = formatDate(deemedDateObj);
          notes +=
            `\n\nThe raw deemed date fell on a non-business day. Adjusted to the next business day: ${finalDeemedDate}.`;
        }

        const result: ServiceDateResult = {
          service_method: method,
          service_date: serviceDate,
          deemed_service_date: finalDeemedDate,
          days_added: serviceInfo.days,
          citation: serviceInfo.citation,
          description: serviceInfo.description,
          notes,
        };

        let response = `**Deemed Service Date Calculation**\n\n`;
        response += `- **Method:** ${method.replace(/_/g, " ")}\n`;
        response += `- **Date Served/Sent:** ${serviceDate}\n`;
        response += `- **Days Added:** +${serviceInfo.days}\n`;
        response += `- **Deemed Service Date:** ${finalDeemedDate}\n`;
        response += `- **Citation:** ${serviceInfo.citation}\n`;
        response += `- **Rule:** ${serviceInfo.description}\n`;
        response += `\n**Notes:**\n${notes}`;
        response += `\n\n**Tip:** Use this deemed service date as the start_date when calculating response deadlines with **calculate_rcp_deadline**.`;

        return {
          content: [{ type: "text", text: response }],
        };
      },
    });

    logger.info("Larry Docket extension loaded — 6 tools registered");
  },
};

export default plugin;
