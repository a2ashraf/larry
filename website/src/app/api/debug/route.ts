export async function GET() {
  try {
    const { auth } = await import("@/lib/auth");
    const session = await auth().catch((e: Error) => ({ error: e.message }));
    return Response.json({
      hasAuthGoogleId: !!process.env.AUTH_GOOGLE_ID,
      hasAuthGoogleSecret: !!process.env.AUTH_GOOGLE_SECRET,
      hasAuthSecret: !!process.env.AUTH_SECRET,
      session: session ?? "null",
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    const stack = e instanceof Error ? e.stack?.split("\n").slice(0, 5) : [];
    return Response.json({ initError: msg, stack }, { status: 500 });
  }
}
