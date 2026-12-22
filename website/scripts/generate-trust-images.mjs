/**
 * Larry Website — Trust Section Image Generation Script
 *
 * Uses Google Gemini (Imagen) to generate police badge/crest images
 * for the trust section of the Larry website.
 * Run: node scripts/generate-trust-images.mjs
 *
 * Generated images are saved to public/images/generated/
 */

import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(__dirname, "..", "public", "images", "generated");

// Ensure output directory exists
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const API_KEY = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: API_KEY });

const IMAGE_PROMPTS = [
  {
    filename: "trust-opp.png",
    prompt:
      "A stylized, modern interpretation of an Ontario Provincial Police (OPP) badge or crest. Blue and gold color scheme on a dark navy background. Clean, professional design suitable for a tech website. No text, no words, no letters.",
  },
  {
    filename: "trust-rcmp.png",
    prompt:
      "A stylized, modern interpretation of a Royal Canadian Mounted Police (RCMP) badge or crest. Red, blue, and gold color scheme on a dark navy background. Clean, professional design suitable for a tech website. No text, no words, no letters.",
  },
  {
    filename: "trust-tps.png",
    prompt:
      "A stylized, modern interpretation of a Toronto Police Service badge or crest. Blue and silver color scheme on a dark navy background. Clean, professional design suitable for a tech website. No text, no words, no letters.",
  },
  {
    filename: "trust-canada-law.png",
    prompt:
      "A stylized, modern interpretation of Canadian scales of justice combined with a maple leaf. Blue, red, and gold color scheme on a dark navy background. Clean, professional design suitable for a tech website. No text, no words, no letters.",
  },
];

async function generateImage(prompt, filename) {
  console.log(`Generating: ${filename}...`);

  try {
    const response = await ai.models.generateImages({
      model: "imagen-4.0-generate-001",
      prompt: prompt.prompt,
      config: {
        numberOfImages: 1,
        aspectRatio: "1:1",
      },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
      const imageData = response.generatedImages[0].image.imageBytes;
      const outputPath = path.join(OUTPUT_DIR, filename);
      fs.writeFileSync(outputPath, Buffer.from(imageData, "base64"));
      console.log(`  Saved: ${outputPath}`);
      return true;
    } else {
      console.log(`  No image generated for ${filename}`);
      return false;
    }
  } catch (error) {
    console.error(`  Error generating ${filename}:`, error.message);
    return false;
  }
}

async function main() {
  console.log("Larry Website — Trust Section Image Generator");
  console.log(`Output directory: ${OUTPUT_DIR}`);
  console.log(`Generating ${IMAGE_PROMPTS.length} images...\n`);

  let success = 0;
  let failed = 0;

  for (const prompt of IMAGE_PROMPTS) {
    const ok = await generateImage(prompt, prompt.filename);
    if (ok) success++;
    else failed++;

    // 2 second delay between requests to avoid rate limits
    await new Promise((r) => setTimeout(r, 2000));
  }

  console.log(`\nDone! ${success} generated, ${failed} failed.`);
  console.log(`Images saved to: ${OUTPUT_DIR}`);
}

main().catch(console.error);
