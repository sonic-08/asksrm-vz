"use client";

import React, { useState, useEffect, useRef } from "react";
import Header from "@/components/Header";
import PromptInput from "@/components/PromptInput";
import Sidebar, { ChatThread } from "@/components/Sidebar";
import ChatView, { MessageItem, SourceItem } from "@/components/ChatView";
import Modals from "@/components/Modals";
import CommandPalette from "@/components/CommandPalette";
import Logo from "@/components/Logo";

const LEGACY_MOCK_THREAD_IDS = new Set(["thread-hostel", "thread-1", "thread-2"]);

export default function Home() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const hasHydratedThreads = useRef(false);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [backendUrl, setBackendUrl] = useState(() => {
    const envUrl = process.env.NEXT_PUBLIC_BACKEND_URL?.trim();
    if (envUrl) {
      return envUrl.replace(/\/+$/, "");
    }
    return "http://localhost:8000";
  });
  const [citationMode, setCitationMode] = useState(true);
  const [responseStyle, setResponseStyle] = useState<"concise" | "balanced" | "comprehensive">("balanced");
  const [greeting, setGreeting] = useState("Hello");

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 18) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  // Load user settings and persisted chat threads on initial mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedBackend = localStorage.getItem("asksrm_backend_url") || localStorage.getItem("srm_backend_url");
      const savedCitation = localStorage.getItem("asksrm_citation_mode") || localStorage.getItem("srm_citation_mode");
      const savedStyle = localStorage.getItem("asksrm_response_style") || localStorage.getItem("srm_response_style");
      const savedThreads = localStorage.getItem("asksrm_threads");

      if (savedBackend && (!savedBackend.includes("localhost") || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")) {
        if (!process.env.NEXT_PUBLIC_BACKEND_URL) {
          setBackendUrl(savedBackend.replace(/\/+$/, ""));
        }
      }
      if (savedCitation !== null) setCitationMode(savedCitation === "true");
      if (savedStyle) setResponseStyle(savedStyle as any);
      if (savedThreads) {
        try {
          const parsed = JSON.parse(savedThreads);
          if (Array.isArray(parsed)) {
            const realThreads = parsed.filter(
              (t: ChatThread) => t && !LEGACY_MOCK_THREAD_IDS.has(t.id)
            );
            setChatThreads(realThreads);
          }
        } catch (e) {
          console.warn("Failed to parse stored threads:", e);
        }
      }
      hasHydratedThreads.current = true;
    }
  }, []);

  // Reactively persist chat threads to localStorage
  useEffect(() => {
    if (typeof window !== "undefined" && hasHydratedThreads.current) {
      try {
        localStorage.setItem("asksrm_threads", JSON.stringify(chatThreads));
      } catch (e) {
        console.warn("Failed to persist threads:", e);
      }
    }
  }, [chatThreads]);

  // Global Keyboard Shortcuts (⌘K, ⌘N, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        handleNewChat();
      } else if (e.key === "Escape") {
        setIsCommandPaletteOpen(false);
        setActiveModal(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleToggleCitationMode = (val: boolean) => {
    setCitationMode(val);
    if (typeof window !== "undefined") {
      localStorage.setItem("asksrm_citation_mode", String(val));
    }
  };

  const handleChangeResponseStyle = (style: "concise" | "balanced" | "comprehensive") => {
    setResponseStyle(style);
    if (typeof window !== "undefined") {
      localStorage.setItem("asksrm_response_style", style);
    }
  };

  const activeThread = chatThreads.find((t) => t.id === activeThreadId);
  const currentMessages: MessageItem[] = activeThread
    ? activeThread.messages.map((m, idx) => ({
        id: `${activeThread.id}-${idx}`,
        role: m.role,
        text: m.text,
        files: m.files,
        isStreaming: (m as any).isStreaming,
        isError: (m as any).isError,
        sources: (m as any).sources,
      }))
    : [];

  const handleSubmit = async (message: string, files?: File[]) => {
    let threadId = activeThreadId;
    const existingMessages = activeThread ? activeThread.messages : [];
    const history = existingMessages
      .filter((m) => !m.isStreaming && !m.isError && m.text.trim().length > 0)
      .slice(-12)
      .map((m) => ({
        role: m.role,
        content: m.text,
      }));

    if (!threadId) {
      const title = message.length > 28 ? message.substring(0, 28) + "..." : message || "New Chat";
      const newThread: ChatThread = {
        id: `thread-${Date.now()}`,
        title,
        timestamp: "Just now",
        messages: [{ role: "user", text: message, files }],
      };
      setChatThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(newThread.id);
      threadId = newThread.id;
    } else {
      setChatThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? { ...t, messages: [...t.messages, { role: "user", text: message, files }] }
            : t
        )
      );
    }

    // Set streaming state
    setChatThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, messages: [...t.messages, { role: "assistant", text: "", isStreaming: true } as any] }
          : t
      )
    );

    const normalizedBackend = backendUrl.trim().replace(/\/+$/, "");
    const payloadBody = JSON.stringify({
      message,
      history,
      responseStyle,
    });

    // Call FastAPI Backend directly (supports SSE streaming & Cloudflare Pages static hosting)
    try {
      let response: Response | null = null;
      try {
        response = await fetch(`${normalizedBackend}/chat/stream`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payloadBody,
          signal: AbortSignal.timeout(55000),
        });
      } catch {
        response = null;
      }

      if (!response || !response.ok) {
        response = await fetch(`${normalizedBackend}/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payloadBody,
          signal: AbortSignal.timeout(55000),
        });
      }

      if (response.ok) {
        const contentType = response.headers.get("content-type") || "";

        if (contentType.includes("text/event-stream") && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let accumulatedText = "";
          let receivedSources: SourceItem[] = [];
          let buffer = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const parts = buffer.split("\n\n");
            buffer = parts.pop() || "";

            for (const part of parts) {
              const line = part.trim();
              if (!line.startsWith("data:")) continue;
              const jsonStr = line.replace(/^data:\s*/, "");
              try {
                const payload = JSON.parse(jsonStr);
                if (payload.type === "token" || payload.type === "replace") {
                  accumulatedText =
                    payload.type === "replace"
                      ? String(payload.content || "")
                      : accumulatedText + payload.content;
                  setChatThreads((prev) =>
                    prev.map((t) =>
                      t.id === threadId
                        ? {
                            ...t,
                            messages: [
                              ...t.messages.slice(0, -1),
                              {
                                role: "assistant",
                                text: accumulatedText,
                                isStreaming: true,
                              } as any,
                            ],
                          }
                        : t
                    )
                  );
                } else if (payload.type === "sources") {
                  receivedSources = (payload.sources || []).map((s: any) => ({
                    title: s.title || s.document || "University Document",
                    document: s.document || s.title || "University Document",
                    page: s.page !== undefined && s.page !== null ? (typeof s.page === "number" ? `Page ${s.page}` : String(s.page)) : undefined,
                    excerpt: s.excerpt || undefined,
                  }));
                }
              } catch (err) {
                console.warn("Error parsing SSE chunk:", err);
              }
            }
          }

          setChatThreads((prev) =>
            prev.map((t) =>
              t.id === threadId
                ? {
                    ...t,
                    messages: [
                      ...t.messages.slice(0, -1),
                      {
                        role: "assistant",
                        text: accumulatedText || "I'm sorry, but I don't currently have the required information in my available university resources to answer this question.",
                        sources: receivedSources,
                        isStreaming: false,
                      } as any,
                    ],
                  }
                : t
            )
          );
          return;
        }

        const data = await response.json();
        const rawSources = data.sources || data.citations || [];
        const formattedSources: SourceItem[] = rawSources.map((s: any) => ({
          title: s.title || s.document || "University Document",
          document: s.document || s.title || "University Document",
          page: s.page !== undefined && s.page !== null ? (typeof s.page === "number" ? `Page ${s.page}` : String(s.page)) : undefined,
          excerpt: s.excerpt || undefined,
        }));
        setChatThreads((prev) =>
          prev.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  messages: [
                    ...t.messages.slice(0, -1),
                    {
                      role: "assistant",
                      text: data.answer || "Query processed.",
                      sources: formattedSources,
                      isStreaming: false,
                    } as any,
                  ],
                }
              : t
          )
        );
        return;
      }
    } catch (e) {
      console.warn("Backend request failed:", e);
    }

    // Fallback when backend is unreachable or waking from sleep
    setTimeout(() => {
      const resp = "I'm sorry, but I don't currently have the necessary university resources or verified information to answer your question.";
      const sources: SourceItem[] = [];

      setChatThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                messages: [
                  ...t.messages.slice(0, -1),
                  { role: "assistant", text: resp, sources } as any,
                ],
              }
            : t
        )
      );
    }, 500);
  };

  const handleRetry = (msgId: string) => {
    if (!activeThread) return;
    const idxStr = msgId.replace(`${activeThread.id}-`, "");
    const targetIdx = Number.parseInt(idxStr, 10);
    const searchLimit = Number.isNaN(targetIdx) ? activeThread.messages.length - 1 : targetIdx;
    for (let i = searchLimit; i >= 0; i--) {
      const m = activeThread.messages[i];
      if (m?.role === "user") {
        handleSubmit(m.text, m.files);
        return;
      }
    }
  };

  const handleNewChat = () => setActiveThreadId(null);

  const handleDeleteThread = (id: string) => {
    setChatThreads((prev) => prev.filter((t) => t.id !== id));
    if (activeThreadId === id) setActiveThreadId(null);
  };

  const handleTogglePin = (id: string) => {
    setChatThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isPinned: !t.isPinned } : t))
    );
  };

  const handleRenameThread = (id: string, newTitle: string) => {
    setChatThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, title: newTitle } : t))
    );
  };

  const contentShift = isSidebarOpen ? "md:pl-[260px]" : "md:pl-0";
  const promptShift = isSidebarOpen ? "md:left-[260px]" : "md:left-0";

  return (
    <main className="relative h-[100dvh] w-full flex flex-col bg-[#080907] overflow-hidden font-sans">
      {/* Editorial ambient light */}
      <div className="editorial-ambient" />

      {/* Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        chatThreads={chatThreads}
        activeThreadId={activeThreadId}
        onSelectThread={(id) => setActiveThreadId(id)}
        onNewChat={handleNewChat}
        onDeleteThread={handleDeleteThread}
        onTogglePin={handleTogglePin}
        onRenameThread={handleRenameThread}
        onOpenModal={(modal) => setActiveModal(modal)}
      />

      {/* Header */}
      <Header
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onNewChat={handleNewChat}
        onOpenModal={(modal) => setActiveModal(modal)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        user={user}
        isSidebarOpen={isSidebarOpen}
        activeThreadTitle={activeThread?.title}
      />

      {/* Main Content Area */}
      <div
        className={`relative w-full flex-1 flex flex-col items-center overflow-y-auto transition-[padding-left] duration-300 ease-[cubic-bezier(0.2,0,0,1)] z-10 custom-scrollbar ${contentShift}`}
      >
        {activeThreadId ? (
          /* Active Chat View */
          <div
            key={activeThreadId}
            className="w-full flex-1 pt-16 sm:pt-18 pb-28 sm:pb-32 animate-in-gentle"
          >
            <ChatView
              key={activeThreadId}
              messages={currentMessages}
              user={user}
              onRetry={handleRetry}
              citationMode={citationMode}
              backendUrl={backendUrl}
            />
          </div>
        ) : (
          /* ===== CLEAN MINIMAL HOMEPAGE ===== */
          <div className="relative w-full flex-1 flex flex-col items-center justify-between sm:justify-center px-4 sm:px-8 pt-16 sm:pt-12 pb-4 sm:pb-10 max-w-[680px] mx-auto animate-in-gentle min-h-0">
            {/* Center Greeting & Prompt Input */}
            <div className="flex flex-col items-center text-center w-full my-auto sm:my-0 sm:mb-8">
              {/* Emblem */}
              <div className="mb-4">
                <Logo size={46} />
              </div>

              {/* Time Context */}
              <div className="text-[11.5px] font-medium text-[#D4AF37] uppercase tracking-wider font-mono-code mb-1.5">
                {greeting}, Scholar
              </div>

              {/* Primary Headline */}
              <h1 className="text-[26px] sm:text-[34px] md:text-[36px] font-semibold text-[#F4F6F2] tracking-tight mb-2 leading-tight">
                What would you like to explore today?
              </h1>

              {/* Subtitle */}
              <p className="text-[13.5px] sm:text-[14px] text-[#8E9689] max-w-md leading-relaxed mb-7 sm:mb-8">
                Ask about campus handbooks, course schedules, code, or research papers.
              </p>

              {/* Desktop Prompt Bar */}
              <div className="hidden sm:block w-full max-w-[680px]">
                <PromptInput
                  onSubmit={handleSubmit}
                  isChatActive={false}
                />
              </div>
            </div>

            {/* Mobile Prompt Bar: Bottom-docked */}
            <div className="sm:hidden w-full pt-4 pb-1">
              <PromptInput
                onSubmit={handleSubmit}
                isChatActive={false}
              />
            </div>

            {/* Quiet Bottom Status Strip */}
            <div className="hidden sm:flex items-center justify-center space-x-2.5 text-[11.5px] text-[#5C6457] select-none pt-2">
              <span>SRM University-AP</span>
              <span>·</span>
              <span>Academic Corpus 2026</span>
              <span>·</span>
              <span className="text-[#8E9689]">Verified Citations</span>
            </div>
          </div>
        )}
      </div>

      {/* Floating Bottom Prompt Bar in Active Chat View */}
      {activeThreadId && (
        <div
          className={`fixed bottom-0 right-0 py-3 px-4 bg-gradient-to-t from-[#080907] via-[#080907]/95 to-transparent z-20 flex justify-center transition-[left] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${promptShift} left-0`}
        >
          <div className="w-full max-w-3xl">
            <PromptInput
              onSubmit={handleSubmit}
              isChatActive={true}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      <Modals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        user={user}
        onSignIn={(u) => setUser(u)}
        onSignOut={() => setUser(null)}
        citationMode={citationMode}
        onToggleCitationMode={handleToggleCitationMode}
        responseStyle={responseStyle}
        onChangeResponseStyle={handleChangeResponseStyle}
      />

      {/* Command Palette (⌘K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        chatThreads={chatThreads}
        onSelectThread={(id) => setActiveThreadId(id)}
        onNewChat={handleNewChat}
        onOpenModal={(modal) => setActiveModal(modal)}
        citationMode={citationMode}
        onToggleCitationMode={handleToggleCitationMode}
      />
    </main>
  );
}
