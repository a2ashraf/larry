// Larry Document Review Extension — PDF Utilities

import * as fs from "fs";
import * as path from "path";

/**
 * Extract text content from a PDF file using pdf-parse.
 * Falls back gracefully if pdf-parse is not installed.
 */
export async function extractPdfText(
  filePath: string
): Promise<{ text: string; pages: number; metadata: Record<string, any> }> {
  try {
    if (!fs.existsSync(filePath)) {
      return {
        text: `Error: File not found at ${filePath}`,
        pages: 0,
        metadata: {},
      };
    }

    const buffer = fs.readFileSync(filePath);

    let pdfParse: any;
    try {
      pdfParse = (await import("pdf-parse")).default;
    } catch {
      return {
        text: `Error: pdf-parse package is not available. Install it with: npm install pdf-parse\n\nFile exists at ${filePath} (${buffer.length} bytes) but cannot be parsed without the pdf-parse dependency.`,
        pages: 0,
        metadata: { fileSize: buffer.length },
      };
    }

    const data = await pdfParse(buffer);

    return {
      text: data.text,
      pages: data.numpages,
      metadata: data.info || {},
    };
  } catch (err: any) {
    return {
      text: `Error extracting PDF text: ${err.message}`,
      pages: 0,
      metadata: {},
    };
  }
}

/**
 * Resolve a filename to a full path within the Documents/ subdirectory
 * of the workspace.
 */
export function resolveDocPath(workspacePath: string, filename: string): string {
  const docsDir = path.join(workspacePath, "Documents");
  if (!fs.existsSync(docsDir)) {
    fs.mkdirSync(docsDir, { recursive: true });
  }
  return path.join(docsDir, filename);
}
