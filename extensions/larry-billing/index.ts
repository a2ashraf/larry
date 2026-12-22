import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type {
  TimeEntry,
  BillableClassification,
  BillingSummary,
} from "./types.js";
import {
  validateTrustTransaction,
  HST_RATE,
  BILLING_INCREMENT,
  roundToIncrement,
} from "./trust-rules.js";
import * as fs from "fs";
import * as path from "path";

// ── Workspace Path ──────────────────────────────────────────────────────────

const workspacePath = process.env.HOME
  ? path.join(process.env.HOME, ".openclaw", "workspace")
  : "/home/node/.openclaw/workspace";

function getBillingDir(): string {
  const billingDir = path.join(workspacePath, "Billing");
  if (!fs.existsSync(billingDir)) {
    fs.mkdirSync(billingDir, { recursive: true });
  }
  return billingDir;
}

function sanitizeMatter(matter: string): string {
  return matter.replace(/[^a-zA-Z0-9_\- ]/g, "").replace(/\s+/g, "_");
}

// ── YAML Frontmatter Helpers ────────────────────────────────────────────────

function parseYamlFrontmatter(content: string): { frontmatter: Record<string, any>; body: string } {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    return { frontmatter: {}, body: content };
  }

  const frontmatter: Record<string, any> = {};
  const lines = match[1].split("\n");
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.substring(0, colonIdx).trim();
    const value = line.substring(colonIdx + 1).trim();
    // Parse numbers
    if (/^-?\d+(\.\d+)?$/.test(value)) {
      frontmatter[key] = parseFloat(value);
    } else {
      frontmatter[key] = value;
    }
  }

  return { frontmatter, body: match[2] };
}

function buildYamlFrontmatter(data: Record<string, any>): string {
  const lines = Object.entries(data).map(([key, value]) => {
    if (typeof value === "number") {
      return `${key}: ${value.toFixed(2)}`;
    }
    return `${key}: ${value}`;
  });
  return `---\n${lines.join("\n")}\n---`;
}

// ── Time Entry Parsing ──────────────────────────────────────────────────────

function parseTimeEntries(body: string, matterName: string): TimeEntry[] {
  const entries: TimeEntry[] = [];
  const lines = body.split("\n");

  for (const line of lines) {
    // Match table rows: | date | description | hours | rate | amount | billable | lawyer |
    const match = line.match(
      /^\|\s*(\d{4}-\d{2}-\d{2})\s*\|\s*(.*?)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*(Yes|No)\s*\|\s*(\w+)\s*\|$/
    );
    if (match) {
      entries.push({
        date: match[1],
        matter: matterName,
        description: match[2].trim(),
        hours: parseFloat(match[3]),
        rate: parseFloat(match[4]),
        billable: match[6] === "Yes",
        lawyer: match[7],
      });
    }
  }

  return entries;
}

// ── Trust Ledger Parsing ────────────────────────────────────────────────────

interface TrustEntry {
  date: string;
  description: string;
  deposit: number;
  withdrawal: number;
  balance: number;
  reference: string;
}

function parseTrustEntries(body: string): TrustEntry[] {
  const entries: TrustEntry[] = [];
  const lines = body.split("\n");

  for (const line of lines) {
    // Match: | date | description | deposit | withdrawal | balance | reference |
    const match = line.match(
      /^\|\s*(\d{4}-\d{2}-\d{2})\s*\|\s*(.*?)\s*\|\s*([\d.]*)\s*\|\s*([\d.]*)\s*\|\s*([\d.]+)\s*\|\s*(.*?)\s*\|$/
    );
    if (match) {
      entries.push({
        date: match[1],
        description: match[2].trim(),
        deposit: match[3] ? parseFloat(match[3]) : 0,
        withdrawal: match[4] ? parseFloat(match[4]) : 0,
        balance: parseFloat(match[5]),
        reference: match[6].trim(),
      });
    }
  }

  return entries;
}

// ── Billable Classification Rules ───────────────────────────────────────────

const BILLABLE_KEYWORDS = [
  "draft", "research", "court", "hearing", "deposition", "examination",
  "cross-examine", "argue", "prepare", "review evidence", "negotiate",
  "mediation", "arbitration", "brief", "memo", "affidavit", "motion",
];

const NON_BILLABLE_KEYWORDS = [
  "admin", "schedule", "internal meeting", "file management",
  "open file", "close file", "conflict check", "training",
];

