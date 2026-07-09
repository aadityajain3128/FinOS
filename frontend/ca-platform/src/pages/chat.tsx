import { useState, useRef, useEffect, useCallback } from "react";
import { useGetConversations, useGetConversation, useCreateConversation, ConversationAgentType, getGetConversationQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Plus, Bot, User as UserIcon, Loader2, Sparkles, BookOpen, Scale, Calculator, FileText, ShieldCheck, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

const AGENT_META: Record<string, { label: string; icon: any; color: string; desc: string }> = {
  general:    { label: "General CA",       icon: Bot,         color: "bg-blue-500",   desc: "All-purpose CA advice" },
  tax:        { label: "Tax Expert",        icon: Calculator,  color: "bg-orange-500", desc: "Income tax, TDS, advance tax" },
  gst:        { label: "GST Expert",        icon: Scale,       color: "bg-green-500",  desc: "GST filing, ITC, e-invoice" },
  audit:      { label: "Audit Expert",      icon: ShieldCheck, color: "bg-red-500",    desc: "Audit, fraud, risk analysis" },
  accounting: { label: "Accountant",        icon: BookOpen,    color: "bg-purple-500", desc: "Bookkeeping, Ind AS, journals" },
  compliance: { label: "Compliance Mgr",    icon: FileText,    color: "bg-yellow-500", desc: "ROC, MCA, statutory filings" },
  advisory:   { label: "Business Advisor",  icon: TrendingUp,  color: "bg-teal-500",   desc: "Strategy, valuation, funding" },
};

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  citations?: string[];
  confidence?: number | null;
  createdAt: string;
}

