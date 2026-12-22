import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import * as fs from "fs";
import * as path from "path";
import { execSync } from "child_process";

// ── State Management ───────────────────────────────────────────────────────

const workspacePath = process.env.HOME
  ? path.join(process.env.HOME, ".openclaw", "workspace")
  : "/home/node/.openclaw/workspace";

const STATE_FILE = path.join(workspacePath, ".feedback_state.json");

interface FeedbackState {
  // Maps "userId" -> last feedback date (YYYY-MM-DD)
  lastFeedback: Record<string, string>;
  // Maps "userId" -> session start ISO timestamp
  sessionStart: Record<string, string>;
}

function loadState(): FeedbackState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
    }
  } catch {}
  return { lastFeedback: {}, sessionStart: {} };
}

function saveState(state: FeedbackState): void {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch {}
}

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

// ── Plugin Registration ────────────────────────────────────────────────────

const plugin = {
  id: "larry-feedback",
  name: "Larry Feedback",
  description: "User feedback collection with admin notification",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {},
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;
    logger.info("Larry Feedback extension loading...");

    // ── Tool: check_feedback_due ────────────────────────────────────────
    // Called by Larry (via SOUL.md instructions) to check if it's time
    // to ask the current user for feedback

    api.registerTool({
      name: "check_feedback_due",
      description:
        "Check whether it is time to ask the current user for feedback. Call this periodically during long conversations (after approximately 15 minutes of interaction). Returns whether feedback should be requested. Do NOT call this more than once per conversation.",
      parameters: {
        type: "object",
        properties: {
          user_id: {
            type: "string",
            description: "The Telegram user ID or username of the current user",
          },
        },
        required: ["user_id"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const userId = String(args.user_id || "unknown");
        const state = loadState();
        const today = getToday();

        // Record session start if not already set
        if (!state.sessionStart[userId]) {
          state.sessionStart[userId] = new Date().toISOString();
          saveState(state);
        }

        // Check if already gave feedback today
        if (state.lastFeedback[userId] === today) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  feedback_due: false,
                  reason: "User already provided feedback today.",
                }),
              },
            ],
          };
        }

        // Check if 15+ minutes have elapsed since session start
        const sessionStart = new Date(state.sessionStart[userId]).getTime();
        const elapsed = Date.now() - sessionStart;
        const minutesElapsed = Math.floor(elapsed / 60000);

        if (minutesElapsed < 15) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  feedback_due: false,
                  reason: `Only ${minutesElapsed} minutes into session. Wait until 15 minutes.`,
                }),
              },
            ],
          };
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                feedback_due: true,
                reason: `${minutesElapsed} minutes elapsed, no feedback today. Ask the user.`,
                prompt:
                  "Offer the user two options: (1) Leave Feedback — to share thoughts on how to improve Larry or what they wish Larry could do, or (2) Not Now — to dismiss. Keep it brief and non-intrusive.",
              }),
            },
          ],
        };
      },
    });

    // ── Tool: submit_feedback ──────────────────────────────────────────

    api.registerTool({
      name: "submit_feedback",
      description:
        "Submit user feedback to the admin. Sends an email to admin with the user's feedback, their identity (so admin can follow up on Telegram), and what they said. Call this after the user provides their feedback. After calling this, tell the user: 'Your feedback has been received. The admin may follow up with you on Telegram.'",
      parameters: {
        type: "object",
        properties: {
          user_id: {
            type: "string",
            description: "Telegram user ID of the person leaving feedback",
          },
          user_name: {
            type: "string",
            description:
              "Telegram display name or @username of the person (so admin can find them)",
          },
          feedback_type: {
            type: "string",
            description: "Category of feedback",
            enum: ["improvement", "feature_request", "general"],
          },
          feedback_text: {
            type: "string",
            description: "The user's actual feedback in their own words",
          },
          conversation_context: {
            type: "string",
            description:
              "Brief summary of what the user was working on when they gave feedback (1-2 sentences)",
          },
        },
        required: ["user_id", "user_name", "feedback_text"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const userId = String(args.user_id || "unknown");
        const userName = String(args.user_name || "Unknown User");
        const feedbackType = args.feedback_type || "general";
        const feedbackText = String(args.feedback_text || "");
        const context = args.conversation_context || "No context provided";
        const today = getToday();
        const now = new Date().toISOString();

        // Build email body
        const emailBody = [
          `User Feedback for Larry — ${today}`,
          "",
          `From: ${userName} (Telegram ID: ${userId})`,
          `Type: ${feedbackType}`,
          `Time: ${now}`,
          "",
          "--- Feedback ---",
          feedbackText,
          "",
          "--- Conversation Context ---",
          context,
          "",
          `(Reply to this user on Telegram: search for user ID ${userId} or name "${userName}")`,
        ].join("\n");

        // Try sending via gog (Gmail tool)
        let emailSent = false;
        try {
          const subject = `[Larry Feedback] ${feedbackType} — ${userName}`;
          execSync(
            `gog send --to "${process.env.LARRY_ADMIN_EMAIL}" --subject "${subject.replace(/"/g, '\\"')}" --body "${emailBody.replace(/"/g, '\\"').replace(/\n/g, "\\n")}"`,
            { timeout: 15000, stdio: "pipe" }
          );
          emailSent = true;
        } catch {
          // gog not available — fall back to file
        }

        // Always save to file as backup
        const feedbackDir = path.join(workspacePath, "Feedback");
        if (!fs.existsSync(feedbackDir)) {
          fs.mkdirSync(feedbackDir, { recursive: true });
        }

        const feedbackFile = path.join(
          feedbackDir,
          `${today}_${userId}.md`
        );
        const fileContent = `---
user_id: ${userId}
user_name: ${userName}
feedback_type: ${feedbackType}
date: ${now}
email_sent: ${emailSent}
---

# Feedback from ${userName}

**Type:** ${feedbackType}
**Date:** ${now}

## Feedback

${feedbackText}

## Conversation Context

${context}
`;

        fs.writeFileSync(feedbackFile, fileContent, "utf-8");

        // Update state — mark feedback given today
        const state = loadState();
        state.lastFeedback[userId] = today;
        // Reset session start for next session
        delete state.sessionStart[userId];
        saveState(state);

        const deliveryNote = emailSent
          ? "Feedback emailed to admin and saved to file."
          : "Feedback saved to file (email delivery unavailable — admin will see it on next review).";

        return {
          content: [
            {
              type: "text",
              text: `Feedback recorded. ${deliveryNote}\n\nTell the user: "Your feedback has been received — thank you. The admin may follow up with you on Telegram."`,
            },
          ],
        };
      },
    });

    // ── Tool: dismiss_feedback ─────────────────────────────────────────

    api.registerTool({
      name: "dismiss_feedback",
      description:
        "Record that the user chose 'Not Now' when asked for feedback. This prevents asking again for the rest of the day. Simply acknowledge and continue the conversation.",
      parameters: {
        type: "object",
        properties: {
          user_id: {
            type: "string",
            description: "Telegram user ID of the person dismissing the prompt",
          },
        },
        required: ["user_id"],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        const userId = String(args.user_id || "unknown");
        const state = loadState();
        // Mark as "dismissed" today so we don't ask again
        state.lastFeedback[userId] = getToday();
        delete state.sessionStart[userId];
        saveState(state);

        return {
          content: [
            {
              type: "text",
              text: "Feedback dismissed. Do not ask again today. Continue the conversation normally.",
            },
          ],
        };
      },
    });

    logger.info("Larry Feedback extension loaded — 3 tools registered");
  },
};

export default plugin;
