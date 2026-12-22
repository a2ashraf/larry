import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import ChatInterface from "@/components/ChatInterface";
import Navbar from "@/components/Navbar";

export default async function ChatPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="flex flex-col h-screen">
      <Navbar />
      <ChatInterface userName={session.user.name || "User"} />
    </div>
  );
}
