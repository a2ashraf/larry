import { auth } from "@/lib/auth";
import { requestMoreQueries } from "@/lib/rate-limit";
import { notifyAdmin } from "@/lib/notifications";

export async function POST() {
  const session = await auth();
  if (!session?.user?.email) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = session.user.email;
  const result = requestMoreQueries(email);

  if (result.granted) {
    notifyAdmin(
      "[Larry Web] Extra queries requested",
      `User ${email} requested additional queries. New limit: ${result.newLimit}. Remaining: ${result.remaining}.`,
    ).catch(() => {});
  }

  return Response.json(result);
}