export default function ChatPage() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [newChatAgent, setNewChatAgent] = useState<ConversationAgentType>(ConversationAgentType.general);
  const [streamingContent, setStreamingContent] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: conversations, isLoading: loadingChats, refetch: refetchConversations } = useGetConversations();
  const { data: activeChat, isLoading: loadingMessages } = useGetConversation(
    selectedId as number,
    { query: { queryKey: getGetConversationQueryKey(selectedId as number), enabled: !!selectedId } }
  );

  const createChat = useCreateConversation();

  useEffect(() => {
    if (conversations && conversations.length > 0 && !selectedId) {
      setSelectedId(conversations[0].id);
    }
  }, [conversations, selectedId]);

  useEffect(() => {
    if (activeChat?.messages) {
      setLocalMessages(activeChat.messages as Message[]);
    }
  }, [activeChat?.messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, streamingContent]);

  const handleCreateChat = () => {
    const meta = AGENT_META[newChatAgent];
    createChat.mutate(
      { data: { title: `${meta?.label || newChatAgent} Chat`, agentType: newChatAgent } },
      {
        onSuccess: (res) => {
          refetchConversations();
          setSelectedId(res.id);
          setLocalMessages([]);
        }
      }
    );
  };

  const handleSendMessage = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedId || isSending) return;

    const msg = newMessage.trim();
    setNewMessage("");
    setError(null);
    setIsSending(true);

    const userMsg: Message = {
      id: Date.now(),
      role: "user",
      content: msg,
      createdAt: new Date().toISOString(),
    };
    setLocalMessages(prev => [...prev, userMsg]);
    setStreamingContent("");

    try {
      const token = localStorage.getItem("ca_token");
      const response = await fetch(`/api/chat/conversations/${selectedId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ content: msg }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error((errData as any).error || `Server error ${response.status}`);
      }

      const data = await response.json();
      const aiMsg: Message = {
        id: data.id,
        role: "assistant",
        content: data.content,
        citations: data.citations || [],
        confidence: data.confidence,
        createdAt: data.createdAt,
      };

      setStreamingContent(null);

      // Animate the response word by word
      const words = data.content.split(" ");
      let built = "";
      for (let i = 0; i < words.length; i++) {
        built += (i === 0 ? "" : " ") + words[i];
        setStreamingContent(built);
        await new Promise(r => setTimeout(r, 18));
      }

      setStreamingContent(null);
      setLocalMessages(prev => [...prev, aiMsg]);

      queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(selectedId) });
      refetchConversations();
    } catch (err: any) {
      setStreamingContent(null);
      setError(err.message || "Failed to send message. Please try again.");
      setLocalMessages(prev => prev.filter(m => m.id !== userMsg.id));
    } finally {
      setIsSending(false);
    }
  }, [newMessage, selectedId, isSending, queryClient, refetchConversations]);

  const currentAgent = activeChat?.agentType ? AGENT_META[activeChat.agentType] : null;
  const AgentIcon = currentAgent?.icon || Bot;

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Sidebar */}
      <Card className="w-72 flex flex-col hidden md:flex border-r-0 rounded-r-none overflow-hidden">
        <div className="p-3 border-b space-y-2 bg-muted/30">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">New Conversation</p>
          <Select value={newChatAgent} onValueChange={(v) => setNewChatAgent(v as ConversationAgentType)}>
            <SelectTrigger className="w-full text-sm">
              <SelectValue placeholder="Select Expert" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(AGENT_META).map(([key, meta]) => {
                const Icon = meta.icon;
                return (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-2">
                      <div className={cn("w-2 h-2 rounded-full", meta.color)} />
                      {meta.label}
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <Button onClick={handleCreateChat} disabled={createChat.isPending} className="w-full" size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Start Chat
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {loadingChats ? (
            Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)
          ) : conversations?.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground mt-4">
              <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-30" />
              No conversations yet.<br />Start one above.
            </div>
          ) : (
            conversations?.map((chat) => {
              const meta = AGENT_META[chat.agentType] || AGENT_META.general;
              const Icon = meta.icon;
              return (
                <button
                  key={chat.id}
                  onClick={() => setSelectedId(chat.id)}
                  className={cn(
                    "w-full text-left px-3 py-2.5 rounded-lg transition-colors",
                    selectedId === chat.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <div className={cn("w-6 h-6 rounded-full flex items-center justify-center shrink-0", selectedId === chat.id ? "bg-primary-foreground/20" : meta.color)}>
                      <Icon className="w-3 h-3 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-sm truncate">{chat.title}</div>
                      <div className={cn("text-xs mt-0.5 truncate", selectedId === chat.id ? "text-primary-foreground/70" : "text-muted-foreground")}>
                        {meta.desc}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </Card>

      {/* Main Chat Area */}
      <Card className="flex-1 flex flex-col md:rounded-l-none overflow-hidden">
        {selectedId ? (
          <>
            {/* Header */}
            <div className="p-4 border-b bg-muted/30 flex items-center gap-3">
              {currentAgent && (
                <div className={cn("w-9 h-9 rounded-full flex items-center justify-center shrink-0", currentAgent.color)}>
                  <AgentIcon className="w-4 h-4 text-white" />
                </div>
              )}
              <div>
                <h2 className="font-semibold text-sm">{activeChat?.title || "Loading..."}</h2>
                <p className="text-xs text-muted-foreground">{currentAgent?.desc || "AI CA Expert"} · Powered by GPT-4o</p>
              </div>
              <Badge variant="outline" className="ml-auto text-xs text-green-600 border-green-200 bg-green-50">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5 inline-block" />
                Live AI
              </Badge>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loadingMessages ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : localMessages.length === 0 && !streamingContent ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground space-y-4">
                  {currentAgent && (
                    <div className={cn("w-16 h-16 rounded-full flex items-center justify-center", currentAgent.color)}>
                      <AgentIcon className="w-8 h-8 text-white" />
                    </div>
                  )}
                  <div className="text-center">
                    <p className="font-medium">{currentAgent?.label || "AI CA Expert"}</p>
                    <p className="text-sm mt-1">{currentAgent?.desc}</p>
                    <p className="text-xs mt-3 text-muted-foreground/70">Ask anything about Indian taxation, GST, accounting or compliance</p>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center max-w-md">
                    {getExampleQuestions(activeChat?.agentType || "general").map((q, i) => (
                      <button
                        key={i}
                        onClick={() => setNewMessage(q)}
                        className="text-xs px-3 py-1.5 rounded-full border hover:bg-muted transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {localMessages.map((msg) => (
                    <MessageBubble key={msg.id} msg={msg} agentColor={currentAgent?.color} AgentIcon={AgentIcon} />
                  ))}
                  {streamingContent !== null && (
                    <div className="flex gap-3 max-w-[85%]">
                      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center shrink-0", currentAgent?.color || "bg-muted")}>
                        <AgentIcon className="w-4 h-4 text-white" />
                      </div>
                      <div className="p-3 rounded-xl bg-muted rounded-tl-sm">
                        <div className="text-sm whitespace-pre-wrap">
                          {streamingContent}
                          <span className="inline-block w-0.5 h-4 bg-primary ml-0.5 animate-pulse align-middle" />
                        </div>
                      </div>
                    </div>
                  )}
                  {isSending && streamingContent === "" && (
                    <div className="flex gap-3">
                      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center shrink-0", currentAgent?.color || "bg-muted")}>
                        <AgentIcon className="w-4 h-4 text-white" />
                      </div>
                      <div className="p-3 rounded-xl bg-muted rounded-tl-sm flex items-center gap-2">
                        <div className="flex gap-1">
                          <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                          <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                          <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                        </div>
                        <span className="text-xs text-muted-foreground">Consulting Indian tax law...</span>
                      </div>
                    </div>
                  )}
                </>
              )}
              {error && (
                <div className="mx-auto max-w-sm bg-destructive/10 text-destructive text-sm p-3 rounded-lg text-center">
                  {error}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t bg-muted/10">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Input
                  placeholder={`Ask your ${currentAgent?.label || "CA"} a question...`}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  disabled={isSending}
                  className="flex-1 bg-background"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e as any);
                    }
                  }}
                />
                <Button type="submit" disabled={!newMessage.trim() || isSending}>
                  {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </form>
              <p className="text-[10px] text-muted-foreground/50 mt-1.5 text-center">
                AI responses are for guidance only. Always verify with a licensed CA for final decisions.
              </p>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 space-y-4">
            <Sparkles className="w-12 h-12 opacity-20" />
            <p className="font-medium">Select a conversation or start a new one</p>
            <p className="text-sm text-center max-w-xs">Get real-time expert guidance on Indian taxation, GST, accounting, and compliance from your AI CA team.</p>
          </div>
        )}
      </Card>
    </div>
  );
}

function MessageBubble({ msg, agentColor, AgentIcon }: { msg: Message; agentColor?: string; AgentIcon: any }) {
  const isUser = msg.role === "user";
  return (
    <div className={cn("flex gap-3", isUser ? "ml-auto flex-row-reverse max-w-[80%]" : "max-w-[85%]")}>
      <div className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
        isUser ? "bg-primary text-primary-foreground" : (agentColor || "bg-muted")
      )}>
        {isUser ? <UserIcon className="w-4 h-4" /> : <AgentIcon className="w-4 h-4 text-white" />}
      </div>
      <div className={cn(
        "p-3 rounded-xl",
        isUser ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-muted rounded-tl-sm"
      )}>
        <div className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</div>
        {msg.citations && msg.citations.length > 0 && (
          <div className="mt-2 pt-2 border-t border-border/20 text-xs opacity-80">
            <span className="font-semibold">References:</span>
            <ul className="list-disc list-inside pl-2 mt-1 space-y-0.5">
              {msg.citations.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>
        )}
        {!isUser && msg.confidence && (
          <div className="mt-1 text-[10px] opacity-40 text-right">
            GPT-4o · {Math.round(msg.confidence * 100)}% confident
          </div>
        )}
      </div>
    </div>
  );
}

function getExampleQuestions(agentType: string): string[] {
  const examples: Record<string, string[]> = {
    general:    ["What are my ITR filing deadlines?", "Explain Section 80C deductions", "How to reduce my tax liability?"],
    tax:        ["Calculate advance tax for ₹50L income", "Section 54 capital gains exemption?", "New vs old tax regime comparison"],
    gst:        ["GSTR-3B filing procedure?", "How to claim ITC reversal?", "E-invoice mandatory for my turnover?"],
    audit:      ["What is Form 3CD?", "CARO 2020 reporting requirements?", "How to detect round-tripping?"],
    accounting: ["Journal entry for GST liability", "Depreciation under Companies Act", "Ind AS 115 revenue recognition"],
    compliance: ["ROC annual filing deadlines", "Director KYC due date?", "MSME registration benefits"],
    advisory:   ["Pvt Ltd vs LLP comparison", "Working capital optimization tips", "Government startup funding schemes"],
  };
  return examples[agentType] || examples.general;
}
