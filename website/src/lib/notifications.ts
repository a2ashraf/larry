const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "larry.legal.assistant@gmail.com";

export async function notifyAdmin(subject: string, body: string) {
  try {
    await fetch(`https://formsubmit.co/ajax/${ADMIN_EMAIL}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ _subject: subject, message: body }),
    });
  } catch {
    // Silent failure — notification is best-effort
  }
}