const FLAGGED_KEYWORDS = [
  "email", "call", "telephone", "correspondence", "letter",
  "follow up", "update client",
];

function classifyDescription(description: string): {
  classification: BillableClassification;
  confidence: "high" | "medium" | "low";
  suggested_billable: boolean;
  reason: string;
} {
  const lower = description.toLowerCase();

  // Check billable keywords first
  for (const keyword of BILLABLE_KEYWORDS) {
    if (lower.includes(keyword)) {
      return {
        classification: "billable",
        confidence: "high",
        suggested_billable: true,
        reason: `Matches billable activity keyword: "${keyword}"`,
      };
    }
  }

  // Check non-billable keywords
  for (const keyword of NON_BILLABLE_KEYWORDS) {
    if (lower.includes(keyword)) {
      return {
        classification: "non_billable",
        confidence: "high",
        suggested_billable: false,
        reason: `Matches non-billable activity keyword: "${keyword}"`,
      };
    }
  }

  // Check flagged keywords (needs review)
  for (const keyword of FLAGGED_KEYWORDS) {
    if (lower.includes(keyword)) {
      return {
        classification: "flagged",
        confidence: "medium",
        suggested_billable: true,
        reason: `Activity "${keyword}" may or may not be billable depending on context — review recommended`,
      };
    }
  }

  // Default: flagged with low confidence
  return {
    classification: "flagged",
    confidence: "low",
    suggested_billable: true,
    reason: "Could not auto-classify — no matching keywords found. Manual review recommended.",
  };
}

// ── Plugin Registration ─────────────────────────────────────────────────────

