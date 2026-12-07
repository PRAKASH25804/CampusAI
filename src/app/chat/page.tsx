"use client";

import React, { useEffect, useState, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { TextStreamChatTransport } from "ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  MessageSquare,
  Send,
  Plus,
  Trash2,
  Sparkles,
  User,
  Bot,
  ArrowLeft,
  ChevronLeft,
} from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { isAndroidApp, triggerHaptic } from "@/lib/android-bridge";

interface ChatSessionInfo {
  id: string;
  title: string;
  updatedAt: string;
}

// Polished Markdown Renderer supporting Tables, Links, and Code blocks
function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="space-y-3 text-zinc-300 leading-relaxed text-sm max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => <h1 className="text-xl font-bold text-white mt-4 mb-2" {...props} />,
          h2: ({ node, ...props }) => <h2 className="text-lg font-semibold text-white mt-3 mb-2" {...props} />,
          h3: ({ node, ...props }) => <h3 className="text-base font-semibold text-white mt-2 mb-1" {...props} />,
          ul: ({ node, ...props }) => <ul className="list-disc list-inside pl-4 space-y-1 my-2" {...props} />,
          ol: ({ node, ...props }) => <ol className="list-decimal list-inside pl-4 space-y-1 my-2" {...props} />,
          li: ({ node, ...props }) => <li className="text-zinc-300" {...props} />,
          p: ({ node, ...props }) => <p className="mb-2 text-zinc-300" {...props} />,
          a: ({ node, ...props }) => <a className="text-violet-400 hover:text-violet-300 underline" target="_blank" rel="noopener noreferrer" {...props} />,
          code: ({ node, className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || "");
            const isInline = !match;
            if (isInline) {
              return (
                <code className="bg-white/10 px-1 py-0.5 rounded text-xs text-pink-400 font-mono" {...props}>
                  {children}
                </code>
              );
            }
            const language = match[1];
            const code = String(children).replace(/\n$/, "");
            return (
              <div className="rounded-xl border border-white/10 bg-zinc-950/80 overflow-hidden my-4">
                <div className="px-4 py-2 border-b border-white/5 bg-zinc-900/60 flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-mono uppercase">{language}</span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("light");
                      navigator.clipboard.writeText(code);
                    }}
                    className="hover:text-white transition active:scale-95"
                  >
                    Copy
                  </button>
                </div>
                <pre className="p-4 overflow-x-auto text-xs font-mono text-zinc-200">
                  <code>{code}</code>
                </pre>
              </div>
            );
          },
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-4 rounded-xl border border-white/10 bg-zinc-950/40">
              <table className="min-w-full divide-y divide-white/5 text-xs text-zinc-300" {...props} />
            </div>
          ),
          thead: ({ node, ...props }) => <thead className="bg-zinc-900/50" {...props} />,
          tbody: ({ node, ...props }) => <tbody className="divide-y divide-white/5" {...props} />,
          tr: ({ node, ...props }) => <tr className="hover:bg-white/2 transition-colors" {...props} />,
          th: ({ node, ...props }) => <th className="px-4 py-3 text-left font-semibold text-white tracking-wider" {...props} />,
          td: ({ node, ...props }) => <td className="px-4 py-3" {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

// Helper to safely extract text from UIMessage formats
function getMessageText(message: any): string {
  if (typeof message.content === "string") return message.content;
  if (message.parts && Array.isArray(message.parts)) {
    return message.parts
      .filter((part: any) => part.type === "text")
      .map((part: any) => part.text)
      .join("\n");
  }
  return "";
}

function ChatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const [sessions, setSessions] = useState<ChatSessionInfo[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>("");
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [isApk, setIsApk] = useState(false);

  useEffect(() => {
    setIsApk(isAndroidApp());
  }, []);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  const paramSessionId = searchParams.get("session");

  // Load chat session history list
  const loadSessions = async () => {
    try {
      const response = await fetch("/api/chat");
      if (response.ok) {
        const data = await response.json();
        setSessions(data);
      }
    } catch (err) {
      console.error("Error loading chat sessions:", err);
    } finally {
      setIsHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const [input, setInput] = useState("");
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement> | React.ChangeEvent<HTMLTextAreaElement> | { target: { value: string } }) => {
    setInput(e.target.value);
  };

  // Vercel AI SDK useChat configuration
  const {
    messages,
    setMessages,
    sendMessage,
    status,
    error,
  } = useChat({
    id: currentSessionId,
    transport: new TextStreamChatTransport({
      api: "/api/chat",
      body: {
        sessionId: currentSessionId,
      },
    }),
    onFinish: () => {
      triggerHaptic("success");
      // Reload sessions list to update the title or updatedAt timestamp
      loadSessions();
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  // Handle URL parameter sync
  useEffect(() => {
    if (paramSessionId) {
      setCurrentSessionId(paramSessionId);
      
      // Only fetch messages if the session exists in history,
      // or during initial load to prevent race conditions when starting new chats.
      const sessionExists = sessions.some((s) => s.id === paramSessionId);
      if (isHistoryLoading || sessionExists) {
        fetchSessionMessages(paramSessionId);
      }
    } else {
      // Start a fresh state
      const newId = Math.random().toString(36).substring(2, 15);
      setCurrentSessionId(newId);
      setMessages([]);
    }
  }, [paramSessionId, sessions, isHistoryLoading]);

  // Load messages for a specific session
  const fetchSessionMessages = async (id: string) => {
    try {
      const response = await fetch(`/api/chat?sessionId=${id}`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages || []);
      } else {
        // If not found, start new
        const newId = Math.random().toString(36).substring(2, 15);
        setCurrentSessionId(newId);
        setMessages([]);
        router.push("/chat");
      }
    } catch (err) {
      console.error("Error fetching session messages:", err);
    }
  };

  // Scroll to bottom on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleStartNewChat = () => {
    const newId = Math.random().toString(36).substring(2, 15);
    setCurrentSessionId(newId);
    setMessages([]);
    router.push("/chat");
  };

  const handleDeleteSession = async (idToDelete: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (!confirm("Are you sure you want to delete this chat session?")) return;

    try {
      const response = await fetch(`/api/chat?sessionId=${idToDelete}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast("Conversation deleted.", "success");
        setSessions((prev) => prev.filter((s) => s.id !== idToDelete));
        if (currentSessionId === idToDelete) {
          handleStartNewChat();
        }
      } else {
        toast("Failed to delete chat.", "error");
      }
    } catch (err) {
      console.error(err);
      toast("Error deleting chat.", "error");
    }
  };

  const handleSendMessage = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim()) return;

    triggerHaptic("medium");

    // If it's a new session, push the query parameter to lock it in URL
    if (!paramSessionId) {
      router.push(`/chat?session=${currentSessionId}`);
    }

    sendMessage({ text: input });
    setInput("");
  };

  return (
    <Sidebar>
      <div
        className={`flex ${
          isApk ? "h-[calc(100dvh-11.5rem)]" : "h-[calc(100vh-8rem)] md:h-[calc(100vh-6rem)]"
        } border border-white/5 rounded-2xl overflow-hidden bg-zinc-900/10 backdrop-blur-md`}
      >
        {/* Chat History Sidebar (Left) */}
        <div className="hidden lg:flex flex-col w-72 border-r border-white/5 bg-zinc-950/40 p-4 shrink-0 justify-between">
          <div className="space-y-4">
            <Button
              onClick={handleStartNewChat}
              className="w-full justify-start space-x-2 rounded-xl"
              variant="outline"
            >
              <Plus className="h-4 w-4" />
              <span>New Conversation</span>
            </Button>
            
            <div className="space-y-1 overflow-y-auto max-h-[calc(100vh-18rem)] pr-1">
              <span className="text-xxs font-bold text-zinc-500 uppercase tracking-wider pl-2">Recent Chats</span>
              {isHistoryLoading ? (
                <div className="space-y-2 p-2">
                  <div className="h-8 bg-zinc-800 animate-pulse rounded-lg" />
                  <div className="h-8 bg-zinc-800 animate-pulse rounded-lg" />
                </div>
              ) : sessions.length > 0 ? (
                sessions.map((s) => {
                  const isActive = currentSessionId === s.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => router.push(`/chat?session=${s.id}`)}
                      className={`group flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer text-sm font-medium transition ${
                        isActive
                          ? "bg-violet-600/15 text-violet-400 border border-violet-500/20"
                          : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <MessageSquare className="h-4 w-4 shrink-0" />
                        <span className="truncate">{s.title || "Untitled Conversation"}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSession(s.id, e)}
                        className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 p-0.5 rounded transition shrink-0"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-zinc-500 text-xs">
                  No conversations yet.
                </div>
              )}
            </div>
          </div>
          
          <div className="text-xxs text-zinc-500 text-center border-t border-white/5 pt-4">
            Messages are securely saved to DynamoDB.
          </div>
        </div>

        {/* Chat Work Area (Right) */}
        <div className="flex-1 flex flex-col justify-between bg-zinc-900/10">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-zinc-950/20">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
                <Sparkles className="h-5 w-5 animate-pulse" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">CampusAI Assistant</h2>
                <p className="text-xxs text-zinc-400">Powered by Gemini 3.5 Flash</p>
              </div>
            </div>
            {paramSessionId && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleStartNewChat}
                className="lg:hidden text-xs rounded-xl"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                New Chat
              </Button>
            )}
          </div>

          {/* Messages Output */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col justify-center items-center text-center space-y-4 max-w-md mx-auto">
                <div className="h-14 w-14 rounded-2xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
                  <Bot className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-white">Ask Gemini Anything</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Struggling with a coding issue? Need a complex algorithm explained, or advice on tailoring resume criteria? I'm here to help.
                </p>
                <div className="grid grid-cols-2 gap-2 w-full pt-4">
                  <button
                    onClick={() => handleInputChange({ target: { value: "Explain the difference between SQL and NoSQL databases." } } as any)}
                    className="p-3 text-xxs text-zinc-400 border border-white/5 bg-zinc-950/30 hover:bg-zinc-950/60 rounded-xl text-left hover:border-white/10"
                  >
                    "Explain SQL vs NoSQL differences..."
                  </button>
                  <button
                    onClick={() => handleInputChange({ target: { value: "Can you provide a code sample for a binary search tree in TypeScript?" } } as any)}
                    className="p-3 text-xxs text-zinc-400 border border-white/5 bg-zinc-950/30 hover:bg-zinc-950/60 rounded-xl text-left hover:border-white/10"
                  >
                    "TS code for a binary search tree..."
                  </button>
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const isAssistant = m.role === "assistant";
                return (
                  <div
                    key={m.id}
                    className={`flex items-start space-x-3.5 ${
                      isAssistant ? "justify-start" : "justify-end"
                    }`}
                  >
                    {isAssistant && (
                      <div className="h-8 w-8 rounded-lg bg-violet-600/20 border border-violet-500/20 flex items-center justify-center text-violet-400 shrink-0">
                        <Bot className="h-5 w-5" />
                      </div>
                    )}
                    
                    <div
                      className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 shadow-md ${
                        isAssistant
                          ? "bg-zinc-900/50 border border-white/5 text-zinc-200"
                          : "bg-gradient-to-r from-violet-600 to-indigo-600 text-white"
                      }`}
                    >
                      {isAssistant ? (
                        <MarkdownRenderer content={getMessageText(m)} />
                      ) : (
                        <p className="text-sm whitespace-pre-wrap">{getMessageText(m)}</p>
                      )}
                    </div>

                    {!isAssistant && (
                      <div className="h-8 w-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 shrink-0">
                        <User className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {isLoading && messages.length > 0 && messages[messages.length - 1].role === "user" && (
              <div className="flex items-start space-x-3.5">
                <div className="h-8 w-8 rounded-lg bg-violet-600/20 border border-violet-500/20 flex items-center justify-center text-violet-400 shrink-0">
                  <Bot className="h-5 w-5" />
                </div>
                <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-4 flex items-center space-x-1.5">
                  <div className="h-2 w-2 bg-violet-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <div className="h-2 w-2 bg-violet-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <div className="h-2 w-2 bg-violet-400 rounded-full animate-bounce" />
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start space-x-3.5">
                <div className="h-8 w-8 rounded-lg bg-red-600/20 border border-red-500/20 flex items-center justify-center text-red-400 shrink-0">
                  <Bot className="h-5 w-5" />
                </div>
                <div className="bg-red-950/20 border border-red-500/10 rounded-2xl p-4 text-sm text-red-200 max-w-[85%] space-y-2">
                  <p className="font-semibold">Gemini Service Unavailable</p>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    The Gemini server is experiencing high demand (503). You can try resending, or continue testing the other core modules (Resume Analyzer, Interview Prep, Study Planner) which have built-in mock fallbacks.
                  </p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      if (messages.length > 0) {
                        const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
                        if (lastUserMsg) {
                          const textStr = getMessageText(lastUserMsg);
                          sendMessage({ text: textStr });
                        }
                      }
                    }}
                    className="border-red-500/20 text-red-400 hover:bg-red-500/10 text-xs py-1 h-7"
                  >
                    Retry Last Message
                  </Button>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Form Input */}
          <form onSubmit={handleSendMessage} className="p-4 border-t border-white/5 bg-zinc-950/20">
            <div className="flex space-x-2">
              <Input
                placeholder="Ask CampusAI a question..."
                value={input}
                onChange={handleInputChange}
                className="bg-zinc-950/40 rounded-xl"
                disabled={isLoading}
              />
              <Button type="submit" size="icon" className="shrink-0 rounded-xl" disabled={isLoading || !input.trim()}>
                <Send className="h-4.5 w-4.5" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Sidebar>
  );
}

export default function ChatPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-500">Loading Assistant...</div>}>
      <ChatContent />
    </React.Suspense>
  );
}
