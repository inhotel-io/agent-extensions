import { redirect } from "next/navigation";
import ChatPage from "@/components/ChatPage";

interface SearchParams {
  agent_card_url?: string;
  skill_name?: string;
  source_channel?: string;
}

export default async function ChatRoute({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  if (!params.agent_card_url) {
    redirect("/");
  }

  return (
    <ChatPage
      agentCardUrl={params.agent_card_url}
      skillName={params.skill_name ?? "mobile-chat"}
      sourceChannel={params.source_channel ?? "default"}
    />
  );
}
