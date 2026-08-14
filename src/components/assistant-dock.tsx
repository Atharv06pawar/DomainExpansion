import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, Trash2, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";

type Msg = {
  id?: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

const WELCOME: Msg = {
  role: "assistant",
  content: "Hi — I can find products, recommend from live stock, look up your orders or cancel one. What do you need?",
  created_at: new Date(0).toISOString(),
};

// Llama sometimes emits raw <function>…</function> text instead of a tool call.
// Strip it from what we show the user.
function stripFunctionTags(text: string): string {
  return text
    .replace(/<function[^>]*>[\s\S]*?<\/function>/gi, "")
    .replace(/```json[\s\S]*?```/g, "")
    .trim();
}

function messageTime(value: string) {
  if (value === WELCOME.created_at) return "";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function AssistantDock() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [tool, setTool] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [realtimeNotice, setRealtimeNotice] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoadingHistory(true);
    setThreadId(null);
    setMessages([WELCOME]);

    const loadHistory = async () => {
      const { data: thread } = await supabase
        .from("chat_threads")
        .select("id")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!active || !thread) {
        if (active) setLoadingHistory(false);
        return;
      }

      const { data: saved } = await supabase
        .from("chat_messages")
        .select("id, role, content, created_at")
        .eq("thread_id", thread.id)
        .order("created_at", { ascending: true })
        .limit(80);

      if (!active) return;
      setThreadId(thread.id);
      if (saved?.length) {
        setMessages(
          saved
            .filter((message) => message.role === "user" || message.role === "assistant")
            .map((message) => ({
              id: message.id,
              role: message.role as "user" | "assistant",
              content: message.content,
              created_at: message.created_at,
            })),
        );
      }
      setLoadingHistory(false);
    };

    void loadHistory().catch(() => {
      if (active) setLoadingHistory(false);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`assistant-orders-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          setRealtimeNotice("Your order status updated just now.");
          window.setTimeout(() => setRealtimeNotice(null), 5000);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, queryClient]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open, busy]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const clearChat = async () => {
    // Reset local state immediately (optimistic)
    const previousThreadId = threadId;
    setMessages([WELCOME]);
    setThreadId(null);
    setInput("");
    setTool(null);

    // Delete the thread from Supabase — messages cascade-delete via FK
    if (previousThreadId) {
      await supabase
        .from("chat_threads")
        .delete()
        .eq("id", previousThreadId);
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy || loadingHistory) return;
    const next: Msg[] = [
      ...messages,
      { role: "user", content: text, created_at: new Date().toISOString() },
    ];
    const assistantCreatedAt = new Date().toISOString();
    setMessages(next);
    setInput("");
    setBusy(true);
    setTool(null);

    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Please sign in to use the assistant.");

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ threadId, message: text }),
      });
      if (!res.ok || !res.body) throw new Error(await res.text());

      setMessages([...next, { role: "assistant", content: "", created_at: assistantCreatedAt }]);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let acc = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const evt = JSON.parse(line) as { t: string; d?: string; name?: string; id?: string };
          if (evt.t === "thread" && evt.id) {
            setThreadId(evt.id);
          } else if (evt.t === "text") {
            acc += evt.d ?? "";
            const display = stripFunctionTags(acc);
            setMessages([...next, { role: "assistant", content: display || "…", created_at: assistantCreatedAt }]);
          } else if (evt.t === "tool") {
            setTool(evt.name ?? null);
            if (evt.name === "add_to_cart") {
              queryClient.invalidateQueries({ queryKey: ["cart", user?.id] });
            }
          } else if (evt.t === "error") {
            const isToolFailed = typeof evt.d === "string" && evt.d.includes("tool_use_failed");
            if (isToolFailed) {
              // Corrupt thread — auto-reset so next message starts a clean thread
              setThreadId(null);
              acc += "\n\n_There was a hiccup — please try again._";
            } else {
              acc += `\n\n_Something went wrong: ${typeof evt.d === "string" ? evt.d : JSON.stringify(evt.d)}_`;
            }
            setMessages([...next, { role: "assistant", content: stripFunctionTags(acc) || "_There was a hiccup — please try again._", created_at: assistantCreatedAt }]);
          }
        }
      }
    } catch (err) {
      setMessages([
        ...next,
        {
          role: "assistant",
          content: err instanceof Error ? err.message : "Something went wrong.",
          created_at: assistantCreatedAt,
        },
      ]);
    } finally {
      setTool(null);
      setBusy(false);
    }
  };

  if (!user) return null;

  return (
    <>
      <button
        aria-label="Open the commerce assistant"
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[32rem] w-[min(24rem,calc(100vw-3rem))] flex-col overflow-hidden rounded-xl border border-border bg-background shadow-2xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <p className="text-sm">Domain Expansion assistant</p>
              <p className="text-xs text-muted-foreground">
                {loadingHistory ? "Loading your conversation…" : "Reads live stock and your orders"}
              </p>
            </div>
            <button
              aria-label="Clear chat"
              title="Clear chat"
              onClick={clearChat}
              disabled={busy}
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <div
                key={m.id ?? `${m.created_at}-${i}`}
                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                  m.role === "user"
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                {m.role === "assistant" ? (
                  <div className="prose prose-sm max-w-none dark:prose-invert [&_p]:my-1">
                    <ReactMarkdown>{m.content || "…"}</ReactMarkdown>
                  </div>
                ) : (
                  m.content
                )}
                {messageTime(m.created_at) && (
                  <p
                    className={`mt-1 text-[10px] ${
                      m.role === "user" ? "text-primary-foreground/70" : "text-muted-foreground"
                    }`}
                  >
                    {messageTime(m.created_at)}
                  </p>
                )}
              </div>
            ))}
            {busy && (
              <p className="text-xs text-muted-foreground">
                {tool ? `Running ${tool.replace(/_/g, " ")}…` : "Thinking…"}
              </p>
            )}
            {realtimeNotice && <p className="text-xs text-success">{realtimeNotice}</p>}
            <div ref={endRef} />
          </div>

          <div className="flex items-end gap-2 border-t border-border p-3">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Where is my last order?"
              className="max-h-24 flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              disabled={loadingHistory}
            />
            <button
              aria-label="Send message"
              onClick={send}
              disabled={busy || loadingHistory}
              className="rounded-md bg-primary p-2 text-primary-foreground disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
