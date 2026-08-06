"use client";

import { useEffect, useState } from "react";
import { MessageSquare, PanelRight, Users } from "lucide-react";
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
    <div className="flex h-screen flex-col">
      <Header
        right={
          <div className="flex items-center gap-3">
            {activeAvatars.length > 0 && (
              <div className="flex items-center -space-x-2">
                {activeAvatars.map((p) => (
                  <AgentAvatar
                    key={p.id}
                    name={p.name}
                    color={p.color}
                    state="streaming"
                    size={26}
                    className="ring-2 ring-background"
                  />
                ))}
              </div>
            )}
            <span
              className={
                "hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex " +
                (isStreaming
                  ? "bg-primary/15 text-primary"
                  : "bg-secondary text-muted-foreground")
              }
            >
              <span
                className={
                  "h-1.5 w-1.5 rounded-full " +
                  (isStreaming ? "animate-pulse bg-primary" : "bg-muted-foreground")
                }
              />
              {isStreaming ? "Working" : "Ready"}
            </span>
          </div>
        }
      />

      {/* Desktop: three-pane IDE layout */}
      <main className="hidden min-h-0 flex-1 gap-px bg-border lg:flex">
        <section className="w-64 shrink-0 bg-background">
          <AgentsPanel />
        </section>
        <section className="min-w-0 flex-1 bg-background">
          <ChatPanel />
        </section>
        <section className="min-w-0 flex-[1.15] bg-background">
          <IdePanel />
        </section>
      </main>

      {/* Mobile/tablet: tabbed */}
      <main className="min-h-0 flex-1 p-2 lg:hidden">
        <Tabs value={mobileTab} onValueChange={setMobileTab} className="h-full">
          <TabsList className="mb-2 w-full">
            <TabsTrigger value="chat" className="flex-1">
              <MessageSquare className="mr-1.5 h-3.5 w-3.5" /> Chat
            </TabsTrigger>
            <TabsTrigger value="ide" className="flex-1">
              <PanelRight className="mr-1.5 h-3.5 w-3.5" /> IDE
            </TabsTrigger>
            <TabsTrigger value="agents" className="flex-1">
              <Users className="mr-1.5 h-3.5 w-3.5" /> Agents
            </TabsTrigger>
          </TabsList>
          <TabsContent value="chat" className="h-[calc(100vh-9rem)]">
            <div className="h-full rounded-2xl border border-border bg-background">
              <ChatPanel />
            </div>
          </TabsContent>
          <TabsContent value="ide" className="h-[calc(100vh-9rem)]">
            <div className="h-full rounded-2xl border border-border bg-background">
              <IdePanel />
            </div>
          </TabsContent>
          <TabsContent value="agents" className="h-[calc(100vh-9rem)]">
            <div className="h-full rounded-2xl border border-border bg-background">
              <AgentsPanel />
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