const plugin = {
  id: "larry-billing",
  name: "Larry Billing Tools",
  description: "Time tracking, billing classification, invoice generation, trust ledger management, and billing analytics",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {},
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;

    logger.info("Larry Billing extension loading...");

    // ── Tool 1: log_time ──────────────────────────────────────────────────

    api.registerTool({
      name: "log_time",
      description:
        "Log a time entry for a matter. Hours are automatically rounded up to the nearest 6-minute increment (0.1h). Entries are stored in Billing/{matter}_time.md with YAML frontmatter tracking running totals. Use this after completing any billable or non-billable task.",
      parameters: {
        type: "object",
        properties: {
          matter: {
            type: "string",
            description: "Matter name (e.g., 'Smith v Jones')",
          },
          date: {
            type: "string",
            description: "Date of the work (YYYY-MM-DD format)",
          },
          description: {
            type: "string",
            description: "Description of work performed (e.g., 'Draft Statement of Claim')",
          },
          hours: {
            type: "number",
            description: "Time spent in hours (will be rounded up to nearest 0.1h / 6-minute increment)",
          },
          rate: {
            type: "number",
            description: "Hourly rate in dollars (default: 350)",
          },
          billable: {
            type: "boolean",
            description: "Whether this time is billable (default: true)",
          },
          lawyer: {
            type: "string",
            description: "Lawyer initials (default: ARA)",
          },
        },
        required: ["matter", "date", "description", "hours"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const matter = args.matter as string;
          const date = args.date as string;
          const description = args.description as string;
          const rawHours = args.hours as number;
          const rate = (args.rate as number) || 350;
          const billable = args.billable !== undefined ? (args.billable as boolean) : true;
          const lawyer = (args.lawyer as string) || "ARA";

          // Round hours to billing increment
          const hours = roundToIncrement(rawHours);
          const amount = hours * rate;

          const billingDir = getBillingDir();
          const filename = `${sanitizeMatter(matter)}_time.md`;
          const filePath = path.join(billingDir, filename);

          let totalHours = 0;
          let totalBillable = 0;
          let totalFees = 0;
          let entryCount = 0;
          let tableRows = "";

          // Read existing file if present
          if (fs.existsSync(filePath)) {
            const content = fs.readFileSync(filePath, "utf-8");
            const { frontmatter, body } = parseYamlFrontmatter(content);

            totalHours = (frontmatter.total_hours as number) || 0;
            totalBillable = (frontmatter.total_billable as number) || 0;
            totalFees = (frontmatter.total_fees as number) || 0;
            entryCount = (frontmatter.entry_count as number) || 0;

            // Extract existing table rows (skip header and separator)
            const lines = body.split("\n");
            const dataRows: string[] = [];
            let inTable = false;
            let headerPassed = false;
            for (const line of lines) {
              if (line.startsWith("| Date")) {
                inTable = true;
                continue;
              }
              if (inTable && line.startsWith("|---")) {
                headerPassed = true;
                continue;
              }
              if (inTable && headerPassed && line.startsWith("|")) {
                dataRows.push(line);
              }
            }
            tableRows = dataRows.join("\n");
            if (tableRows) tableRows += "\n";
          }

          // Update totals
          totalHours += hours;
          if (billable) {
            totalBillable += hours;
            totalFees += amount;
          }
          entryCount += 1;

          // Build new row
          const billableStr = billable ? "Yes" : "No";
          const newRow = `| ${date} | ${description} | ${hours.toFixed(1)} | ${rate} | ${amount.toFixed(2)} | ${billableStr} | ${lawyer} |`;

          // Build full file content
          const frontmatter = buildYamlFrontmatter({
            matter,
            total_hours: totalHours,
            total_billable: totalBillable,
            total_fees: totalFees,
            entry_count: entryCount,
          });

          const fileContent = `${frontmatter}

# Time Entries — ${matter}

| Date | Description | Hours | Rate | Amount | Billable | Lawyer |
|------|-------------|-------|------|--------|----------|--------|
${tableRows}${newRow}
`;

          fs.writeFileSync(filePath, fileContent, "utf-8");

          let response = `**Time Entry Logged**\n\n`;
          response += `- **Matter:** ${matter}\n`;
          response += `- **Date:** ${date}\n`;
          response += `- **Description:** ${description}\n`;
          response += `- **Hours:** ${hours.toFixed(1)}h`;
          if (hours !== rawHours) {
            response += ` (rounded up from ${rawHours}h)`;
          }
          response += `\n`;
          response += `- **Rate:** $${rate}/hr\n`;
          response += `- **Amount:** $${amount.toFixed(2)}\n`;
          response += `- **Billable:** ${billableStr}\n`;
          response += `- **Lawyer:** ${lawyer}\n`;
          response += `\n**Running Totals:**\n`;
          response += `- Total Hours: ${totalHours.toFixed(1)}h\n`;
          response += `- Billable Hours: ${totalBillable.toFixed(1)}h\n`;
          response += `- Total Fees: $${totalFees.toFixed(2)}\n`;
          response += `- Entry Count: ${entryCount}\n`;
          response += `\n*File: ${filePath}*`;

          return {
            content: [{ type: "text", text: response }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error logging time: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 2: list_time_entries ──────────────────────────────────────────

    api.registerTool({
      name: "list_time_entries",
      description:
        "List time entries across all matters or filtered to a specific matter. Supports date range filtering and billable-only filtering. Returns entries with totals.",
      parameters: {
        type: "object",
        properties: {
          matter: {
            type: "string",
            description: "Filter to a specific matter name (optional — omit to list all matters)",
          },
          date_from: {
            type: "string",
            description: "Start date filter (YYYY-MM-DD, inclusive)",
          },
          date_to: {
            type: "string",
            description: "End date filter (YYYY-MM-DD, inclusive)",
          },
          billable_only: {
            type: "boolean",
            description: "Only show billable entries (default: false)",
          },
        },
        required: [],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const matterFilter = args.matter as string | undefined;
          const dateFrom = args.date_from as string | undefined;
          const dateTo = args.date_to as string | undefined;
          const billableOnly = (args.billable_only as boolean) || false;

          const billingDir = getBillingDir();
          let allEntries: TimeEntry[] = [];

          if (matterFilter) {
            // Read specific matter file
            const filename = `${sanitizeMatter(matterFilter)}_time.md`;
            const filePath = path.join(billingDir, filename);
            if (fs.existsSync(filePath)) {
              const content = fs.readFileSync(filePath, "utf-8");
              const { body } = parseYamlFrontmatter(content);
              allEntries = parseTimeEntries(body, matterFilter);
            } else {
              return {
                content: [{ type: "text", text: `No time entries found for matter: ${matterFilter}` }],
              };
            }
          } else {
            // Read all time entry files
            if (!fs.existsSync(billingDir)) {
              return {
                content: [{ type: "text", text: "No billing data found. Use `log_time` to create time entries." }],
              };
            }
            const files = fs.readdirSync(billingDir).filter((f) => f.endsWith("_time.md"));
            for (const file of files) {
              const filePath = path.join(billingDir, file);
              const content = fs.readFileSync(filePath, "utf-8");
              const { frontmatter, body } = parseYamlFrontmatter(content);
              const matterName = (frontmatter.matter as string) || file.replace("_time.md", "");
              const entries = parseTimeEntries(body, matterName);
              allEntries.push(...entries);
            }
          }

          // Apply filters
          if (dateFrom) {
            allEntries = allEntries.filter((e) => e.date >= dateFrom);
          }
          if (dateTo) {
            allEntries = allEntries.filter((e) => e.date <= dateTo);
          }
          if (billableOnly) {
            allEntries = allEntries.filter((e) => e.billable);
          }

          if (allEntries.length === 0) {
            return {
              content: [{ type: "text", text: "No time entries match the specified filters." }],
            };
          }

          // Sort by date descending
          allEntries.sort((a, b) => b.date.localeCompare(a.date));

          // Build output
          let totalHours = 0;
          let billableHours = 0;
          let totalFees = 0;

          let output = `**Time Entries**`;
          if (matterFilter) output += ` — ${matterFilter}`;
          if (dateFrom || dateTo) output += ` (${dateFrom || "..."} to ${dateTo || "..."})`;
          if (billableOnly) output += ` [billable only]`;
          output += `\n\n`;

          output += `| Date | Matter | Description | Hours | Rate | Amount | Billable | Lawyer |\n`;
          output += `|------|--------|-------------|-------|------|--------|----------|--------|\n`;

          for (const entry of allEntries) {
            const amount = entry.hours * entry.rate;
            output += `| ${entry.date} | ${entry.matter} | ${entry.description} | ${entry.hours.toFixed(1)} | ${entry.rate} | ${amount.toFixed(2)} | ${entry.billable ? "Yes" : "No"} | ${entry.lawyer} |\n`;
            totalHours += entry.hours;
            if (entry.billable) {
              billableHours += entry.hours;
              totalFees += amount;
            }
          }

          output += `\n**Totals:**\n`;
          output += `- Entries: ${allEntries.length}\n`;
          output += `- Total Hours: ${totalHours.toFixed(1)}h\n`;
          output += `- Billable Hours: ${billableHours.toFixed(1)}h\n`;
          output += `- Total Billable Fees: $${totalFees.toFixed(2)}\n`;

          return {
            content: [{ type: "text", text: output }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error listing time entries: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 3: classify_billable ─────────────────────────────────────────

    api.registerTool({
      name: "classify_billable",
      description:
        "Classify a work description as billable, non-billable, or flagged for review. Uses rule-based keyword matching against common legal activity types. Returns classification, confidence level, suggested billing status, and reasoning.",
      parameters: {
        type: "object",
        properties: {
          description: {
            type: "string",
            description: "Description of work performed (e.g., 'Draft motion for summary judgment')",
          },
        },
        required: ["description"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const description = args.description as string;
        const result = classifyDescription(description);

        let output = `**Billing Classification**\n\n`;
        output += `- **Description:** ${description}\n`;
        output += `- **Classification:** ${result.classification.replace("_", " ").toUpperCase()}\n`;
        output += `- **Confidence:** ${result.confidence}\n`;
        output += `- **Suggested Billable:** ${result.suggested_billable ? "Yes" : "No"}\n`;
        output += `- **Reason:** ${result.reason}\n`;

        if (result.classification === "flagged") {
          output += `\n*This activity requires manual review. Consider the context: was this communication substantive (billable) or administrative (non-billable)?*`;
        }

        return {
          content: [{ type: "text", text: output }],
        };
      },
    });

    // ── Tool 4: generate_invoice ──────────────────────────────────────────

    api.registerTool({
      name: "generate_invoice",
      description:
        "Generate a formatted legal invoice for a matter. Reads billable time entries from the matter's time file, calculates subtotals, disbursements, HST (13%), trust credits, and balance due. Returns a complete markdown invoice with payment terms and trust notice per Law Society of Ontario requirements.",
      parameters: {
        type: "object",
        properties: {
          matter: {
            type: "string",
            description: "Matter name (must match an existing time entry file)",
          },
          client_name: {
            type: "string",
            description: "Client's full name for invoice header",
          },
          client_address: {
            type: "string",
            description: "Client's mailing address",
          },
          invoice_number: {
            type: "string",
            description: "Invoice number (e.g., 'INV-2026-001')",
          },
          disbursements: {
            type: "array",
            description: "Array of disbursement objects with 'description' and 'amount' fields",
            items: {
              type: "object",
              properties: {
                description: { type: "string" },
                amount: { type: "number" },
              },
              required: ["description", "amount"],
            },
          },
          trust_credit: {
            type: "number",
            description: "Amount to credit from trust account (default: 0)",
          },
          firm_name: {
            type: "string",
            description: "Law firm name for invoice header",
          },
          firm_address: {
            type: "string",
            description: "Law firm address for invoice header",
          },
        },
        required: ["matter", "client_name", "client_address", "invoice_number"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const matter = args.matter as string;
          const clientName = args.client_name as string;
          const clientAddress = args.client_address as string;
          const invoiceNumber = args.invoice_number as string;
          const disbursements = (args.disbursements as { description: string; amount: number }[]) || [];
          const trustCredit = (args.trust_credit as number) || 0;
          const firmName = (args.firm_name as string) || "Law Office of A.R.A.";
          const firmAddress = (args.firm_address as string) || "";

          // Read time entries
          const billingDir = getBillingDir();
          const filename = `${sanitizeMatter(matter)}_time.md`;
          const filePath = path.join(billingDir, filename);

          if (!fs.existsSync(filePath)) {
            return {
              content: [{ type: "text", text: `No time entries found for matter: ${matter}. Log time entries first using log_time.` }],
            };
          }

          const content = fs.readFileSync(filePath, "utf-8");
          const { body } = parseYamlFrontmatter(content);
          const allEntries = parseTimeEntries(body, matter);

          // Filter to billable entries only
          const billableEntries = allEntries.filter((e) => e.billable);

          if (billableEntries.length === 0) {
            return {
              content: [{ type: "text", text: `No billable time entries found for matter: ${matter}.` }],
            };
          }

          // Calculate totals
          const feesSubtotal = billableEntries.reduce((sum, e) => sum + e.hours * e.rate, 0);
          const disbursementsTotal = disbursements.reduce((sum, d) => sum + d.amount, 0);
          const taxableAmount = feesSubtotal + disbursementsTotal;
          const hst = taxableAmount * HST_RATE;
          const totalBeforeCredit = taxableAmount + hst;
          const balanceDue = totalBeforeCredit - trustCredit;

          const today = new Date().toISOString().split("T")[0];

          // Build invoice
          let invoice = `# INVOICE\n\n`;
          invoice += `**${firmName}**\n`;
          if (firmAddress) invoice += `${firmAddress}\n`;
          invoice += `\n`;
          invoice += `**Invoice No.:** ${invoiceNumber}\n`;
          invoice += `**Date:** ${today}\n\n`;
          invoice += `---\n\n`;
          invoice += `**BILL TO:**\n`;
          invoice += `${clientName}\n`;
          invoice += `${clientAddress}\n\n`;
          invoice += `**RE:** ${matter}\n\n`;
          invoice += `---\n\n`;

          // Fees table
          invoice += `## Professional Services\n\n`;
          invoice += `| Date | Description | Hours | Rate | Amount |\n`;
          invoice += `|------|-------------|-------|------|--------|\n`;

          let totalHours = 0;
          for (const entry of billableEntries) {
            const amount = entry.hours * entry.rate;
            invoice += `| ${entry.date} | ${entry.description} | ${entry.hours.toFixed(1)} | $${entry.rate.toFixed(2)} | $${amount.toFixed(2)} |\n`;
            totalHours += entry.hours;
          }

          invoice += `\n**Total Professional Fees:** ${totalHours.toFixed(1)} hours | **$${feesSubtotal.toFixed(2)}**\n\n`;

          // Disbursements
          if (disbursements.length > 0) {
            invoice += `## Disbursements\n\n`;
            invoice += `| Description | Amount |\n`;
            invoice += `|-------------|--------|\n`;
            for (const d of disbursements) {
              invoice += `| ${d.description} | $${d.amount.toFixed(2)} |\n`;
            }
            invoice += `\n**Total Disbursements:** $${disbursementsTotal.toFixed(2)}\n\n`;
          }

          // Totals
          invoice += `---\n\n`;
          invoice += `## Summary\n\n`;
          invoice += `| | Amount |\n`;
          invoice += `|---|--------|\n`;
          invoice += `| Professional Fees | $${feesSubtotal.toFixed(2)} |\n`;
          if (disbursements.length > 0) {
            invoice += `| Disbursements | $${disbursementsTotal.toFixed(2)} |\n`;
          }
          invoice += `| **Subtotal** | **$${taxableAmount.toFixed(2)}** |\n`;
          invoice += `| HST (13%) | $${hst.toFixed(2)} |\n`;
          invoice += `| **Total** | **$${totalBeforeCredit.toFixed(2)}** |\n`;
          if (trustCredit > 0) {
            invoice += `| Trust Credit Applied | ($${trustCredit.toFixed(2)}) |\n`;
          }
          invoice += `| **BALANCE DUE** | **$${balanceDue.toFixed(2)}** |\n`;

          invoice += `\n---\n\n`;
          invoice += `**Payment Terms:** Payment due within 30 days. Interest of 1.5% per month on overdue accounts.\n\n`;
          invoice += `Funds held in trust pursuant to By-Law 9, Law Society of Ontario\n\n`;
          invoice += `*HST Registration No.: [Insert HST Number]*\n`;

          return {
            content: [{ type: "text", text: invoice }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error generating invoice: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 5: trust_ledger ──────────────────────────────────────────────

    api.registerTool({
      name: "trust_ledger",
      description:
        "Record a trust account transaction (deposit, withdrawal, or interest) for a matter. Validates against Law Society of Ontario By-Law 9 rules: no overdrafts, written authorization for withdrawals, positive amounts, matter association. Warns on low balances and large deposits (PCMLTFA). Maintains a running ledger in Billing/{matter}_trust.md.",
      parameters: {
        type: "object",
        properties: {
          matter: {
            type: "string",
            description: "Matter name (e.g., 'Smith v Jones')",
          },
          transaction_type: {
            type: "string",
            description: "Type of trust transaction",
            enum: ["deposit", "withdrawal", "interest"],
          },
          amount: {
            type: "number",
            description: "Transaction amount in dollars (must be positive)",
          },
          description: {
            type: "string",
            description: "Description of the transaction (e.g., 'Initial retainer deposit')",
          },
          reference: {
            type: "string",
            description: "Reference number (e.g., wire transfer number, cheque number)",
          },
          has_written_auth: {
            type: "boolean",
            description: "Whether written authorization exists for this transaction (default: true for deposits, required for withdrawals)",
          },
        },
        required: ["matter", "transaction_type", "amount", "description"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const matter = args.matter as string;
          const transactionType = args.transaction_type as "deposit" | "withdrawal" | "interest";
          const amount = args.amount as number;
          const description = args.description as string;
          const reference = (args.reference as string) || "";
          const hasWrittenAuth = args.has_written_auth !== undefined
            ? (args.has_written_auth as boolean)
            : transactionType === "deposit" || transactionType === "interest";

          const billingDir = getBillingDir();
          const filename = `${sanitizeMatter(matter)}_trust.md`;
          const filePath = path.join(billingDir, filename);

          let currentBalance = 0;
          let transactionCount = 0;
          let tableRows = "";

          // Read existing trust ledger if present
          if (fs.existsSync(filePath)) {
            const content = fs.readFileSync(filePath, "utf-8");
            const { frontmatter, body } = parseYamlFrontmatter(content);

            currentBalance = (frontmatter.balance as number) || 0;
            transactionCount = (frontmatter.transaction_count as number) || 0;

            // Extract existing table rows
            const lines = body.split("\n");
            const dataRows: string[] = [];
            let inTable = false;
            let headerPassed = false;
            for (const line of lines) {
              if (line.startsWith("| Date")) {
                inTable = true;
                continue;
              }
              if (inTable && line.startsWith("|---")) {
                headerPassed = true;
                continue;
              }
              if (inTable && headerPassed && line.startsWith("|")) {
                dataRows.push(line);
              }
            }
            tableRows = dataRows.join("\n");
            if (tableRows) tableRows += "\n";
          }

          // Validate transaction (interest treated as deposit for validation)
          const validationType = transactionType === "interest" ? "deposit" : transactionType;
          const validation = validateTrustTransaction(
            validationType as "deposit" | "withdrawal",
            amount,
            currentBalance,
            hasWrittenAuth,
            matter
          );

          // If validation fails, return errors without recording
          if (!validation.valid) {
            let errorOutput = `**Trust Transaction REJECTED**\n\n`;
            errorOutput += `The following compliance errors were detected:\n\n`;
            for (const error of validation.errors) {
              errorOutput += `- ${error}\n`;
            }
            errorOutput += `\nTransaction was NOT recorded. Resolve the above issues and try again.`;
            return {
              content: [{ type: "text", text: errorOutput }],
            };
          }

          // Calculate new balance
          let newBalance: number;
          if (transactionType === "withdrawal") {
            newBalance = currentBalance - amount;
          } else {
            newBalance = currentBalance + amount;
          }

          transactionCount += 1;
          const today = new Date().toISOString().split("T")[0];

          // Build new row
          const depositCol = transactionType !== "withdrawal" ? amount.toFixed(2) : "";
          const withdrawalCol = transactionType === "withdrawal" ? amount.toFixed(2) : "";
          const newRow = `| ${today} | ${description} | ${depositCol} | ${withdrawalCol} | ${newBalance.toFixed(2)} | ${reference} |`;

          // Build full file content
          const frontmatter = buildYamlFrontmatter({
            matter,
            balance: newBalance,
            transaction_count: transactionCount,
            last_updated: today,
          });

          const fileContent = `${frontmatter}

# Trust Ledger — ${matter}

| Date | Description | Deposit | Withdrawal | Balance | Reference |
|------|-------------|---------|------------|---------|-----------|
${tableRows}${newRow}
`;

          fs.writeFileSync(filePath, fileContent, "utf-8");

          // Build response
          let response = `**Trust Transaction Recorded**\n\n`;
          response += `- **Matter:** ${matter}\n`;
          response += `- **Type:** ${transactionType.charAt(0).toUpperCase() + transactionType.slice(1)}\n`;
          response += `- **Amount:** $${amount.toFixed(2)}\n`;
          response += `- **Description:** ${description}\n`;
          if (reference) response += `- **Reference:** ${reference}\n`;
          response += `- **Previous Balance:** $${currentBalance.toFixed(2)}\n`;
          response += `- **New Balance:** $${newBalance.toFixed(2)}\n`;
          response += `- **Transaction Count:** ${transactionCount}\n`;

          // Include warnings
          if (validation.warnings.length > 0) {
            response += `\n**Warnings:**\n`;
            for (const warning of validation.warnings) {
              response += `- ${warning}\n`;
            }
          }

          response += `\n*File: ${filePath}*`;

          return {
            content: [{ type: "text", text: response }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error recording trust transaction: ${err.message}` }],
          };
        }
      },
    });

    // ── Tool 6: billing_summary ───────────────────────────────────────────

    api.registerTool({
      name: "billing_summary",
      description:
        "Generate a comprehensive billing analytics report across all matters or for a specific matter. Includes total/billable/non-billable hours, billable ratio, total fees, per-matter breakdown sorted by fees, and aging analysis (current, 30-60 days, 60-90 days, 90+ days).",
      parameters: {
        type: "object",
        properties: {
          date_from: {
            type: "string",
            description: "Start date filter (YYYY-MM-DD, inclusive)",
          },
          date_to: {
            type: "string",
            description: "End date filter (YYYY-MM-DD, inclusive)",
          },
          matter: {
            type: "string",
            description: "Filter to a specific matter name (optional — omit for all matters)",
          },
        },
        required: [],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          const dateFrom = args.date_from as string | undefined;
          const dateTo = args.date_to as string | undefined;
          const matterFilter = args.matter as string | undefined;

          const billingDir = getBillingDir();

          if (!fs.existsSync(billingDir)) {
            return {
              content: [{ type: "text", text: "No billing data found. Use `log_time` to create time entries." }],
            };
          }

          // Gather all entries
          let allEntries: TimeEntry[] = [];
          const files = fs.readdirSync(billingDir).filter((f) => f.endsWith("_time.md"));

          if (files.length === 0) {
            return {
              content: [{ type: "text", text: "No time entry files found in Billing/. Use `log_time` to start tracking time." }],
            };
          }

          for (const file of files) {
            const filePath = path.join(billingDir, file);
            const content = fs.readFileSync(filePath, "utf-8");
            const { frontmatter, body } = parseYamlFrontmatter(content);
            const matterName = (frontmatter.matter as string) || file.replace("_time.md", "");
            const entries = parseTimeEntries(body, matterName);
            allEntries.push(...entries);
          }

          // Apply filters
          if (matterFilter) {
            allEntries = allEntries.filter((e) => e.matter.toLowerCase() === matterFilter.toLowerCase());
          }
          if (dateFrom) {
            allEntries = allEntries.filter((e) => e.date >= dateFrom);
          }
          if (dateTo) {
            allEntries = allEntries.filter((e) => e.date <= dateTo);
          }

          if (allEntries.length === 0) {
            return {
              content: [{ type: "text", text: "No time entries match the specified filters." }],
            };
          }

          // Calculate summary
          let totalHours = 0;
          let billableHours = 0;
          let nonBillableHours = 0;
          let totalFees = 0;

          const matterMap: Record<string, { hours: number; fees: number }> = {};

          // Aging buckets
          const now = new Date();
          let agingCurrent = 0;
          let aging30 = 0;
          let aging60 = 0;
          let aging90 = 0;

          for (const entry of allEntries) {
            totalHours += entry.hours;
            const amount = entry.hours * entry.rate;

            if (entry.billable) {
              billableHours += entry.hours;
              totalFees += amount;

              // Aging calculation for billable entries
              const entryDate = new Date(entry.date);
              const daysDiff = Math.floor((now.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24));
              if (daysDiff < 30) {
                agingCurrent += amount;
              } else if (daysDiff < 60) {
                aging30 += amount;
              } else if (daysDiff < 90) {
                aging60 += amount;
              } else {
                aging90 += amount;
              }
            } else {
              nonBillableHours += entry.hours;
            }

            // Per-matter breakdown
            if (!matterMap[entry.matter]) {
              matterMap[entry.matter] = { hours: 0, fees: 0 };
            }
            matterMap[entry.matter].hours += entry.hours;
            if (entry.billable) {
              matterMap[entry.matter].fees += amount;
            }
          }

          const billableRatio = totalHours > 0 ? (billableHours / totalHours) * 100 : 0;

          // Sort matters by fees descending
          const mattersSorted = Object.entries(matterMap)
            .map(([matter, data]) => ({ matter, hours: data.hours, fees: data.fees }))
            .sort((a, b) => b.fees - a.fees);

          // Build report
          let report = `# Billing Summary Report\n\n`;
          if (dateFrom || dateTo) {
            report += `**Period:** ${dateFrom || "..."} to ${dateTo || "..."}\n`;
          }
          if (matterFilter) {
            report += `**Matter:** ${matterFilter}\n`;
          }
          report += `**Generated:** ${now.toISOString().split("T")[0]}\n\n`;

          report += `---\n\n`;
          report += `## Overview\n\n`;
          report += `| Metric | Value |\n`;
          report += `|--------|-------|\n`;
          report += `| Total Hours | ${totalHours.toFixed(1)}h |\n`;
          report += `| Billable Hours | ${billableHours.toFixed(1)}h |\n`;
          report += `| Non-Billable Hours | ${nonBillableHours.toFixed(1)}h |\n`;
          report += `| Billable Ratio | ${billableRatio.toFixed(1)}% |\n`;
          report += `| Total Billable Fees | $${totalFees.toFixed(2)} |\n`;
          report += `| Total Entries | ${allEntries.length} |\n`;

          report += `\n## Per-Matter Breakdown\n\n`;
          report += `| Matter | Hours | Billable Fees | % of Total |\n`;
          report += `|--------|-------|---------------|------------|\n`;
          for (const m of mattersSorted) {
            const pct = totalFees > 0 ? ((m.fees / totalFees) * 100).toFixed(1) : "0.0";
            report += `| ${m.matter} | ${m.hours.toFixed(1)}h | $${m.fees.toFixed(2)} | ${pct}% |\n`;
          }

          report += `\n## Aging Analysis\n\n`;
          report += `| Period | Amount |\n`;
          report += `|--------|--------|\n`;
          report += `| Current (< 30 days) | $${agingCurrent.toFixed(2)} |\n`;
          report += `| 30-60 days | $${aging30.toFixed(2)} |\n`;
          report += `| 60-90 days | $${aging60.toFixed(2)} |\n`;
          report += `| 90+ days | $${aging90.toFixed(2)} |\n`;
          report += `| **Total** | **$${totalFees.toFixed(2)}** |\n`;

          if (aging90 > 0) {
            report += `\n**Note:** $${aging90.toFixed(2)} in billable work is over 90 days old. Consider invoicing or writing off stale entries.`;
          }

          return {
            content: [{ type: "text", text: report }],
          };
        } catch (err: any) {
          return {
            content: [{ type: "text", text: `Error generating billing summary: ${err.message}` }],
          };
        }
      },
    });

    logger.info("Larry Billing extension loaded — 6 tools registered");
  },
};

export default plugin;
