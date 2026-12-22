import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import * as fs from "fs";
import * as path from "path";

// ── Paths ────────────────────────────────────────────────────────────────────

const workspacePath = process.env.HOME
  ? path.join(process.env.HOME, ".openclaw", "workspace")
  : "/home/node/.openclaw/workspace";

const REFERENCE_DIR = path.join(workspacePath, "Reference");

function ensureRefDir(): void {
  if (!fs.existsSync(REFERENCE_DIR)) {
    fs.mkdirSync(REFERENCE_DIR, { recursive: true });
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

interface RefMeta {
  title: string;
  author: string;
  tags: string[];
  source_type: string;
  date_added: string;
  filename: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function parseYamlFrontmatter(content: string): { meta: Record<string, any>; body: string } {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: content };

  const meta: Record<string, any> = {};
  for (const line of match[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    // Handle YAML arrays like [a, b, c]
    if (val.startsWith("[") && val.endsWith("]")) {
      meta[key] = val.slice(1, -1).split(",").map((s) => s.trim().replace(/^"|"$/g, ""));
    } else {
      meta[key] = val.replace(/^"|"$/g, "");
    }
  }
  return { meta, body: match[2] };
}

function getAllReferenceDocs(): Array<{ meta: RefMeta; body: string; filepath: string }> {
  ensureRefDir();
  const files = fs.readdirSync(REFERENCE_DIR).filter((f) => f.endsWith(".md"));
  const docs: Array<{ meta: RefMeta; body: string; filepath: string }> = [];

  for (const file of files) {
    try {
      const filepath = path.join(REFERENCE_DIR, file);
      const raw = fs.readFileSync(filepath, "utf-8");
      const { meta, body } = parseYamlFrontmatter(raw);
      docs.push({
        meta: {
          title: meta.title || file.replace(".md", ""),
          author: meta.author || "Unknown",
          tags: Array.isArray(meta.tags) ? meta.tags : [],
          source_type: meta.source_type || "document",
          date_added: meta.date_added || "",
          filename: file,
        },
        body,
        filepath,
      });
    } catch {
      // Skip malformed files
    }
  }
  return docs;
}

/**
 * Simple keyword search: split query into terms, score each document
 * by how many terms appear (case-insensitive), return matching passages.
 */
function searchDocs(
  query: string,
  tagFilter?: string
): Array<{
  title: string;
  author: string;
  tags: string[];
  score: number;
  passages: string[];
  filename: string;
}> {
  const docs = getAllReferenceDocs();
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 2);

  if (terms.length === 0) return [];

  const results: Array<{
    title: string;
    author: string;
    tags: string[];
    score: number;
    passages: string[];
    filename: string;
  }> = [];

  for (const doc of docs) {
    // Tag filter
    if (tagFilter) {
      const normalizedFilter = tagFilter.toLowerCase();
      if (!doc.meta.tags.some((t) => t.toLowerCase().includes(normalizedFilter))) {
        continue;
      }
    }

    const bodyLower = doc.body.toLowerCase();
    let score = 0;

    // Score: count term occurrences
    for (const term of terms) {
      const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      const matches = doc.body.match(regex);
      if (matches) score += matches.length;
    }

    if (score === 0) continue;

    // Extract passages: find paragraphs containing any search term
    const paragraphs = doc.body.split(/\n\n+/).filter((p) => p.trim().length > 20);
    const matchingPassages: string[] = [];

    for (const para of paragraphs) {
      const paraLower = para.toLowerCase();
      if (terms.some((t) => paraLower.includes(t))) {
        // Trim long paragraphs to ~500 chars
        const trimmed = para.length > 500 ? para.slice(0, 500) + "..." : para;
        matchingPassages.push(trimmed.trim());
        if (matchingPassages.length >= 5) break; // Cap at 5 passages per doc
      }
    }

    results.push({
      title: doc.meta.title,
      author: doc.meta.author,
      tags: doc.meta.tags,
      score,
      passages: matchingPassages,
      filename: doc.meta.filename,
    });
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, 10); // Top 10 docs
}

// ── Plugin Registration ──────────────────────────────────────────────────────

const plugin = {
  id: "larry-reference",
  name: "Larry Reference Library",
  description: "Reference document library for uploaded legal documents",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {},
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;
    logger.info("Larry Reference Library extension loading...");

    // ── Tool 1: ingest_reference ───────────────────────────────────────────

    api.registerTool({
      name: "ingest_reference",
      description:
        "Save a document to Larry's reference library for future search and citation. Use this after extracting text from a PDF (via extract_document_text) or when a user pastes document content. The document is stored as searchable text with metadata. Always confirm with the user what title and tags to use.",
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description:
              "Document title (e.g. 'Fight Your Tickets - Ontario Traffic Court Guide')",
          },
          author: {
            type: "string",
            description: "Author name or firm (e.g. 'John Smith, Barrister & Solicitor')",
          },
          content: {
            type: "string",
            description:
              "The full text content of the document to store. This should be the extracted text, not a file path.",
          },
          tags: {
            type: "array",
            items: { type: "string" },
            description:
              "Topic tags for filtering (e.g. ['traffic', 'provincial-offences', 'HTA', 'tickets'])",
          },
          source_type: {
            type: "string",
            description: "Type of document",
            enum: ["book", "article", "guide", "memo", "legislation", "case-summary", "other"],
          },
        },
        required: ["title", "content"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const title = String(args.title || "Untitled Document");
        const author = String(args.author || "Unknown");
        const content = String(args.content || "");
        const tags: string[] = Array.isArray(args.tags) ? args.tags.map(String) : [];
        const sourceType = String(args.source_type || "other");
        const now = new Date().toISOString();

        if (!content || content.length < 50) {
          return {
            content: [
              {
                type: "text" as const,
                text: "Error: Document content is too short (minimum 50 characters). Please provide the full text of the document.",
              },
            ],
          };
        }

        ensureRefDir();

        const slug = slugify(title);
        const filename = `${slug}.md`;
        const filepath = path.join(REFERENCE_DIR, filename);

        // Check for existing doc with same slug
        if (fs.existsSync(filepath)) {
          // Append timestamp to make unique
          const uniqueFilename = `${slug}-${Date.now()}.md`;
          const uniquePath = path.join(REFERENCE_DIR, uniqueFilename);

          const fileContent = `---
title: "${title.replace(/"/g, '\\"')}"
author: "${author.replace(/"/g, '\\"')}"
tags: [${tags.map((t) => `"${t}"`).join(", ")}]
source_type: "${sourceType}"
date_added: "${now}"
---

${content}
`;
          fs.writeFileSync(uniquePath, fileContent, "utf-8");

          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify({
                  status: "saved",
                  filename: uniqueFilename,
                  title,
                  author,
                  tags,
                  source_type: sourceType,
                  word_count: content.split(/\s+/).length,
                  note: "Document saved to Reference Library. It is now searchable via search_references.",
                }),
              },
            ],
          };
        }

        const fileContent = `---
title: "${title.replace(/"/g, '\\"')}"
author: "${author.replace(/"/g, '\\"')}"
tags: [${tags.map((t) => `"${t}"`).join(", ")}]
source_type: "${sourceType}"
date_added: "${now}"
---

${content}
`;
        fs.writeFileSync(filepath, fileContent, "utf-8");

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                status: "saved",
                filename,
                title,
                author,
                tags,
                source_type: sourceType,
                word_count: content.split(/\s+/).length,
                note: "Document saved to Reference Library. It is now searchable via search_references.",
              }),
            },
          ],
        };
      },
    });

    // ── Tool 2: search_references ──────────────────────────────────────────

    api.registerTool({
      name: "search_references",
      description:
        "Search Larry's reference library for relevant passages from uploaded documents. Returns matching excerpts with document attribution. Use this alongside search_canlii to provide comprehensive research — cite reference documents as secondary sources. Good for finding practical guidance, commentary, and analysis that supplements primary legal sources.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description:
              "Search keywords or phrase (e.g. 'traffic ticket defence strategies', 'limitation period personal injury')",
          },
          tag_filter: {
            type: "string",
            description:
              "Optional: filter results to documents with this tag (e.g. 'traffic', 'employment')",
          },
        },
        required: ["query"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const query = String(args.query || "");
        const tagFilter = args.tag_filter ? String(args.tag_filter) : undefined;

        if (!query || query.length < 2) {
          return {
            content: [
              {
                type: "text" as const,
                text: "Error: Please provide a search query of at least 2 characters.",
              },
            ],
          };
        }

        const results = searchDocs(query, tagFilter);

        if (results.length === 0) {
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify({
                  results: [],
                  message: `No reference documents matched "${query}".${tagFilter ? ` Tag filter: "${tagFilter}".` : ""} The reference library may not have documents on this topic yet.`,
                  suggestion:
                    "Proceed with primary research via search_canlii and search_legislation.",
                }),
              },
            ],
          };
        }

        const formatted = results.map((r) => ({
          document: r.title,
          author: r.author,
          tags: r.tags,
          relevance_score: r.score,
          passages: r.passages,
          citation_note: `See "${r.title}" by ${r.author} (Reference Library: ${r.filename})`,
        }));

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                query,
                tag_filter: tagFilter || null,
                result_count: formatted.length,
                results: formatted,
                usage_note:
                  "Cite these as secondary reference sources. Always verify legal propositions against primary sources (case law, legislation).",
              }),
            },
          ],
        };
      },
    });

    // ── Tool 3: list_references ────────────────────────────────────────────

    api.registerTool({
      name: "list_references",
      description:
        "List all documents in Larry's reference library with their metadata (title, author, tags, word count). Use this to see what reference materials are available before searching.",
      parameters: {
        type: "object",
        properties: {
          tag_filter: {
            type: "string",
            description: "Optional: filter to documents with this tag",
          },
        },
        required: [],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const tagFilter = args.tag_filter ? String(args.tag_filter) : undefined;
        const docs = getAllReferenceDocs();

        let filtered = docs;
        if (tagFilter) {
          const normalizedFilter = tagFilter.toLowerCase();
          filtered = docs.filter((d) =>
            d.meta.tags.some((t) => t.toLowerCase().includes(normalizedFilter))
          );
        }

        if (filtered.length === 0) {
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify({
                  documents: [],
                  total: 0,
                  message: tagFilter
                    ? `No documents found with tag "${tagFilter}".`
                    : "The reference library is empty. Documents can be added via ingest_reference after extracting text from uploaded files.",
                }),
              },
            ],
          };
        }

        const listing = filtered.map((d) => ({
          title: d.meta.title,
          author: d.meta.author,
          tags: d.meta.tags,
          source_type: d.meta.source_type,
          date_added: d.meta.date_added,
          word_count: d.body.split(/\s+/).length,
          filename: d.meta.filename,
        }));

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                documents: listing,
                total: listing.length,
                total_unfiltered: docs.length,
                tag_filter: tagFilter || null,
              }),
            },
          ],
        };
      },
    });

    logger.info("Larry Reference Library extension loaded — 3 tools registered");
  },
};

export default plugin;
