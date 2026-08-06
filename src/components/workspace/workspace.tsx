"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Terminal, Users } from "lucide-react";
import { Header } from "./header";
import { AgentsPanel } from "./agents-panel";
import { ChatPanel } from "./chat-panel";
import { IdePanel } from "./ide-panel";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AgentAvatar } from "@/components/smoothui/agent-avatar";
import { useChat } from "@/store/chat";

export function Workspace() {
  const refreshProviders = useChat((s) => s.refreshProviders);
  const isStreaming = useChat((s) => s.isStreaming);
  const providers = useChat((s) => s.providers);
  const activeAgentIds = useChat((s) => s.activeAgentIds);
  const [mobileTab, setMobileTab] = useState("chat");

  useEffect(() => {
    void refreshProviders();
  }, [refreshProviders]);

  const activeAvatars = providers
    .filter((p) => activeAgentIds.includes(p.id))
    .slice(0, 4);

  return (
    <div className="flex h-[100dvh] flex-col">
      <Header
        right={
          <div className="flex items-center gap-2 sm:gap-3">
            {activeAvatars.length > 0 && (
              <div className="hidden items-center -space-x-2 sm:flex">
                {activeAvatars.map((p) => (
                  <AgentAvatar
                    key={p.id}
                    name={p.name}
                    color={p.color}
                    state="streaming"
                    size={26}
                    className="ring-2 ring-canvas"
                  />
                ))}
              </div>
            )}
            <span
              className={
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium " +
                (isStreaming
                  ? "bg-ink text-canvas"
                  : "border border-hairline bg-surface-soft text-charcoal")
              }
            >
              <span
                className={
                  "h-1.5 w-1.5 rounded-full " +
                  (isStreaming ? "animate-pulse bg-canvas" : "bg-mute")
                }
              />
              <span className="hidden sm:inline">
                {isStreaming ? "Working" : "Ready"}
              </span>
            </span>
          </div>
        }
      />

      {/* Desktop: three-pane IDE layout (≥1024px) */}
      <main className="hidden min-h-0 flex-1 gap-px bg-hairline lg:flex">
        <section className="w-64 shrink-0 bg-canvas xl:w-72">
          <AgentsPanel />
        </section>
        <section className="min-w-0 flex-1 bg-canvas">
          <ChatPanel />
        </section>
        <section className="min-w-0 flex-[1.1] bg-canvas">
          <IdePanel />
        </section>
      </main>

      {/* Tablet & mobile: tabbed (single column) */}
      <main className="flex min-h-0 flex-1 flex-col p-2 lg:hidden">
        <Tabs value={mobileTab} onValueChange={setMobileTab} className="flex min-h-0 flex-1 flex-col">
          <TabsList className="mb-2 self-center">
            <TabsTrigger value="chat" className="gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" /> Discussion
            </TabsTrigger>
            <TabsTrigger value="ide" className="gap-1.5">
              <Terminal className="h-3.5 w-3.5" /> IDE
            </TabsTrigger>
            <TabsTrigger value="team" className="gap-1.5">
              <Users className="h-3.5 w-3.5" /> Team
            </TabsTrigger>
          </TabsList>
          <TabsContent value="chat" className="min-h-0 flex-1">
            <div className="h-full overflow-hidden rounded-xl border border-hairline">
              <ChatPanel />
            </div>
          </TabsContent>
          <TabsContent value="ide" className="min-h-0 flex-1">
            <div className="h-full overflow-hidden rounded-xl border border-hairline">
              <IdePanel />
            </div>
          </TabsContent>
          <TabsContent value="team" className="min-h-0 flex-1">
            <div className="h-full overflow-hidden rounded-xl border border-hairline">
              <AgentsPanel />
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
