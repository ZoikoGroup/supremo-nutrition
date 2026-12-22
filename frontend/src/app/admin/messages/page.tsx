import { MessagesManager } from "@/components/admin/messages-manager";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import type { Message } from "@/lib/types";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  await requireAdmin("messages");
  const [messages, subscribers] = await Promise.all([
    api<Message[]>("/api/admin/messages"),
    api<{ id: string; email: string; createdAt: string }[]>("/api/admin/subscribers"),
  ]);
  return <MessagesManager messages={messages} subscribers={subscribers} />;
}
