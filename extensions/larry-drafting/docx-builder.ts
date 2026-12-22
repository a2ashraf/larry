// Larry Drafting Extension — DOCX Builder
// Wraps the `docx` npm package to create Word documents with legal formatting.

import * as fs from "fs";
import * as path from "path";

/**
 * Ensure Documents/ subdirectory exists within the given workspace path.
 * Returns the full path to the Documents/ directory.
 */
export function ensureDocumentsDir(workspacePath: string): string {
  const documentsDir = path.join(workspacePath, "Documents");
  if (!fs.existsSync(documentsDir)) {
    fs.mkdirSync(documentsDir, { recursive: true });
  }
  return documentsDir;
}

/**
 * Build a DOCX file from markdown content with legal formatting.
 *
 * @param title - Document title (appears in header)
 * @param markdownContent - Markdown-formatted text to convert
 * @param outputPath - Full file path for the output .docx
 * @returns The full file path of the written document
 */
export async function buildDocx(
  title: string,
  markdownContent: string,
  outputPath: string
): Promise<string> {
  // Dynamic import — the docx package is installed at the OpenClaw app level
  const docxModule = await import("docx");
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    HeadingLevel,
    AlignmentType,
    Header,
    Footer,
    PageNumber,
    NumberFormat,
  } = docxModule;

  const lines = markdownContent.split("\n");
  const paragraphs: any[] = [];

  for (const line of lines) {
    const trimmed = line.trimEnd();

    // Empty line — add spacing
    if (trimmed === "") {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [],
        })
      );
      continue;
    }

    // Heading 1: # Title
    if (trimmed.startsWith("# ") && !trimmed.startsWith("## ")) {
      paragraphs.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 240, after: 120 },
          children: [
            new TextRun({
              text: trimmed.slice(2).trim(),
              bold: true,
              font: "Times New Roman",
              size: 28, // 14pt
            }),
          ],
        })
      );
      continue;
    }

    // Heading 2: ## Subtitle
    if (trimmed.startsWith("## ") && !trimmed.startsWith("### ")) {
      paragraphs.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 100 },
          children: [
            new TextRun({
              text: trimmed.slice(3).trim(),
              bold: true,
              font: "Times New Roman",
              size: 26, // 13pt
            }),
          ],
        })
      );
      continue;
    }

    // Heading 3: ### Sub-subtitle
    if (trimmed.startsWith("### ")) {
      paragraphs.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 160, after: 80 },
          children: [
            new TextRun({
              text: trimmed.slice(4).trim(),
              bold: true,
              font: "Times New Roman",
              size: 24, // 12pt
            }),
          ],
        })
      );
      continue;
    }

    // Bulleted paragraph: - item or * item
    if (/^[-*] /.test(trimmed)) {
      paragraphs.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60, line: 480 },
          children: [
            new TextRun({
              text: trimmed.slice(2).trim(),
              font: "Times New Roman",
              size: 24,
            }),
          ],
        })
      );
      continue;
    }

    // Numbered paragraph: 1. item, 2. item, etc.
    const numberedMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (numberedMatch) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 60, line: 480 },
          indent: { left: 720 }, // 0.5 inch indent
          children: [
            new TextRun({
              text: `${numberedMatch[1]}. ${numberedMatch[2]}`,
              font: "Times New Roman",
              size: 24,
            }),
          ],
        })
      );
      continue;
    }

    // Bold paragraph: **text**
    if (trimmed.startsWith("**") && trimmed.endsWith("**") && trimmed.length > 4) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 60, line: 480 },
          children: [
            new TextRun({
              text: trimmed.slice(2, -2),
              bold: true,
              font: "Times New Roman",
              size: 24,
            }),
          ],
        })
      );
      continue;
    }

    // Normal paragraph — handle inline bold **text** segments
    const segments = parseInlineBold(trimmed);
    paragraphs.push(
      new Paragraph({
        spacing: { after: 60, line: 480 },
        children: segments.map(
          (seg) =>
            new TextRun({
              text: seg.text,
              bold: seg.bold,
              font: "Times New Roman",
              size: 24,
            })
        ),
      })
    );
  }

  // Build the Document with legal formatting
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: "Times New Roman",
            size: 24, // 12pt
          },
          paragraph: {
            spacing: { line: 480 }, // double spacing
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440, // 1 inch (1440 twips)
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
            pageNumbers: {
              start: 1,
              formatType: NumberFormat.DECIMAL,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: title,
                    font: "Times New Roman",
                    size: 20, // 10pt for header
                    italics: true,
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    font: "Times New Roman",
                    size: 20,
                    children: [PageNumber.CURRENT],
                  }),
                ],
              }),
            ],
          }),
        },
        children: paragraphs,
      },
    ],
  });

  // Generate buffer and write to file
  const buffer = await Packer.toBuffer(doc);
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  fs.writeFileSync(outputPath, buffer);

  return outputPath;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

interface TextSegment {
  text: string;
  bold: boolean;
}

/**
 * Parse a line for inline **bold** segments and return an array of text segments.
 */
function parseInlineBold(line: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    // Text before the bold segment
    if (match.index > lastIndex) {
      segments.push({ text: line.slice(lastIndex, match.index), bold: false });
    }
    // The bold segment
    segments.push({ text: match[1], bold: true });
    lastIndex = regex.lastIndex;
  }

  // Remaining text after the last bold segment
  if (lastIndex < line.length) {
    segments.push({ text: line.slice(lastIndex), bold: false });
  }

  // If no segments were created (no bold markers), return the whole line
  if (segments.length === 0) {
    segments.push({ text: line, bold: false });
  }

  return segments;
}
