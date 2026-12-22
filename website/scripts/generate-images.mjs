/**
 * Larry Website — Image Generation Script
 *
 * Uses Google Gemini (Imagen) to generate marketing images for the Larry website.
 * Run: node scripts/generate-images.mjs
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

/**
 * Image prompts for the Larry marketing website.
 * Each prompt is designed to produce a professional, blue-toned image
 * suitable for a law enforcement legal tech product.
 */
const IMAGE_PROMPTS = [
  {
    filename: "hero-badge.png",
    prompt:
      "A photorealistic close-up of a polished police badge resting on an open law book, illuminated by cool blue ambient light. The scene conveys authority and legal expertise. Dark background with subtle blue gradient. Professional product photography style. No text or logos.",
  },
  {
    filename: "feature-search.png",
    prompt:
      "A modern, minimal illustration of a digital search interface overlaid on Canadian law books and court documents. Blue and white color palette with subtle gold accents. Clean, professional style suitable for a tech website. Abstract geometric shapes in the background. No text.",
  },
  {
    filename: "feature-charter.png",
    prompt:
      "An artistic representation of the Canadian Charter of Rights and Freedoms as a glowing blue digital document, with shield iconography and circuit-board patterns. Modern tech aesthetic with deep navy blue background. Abstract and professional. No text.",
  },
  {
    filename: "feature-phone.png",
    prompt:
      "A police officer's hand holding a smartphone showing a chat interface, in a patrol car at night. Blue dashboard lights casting a cool glow. The screen shows a clean messaging app. Photorealistic, cinematic lighting. Focus on the phone screen. No readable text on screen.",
  },
  {
    filename: "use-case-patrol.png",
    prompt:
      "A Canadian police cruiser parked on a quiet highway at dusk, blue and red lights softly reflecting off wet pavement. The scene is calm and professional. Cinematic wide shot with blue color grading. Photorealistic. No people visible.",
  },
  {
    filename: "compliance-shield.png",
    prompt:
      "A modern digital shield icon composed of glowing blue circuit patterns and legal scales of justice. Represents AI trust and compliance. Dark navy background with subtle radial gradient. Clean vector art style suitable for a website. No text.",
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
        aspectRatio: "16:9",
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

    // Fallback: try with Gemini 2.0 Flash native image generation
    try {
      console.log(`  Retrying ${filename} with gemini-2.5-flash-image...`);
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: prompt.prompt,
        config: {
          responseModalities: ["TEXT", "IMAGE"],
        },
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const outputPath = path.join(OUTPUT_DIR, filename);
            fs.writeFileSync(
              outputPath,
              Buffer.from(part.inlineData.data, "base64")
            );
            console.log(`  Saved (fallback): ${outputPath}`);
            return true;
          }
        }
      }
      console.log(`  Fallback also failed for ${filename}`);
      return false;
    } catch (fallbackError) {
      console.error(`  Fallback error for ${filename}:`, fallbackError.message);
      return false;
    }
  }
}

async function main() {
  console.log("Larry Website — Image Generator");
  console.log(`Output directory: ${OUTPUT_DIR}`);
  console.log(`Generating ${IMAGE_PROMPTS.length} images...\n`);

  let success = 0;
  let failed = 0;

  // Generate images sequentially to avoid rate limits
  for (const prompt of IMAGE_PROMPTS) {
    const ok = await generateImage(prompt, prompt.filename);
    if (ok) success++;
    else failed++;

    // Small delay between requests to avoid rate limits
    await new Promise((r) => setTimeout(r, 2000));
  }

  console.log(`\nDone! ${success} generated, ${failed} failed.`);
  console.log(`Images saved to: ${OUTPUT_DIR}`);
}

main().catch(console.error);
