"use client";

import React, { useState, useEffect } from "react";
import Logo from "./Logo";
import {
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  VolumeX,
  FileText,
  User,
  Sparkles,
  BookOpen,
  AlertCircle,
  RotateCcw,
  ExternalLink,
  Download,
  Square,
  X,
} from "lucide-react";

export interface SourceItem {
  title?: string;
  document?: string;
  page?: string;
  url?: string;
  excerpt?: string;
  date?: string;
}

export interface MessageItem {
  id: string;
  role: "user" | "assistant";
  text: string;
  files?: File[];
  isStreaming?: boolean;
  isError?: boolean;
  modelName?: string;
  sources?: SourceItem[];
  onRetry?: () => void;
}

interface ChatViewProps {
  messages: MessageItem[];
  user: { name: string; email: string } | null;
  onRetry?: (msgId: string) => void;
  citationMode?: boolean;
  backendUrl?: string;
}

const THINKING_STEPS = [
  "Thinking...",
  "Searching resources...",
  "Finding relevant information...",
  "Generating your answer...",
];

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  user,
  onRetry,
  citationMode = true,
  backendUrl,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [likes, setLikes] = useState<Record<string, "up" | "down" | null>>({});
  const [thinkingStepIdx, setThinkingStepIdx] = useState(0);
  const [inspectSource, setInspectSource] = useState<SourceItem | null>(null);
  const [exportCopied, setExportCopied] = useState(false);

  // Rotate thinking stage messages smoothly
  useEffect(() => {
    const hasStreaming = messages.some((m) => m.isStreaming);
    if (!hasStreaming) return;

    const interval = setInterval(() => {
      setThinkingStepIdx((prev) => (prev + 1) % THINKING_STEPS.length);
    }, 1500);

    return () => clearInterval(interval);
  }, [messages]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyCode = (key: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeKey(key);
    setTimeout(() => setCopiedCodeKey(null), 2000);
  };

  const handleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      window.speechSynthesis?.cancel();
      setSpeakingId(null);
      return;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const cleanText = text
        .replace(/```[\s\S]*?```/g, "Code block omitted.")
        .replace(/[#*`_]/g, "");
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.0;
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      window.speechSynthesis.speak(utterance);
      setSpeakingId(id);
    }
  };

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel();
    setSpeakingId(null);
  };

  const toggleLike = (id: string, type: "up" | "down") => {
    setLikes((prev) => ({ ...prev, [id]: prev[id] === type ? null : type }));
  };

  const handleExportTranscript = () => {
    if (messages.length === 0) return;

    let mdContent = `# AskSRM Academic Consultation Transcript\n**Date:** ${new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })}\n\n---\n\n`;

    messages.forEach((m) => {
      const speaker = m.role === "user" ? "### 👤 Student Query" : "### 🏛️ AskSRM Assistant";
      mdContent += `${speaker}\n\n${m.text}\n\n`;
      if (m.sources && m.sources.length > 0) {
        mdContent += `**Verified Citations:**\n`;
        m.sources.forEach((s) => {
          mdContent += `- ${s.title}${s.page ? ` (${s.page})` : ""}\n`;
        });
        mdContent += `\n`;
      }
      mdContent += `---\n\n`;
    });

    // Copy & Download
    navigator.clipboard.writeText(mdContent);
    setExportCopied(true);
    setTimeout(() => setExportCopied(false), 2000);

    const blob = new Blob([mdContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `srm-ai-transcript-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderInlineText = (text: string) => {
    const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
    const parts = text.split(regex);

    return parts.map((part, i) => {
      if (!part) return null;
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-[#F4F6F2]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={i}
            className="px-1.5 py-0.5 rounded bg-[#161B14] text-[#D4AF37] font-mono-code text-[12px] border border-white/[0.06]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith("*") && part.endsWith("*")) {
        return (
          <em key={i} className="italic text-[#9FA89B]">
            {part.slice(1, -1)}
          </em>
        );
      }
      return part;
    });
  };

  const renderFormattedText = (rawText: string) => {
    const codeBlockRegex = /```([a-z]*)\n([\s\S]*?)```/g;
    const segments: Array<{ type: "code" | "text"; content: string; lang?: string }> = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(rawText)) !== null) {
      if (match.index > lastIndex) {
        segments.push({ type: "text", content: rawText.substring(lastIndex, match.index) });
      }
      segments.push({ type: "code", lang: match[1] || "code", content: match[2] });
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < rawText.length) {
      segments.push({ type: "text", content: rawText.substring(lastIndex) });
    }

    return (
      <div className="space-y-3.5 text-[14.5px] sm:text-[15px] leading-[1.75] text-[#F4F6F2]/90 w-full min-w-0">
        {segments.map((seg, sIdx) => {
          if (seg.type === "code") {
            const isCopied = copiedCodeKey === `code-${sIdx}`;
            return (
              <div
                key={sIdx}
                className="my-3.5 rounded-xl bg-[#090B08] border border-white/[0.08] overflow-hidden font-mono-code text-xs shadow-xl w-full"
              >
                <div className="flex items-center justify-between px-4 py-2 bg-[#121610] border-b border-white/[0.05] text-[#9FA89B]">
                  <span className="uppercase text-[11px] font-semibold tracking-wider text-[#D4AF37]">
                    {seg.lang}
                  </span>
                  <button
                    onClick={() => handleCopyCode(`code-${sIdx}`, seg.content)}
                    className={`flex items-center space-x-1.5 text-[11px] font-medium py-1 px-2.5 rounded-lg transition-all focus:outline-none ${
                      isCopied
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        : "bg-white/[0.04] text-[#9FA89B] hover:text-[#F4F6F2] hover:bg-white/[0.08]"
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy code</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 sm:p-4.5 overflow-x-auto text-[#E2E8F0] leading-relaxed custom-scrollbar text-[12.5px] sm:text-[13px]">
                  <code>{seg.content}</code>
                </pre>
              </div>
            );
          }

          const lines = seg.content.split("\n");
          return (
            <div key={sIdx} className="space-y-2.5">
              {lines.map((line, lIdx) => {
                const trimmed = line.trim();
                if (!trimmed) return null;

                if (trimmed.startsWith("### ")) {
                  return (
                    <h3
                      key={lIdx}
                      className="text-[17px] sm:text-[18.5px] font-semibold text-[#F4F6F2] pt-2 pb-0.5 tracking-tight"
                    >
                      {trimmed.slice(4)}
                    </h3>
                  );
                }

                if (trimmed.startsWith("#### ")) {
                  return (
                    <h4
                      key={lIdx}
                      className="text-[13.5px] sm:text-[14px] font-semibold text-[#D4AF37] tracking-wide pt-1.5 pb-0.5 font-sans"
                    >
                      {trimmed.slice(5)}
                    </h4>
                  );
                }

                if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                  return (
                    <div key={lIdx} className="flex items-start space-x-2.5 pl-1 text-[14px] sm:text-[14.5px]">
                      <span className="text-[#D4AF37] mt-1.5 leading-none text-base">•</span>
                      <span className="flex-1 leading-relaxed">{renderInlineText(trimmed.slice(2))}</span>
                    </div>
                  );
                }

                if (/^\d+\.\s/.test(trimmed)) {
                  const numMatch = trimmed.match(/^(\d+\.)\s(.*)$/);
                  if (numMatch) {
                    return (
                      <div key={lIdx} className="flex items-start space-x-2 pl-1 text-[14px] sm:text-[14.5px]">
                        <span className="text-[#D4AF37] font-semibold text-xs mt-0.5 min-w-[18px]">
                          {numMatch[1]}
                        </span>
                        <span className="flex-1 leading-relaxed">{renderInlineText(numMatch[2])}</span>
                      </div>
                    );
                  }
                }

                return (
                  <p key={lIdx} className="text-[14px] sm:text-[14.5px] leading-relaxed">
                    {renderInlineText(line)}
                  </p>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8 select-text">
      {/* Top Transcript Actions Bar */}
      {messages.length > 1 && (
        <div className="flex items-center justify-end pb-3 border-b border-white/[0.05] text-xs">
          <button
            onClick={handleExportTranscript}
            className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              exportCopied
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "bg-white/[0.04] hover:bg-white/[0.08] text-[#9FA89B] hover:text-[#F4F6F2] border border-white/[0.06]"
            }`}
            title="Download formatted academic transcript"
          >
            {exportCopied ? (
              <>
                <Check size={12} className="text-emerald-400" />
                <span>Transcript Copied & Downloaded!</span>
              </>
            ) : (
              <>
                <Download size={12} />
                <span>Export Notes (.md)</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Messages Stream */}
      {messages.map((msg, msgIdx) => {
        const isUser = msg.role === "user";
        const isSpeakingThis = speakingId === msg.id;

        return (
          <div
            key={msg.id || msgIdx}
            className="w-full"
          >
            <div
              className={`flex items-start gap-3 sm:gap-3.5 w-full justify-start`}
            >
              {/* Avatar */}
              {isUser ? (
                <div className="w-7 h-7 rounded-full bg-[#121610] text-[#D4AF37] border border-white/[0.1] shadow-sm flex items-center justify-center text-[11.5px] font-medium flex-shrink-0 mt-0.5 group">
                  {user ? (
                    user.name.charAt(0).toUpperCase()
                  ) : (
                    <User size={13} strokeWidth={1.75} className="text-[#D4AF37]/90" />
                  )}
                </div>
              ) : (
                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Logo size={26} />
                </div>
              )}

              {/* Message Content Container */}
              <div
                className={`flex flex-col min-w-0 flex-1 max-w-[calc(100%-36px)]`}
              >
                {isUser ? (
                  /* User Bubble */
                  <div className="bg-[#141812] text-[#F4F6F2] px-4 py-2.5 sm:py-3 rounded-2xl rounded-tl-md text-[14px] sm:text-[14.5px] leading-relaxed border border-white/[0.08] shadow-sm break-words w-fit">
                    {msg.files && msg.files.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {msg.files.map((file, i) => (
                          <div
                            key={i}
                            className="flex items-center space-x-1 bg-[#0E110D] px-2.5 py-1 rounded-full text-xs border border-white/[0.06]"
                          >
                            <FileText size={11} className="text-[#D4AF37]" />
                            <span className="truncate max-w-[140px]">{file.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                ) : (
                  /* Assistant Bubble */
                  <div className="space-y-3 w-full min-w-0">
                    {/* Error State */}
                    {msg.isError ? (
                      <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300 flex items-start space-x-3">
                        <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 space-y-2">
                          <p className="font-medium text-red-200">{msg.text}</p>
                          <p className="text-[11px] text-red-300/80">
                            Please check your network connection or verify the server configuration.
                          </p>
                          {onRetry && (
                            <button
                              onClick={() => onRetry(msg.id)}
                              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 font-medium transition-colors"
                            >
                              <RotateCcw size={12} />
                              <span>Retry Question</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ) : msg.isStreaming && !msg.text ? (
                      /* Animated Thinking Progress Sentences */
                      <div className="inline-flex items-center space-x-3 px-4 py-2.5 rounded-2xl bg-[#161B14] border border-white/[0.08] shadow-lg animate-in-gentle">
                        <div className="relative flex items-center justify-center w-5 h-5 flex-shrink-0">
                          <Sparkles size={15} className="text-[#D4AF37] animate-pulse" />
                          <span className="absolute inset-0 rounded-full bg-[#D4AF37]/20 animate-ping opacity-30" />
                        </div>
                        <div
                          key={thinkingStepIdx}
                          className="text-xs sm:text-[13.5px] font-medium text-[#F4F6F2] tracking-wide animate-in-gentle min-w-[170px]"
                        >
                          <span className="animate-text-shimmer font-medium">
                            {THINKING_STEPS[thinkingStepIdx]}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1.5 pl-1.5 border-l border-white/[0.08]">
                          {THINKING_STEPS.map((_, idx) => (
                            <span
                              key={idx}
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                idx === thinkingStepIdx
                                  ? "w-3.5 bg-[#D4AF37]"
                                  : idx < thinkingStepIdx
                                  ? "w-1.5 bg-[#D4AF37]/50"
                                  : "w-1.5 bg-white/10"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Rendered Answer Text */}
                        <div className="w-full min-w-0">
                          {renderFormattedText(msg.text)}
                          {msg.isStreaming && (
                            <span className="inline-block w-1.5 h-4 ml-1 bg-[#D4AF37] animate-pulse align-middle rounded-sm" />
                          )}
                        </div>

                        {/* ===== SOURCES / CITATION DISPLAY (CLICKABLE) ===== */}
                        {citationMode && msg.sources && msg.sources.length > 0 && (
                          <div className="mt-3 pt-2.5 border-t border-white/[0.05] space-y-2">
                            <div className="flex items-center space-x-1.5 text-[11px] font-medium text-[#8E9689]">
                              <BookOpen size={12} className="text-[#D4AF37]" />
                              <span>Sources & References (Click to preview)</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.sources.map((src, sIdx) => (
                                <button
                                  key={sIdx}
                                  onClick={() => setInspectSource(src)}
                                  className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#121610] hover:bg-[#181D14] border border-white/[0.07] hover:border-[#D4AF37]/35 text-xs text-[#F4F6F2] transition-all group shadow-sm active:scale-95 text-left focus:outline-none"
                                >
                                  <FileText size={11} className="text-[#D4AF37] flex-shrink-0" />
                                  <span className="font-medium text-[12px] group-hover:text-[#D4AF37] transition-colors">
                                    {src.title || src.document || "University Document"}
                                  </span>
                                  {src.page && (
                                    <span className="text-[#8E9689] text-[11px]">
                                      • {src.page}
                                    </span>
                                  )}
                                  <ExternalLink size={10} className="text-[#5C6457] group-hover:text-[#D4AF37] ml-0.5 transition-colors" />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Action Toolbar */}
                        <div className="flex items-center space-x-1 pt-1.5 text-[#5C6457]">
                          <button
                            onClick={() => handleCopy(msg.id, msg.text)}
                            className={`p-1.5 rounded-lg transition-all flex items-center space-x-1 ${
                              copiedId === msg.id
                                ? "text-emerald-400 bg-emerald-500/15 border border-emerald-500/30"
                                : "hover:text-[#F4F6F2] hover:bg-white/[0.04]"
                            }`}
                            title="Copy answer"
                            aria-label="Copy answer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check size={13} className="text-emerald-400" />
                                <span className="text-[11px] font-medium text-emerald-400 px-0.5">Copied</span>
                              </>
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                          <button
                            onClick={() => toggleLike(msg.id, "up")}
                            className={`p-1.5 rounded-lg hover:bg-white/[0.04] transition-colors ${
                              likes[msg.id] === "up" ? "text-[#D4AF37]" : "hover:text-[#F4F6F2]"
                            }`}
                            title="Helpful"
                            aria-label="Helpful"
                          >
                            <ThumbsUp size={13} />
                          </button>
                          <button
                            onClick={() => toggleLike(msg.id, "down")}
                            className={`p-1.5 rounded-lg hover:bg-white/[0.04] transition-colors ${
                              likes[msg.id] === "down" ? "text-red-400" : "hover:text-[#F4F6F2]"
                            }`}
                            title="Not helpful"
                            aria-label="Not helpful"
                          >
                            <ThumbsDown size={13} />
                          </button>
                          <button
                            onClick={() => handleSpeak(msg.id, msg.text)}
                            className={`p-1.5 rounded-lg hover:bg-white/[0.04] transition-colors ${
                              isSpeakingThis ? "text-[#D4AF37]" : "hover:text-[#F4F6F2]"
                            }`}
                            title={isSpeakingThis ? "Stop voice" : "Read aloud"}
                            aria-label="Read aloud"
                          >
                            {isSpeakingThis ? <VolumeX size={13} /> : <Volume2 size={13} />}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Feature 4: Floating Audio Equalizer Player */}
      {speakingId && (
        <div className="fixed bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-40 animate-in-gentle select-none max-w-[92vw]">
          <div className="flex items-center space-x-3 px-4 py-2 rounded-full bg-[#121610]/95 backdrop-blur-xl border border-[#D4AF37]/35 shadow-2xl">
            <div className="flex items-center space-x-1">
              <span className="w-1 h-3.5 bg-[#D4AF37] rounded-full soundwave-bar" style={{ animationDelay: "0ms" }} />
              <span className="w-1 h-3.5 bg-[#D4AF37] rounded-full soundwave-bar" style={{ animationDelay: "150ms" }} />
              <span className="w-1 h-3.5 bg-[#D4AF37] rounded-full soundwave-bar" style={{ animationDelay: "300ms" }} />
            </div>
            <span className="text-xs font-medium text-[#F4F6F2] truncate">
              Reading response aloud...
            </span>
            <button
              onClick={stopSpeaking}
              className="p-1 rounded-full text-[#9FA89B] hover:text-white hover:bg-white/[0.08] transition-colors flex-shrink-0"
              title="Stop voice"
            >
              <Square size={12} className="fill-current text-[#D4AF37]" />
            </button>
          </div>
        </div>
      )}

      {/* Feature 1: Interactive Document Citation Preview Modal */}
      {inspectSource && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in-gentle"
          onClick={() => setInspectSource(null)}
        >
          <div
            className="w-full max-w-4xl bg-[#0D100C]/95 backdrop-blur-2xl border border-white/[0.08] rounded-3xl shadow-2xl p-4 sm:p-6 relative overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setInspectSource(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-[#5C6457] hover:text-[#F4F6F2] hover:bg-white/[0.06] transition-colors z-10"
            >
              <X size={16} />
            </button>

            <div className="flex items-center space-x-2 text-[11px] font-medium text-[#D4AF37] uppercase tracking-wider mb-2">
              <BookOpen size={13} />
              <span>Verified University Document</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pr-8">
              <div>
                <h3 className="text-lg font-semibold text-[#F4F6F2]">
                  {inspectSource.title || inspectSource.document || "University Document"}
                </h3>
                {inspectSource.document && inspectSource.document !== inspectSource.title && (
                  <div className="text-xs text-[#8E9689] font-mono-code mt-0.5">
                    File: {inspectSource.document}
                  </div>
                )}
              </div>
              {inspectSource.page && (
                <span className="px-3 py-1 rounded-full text-xs font-mono-code bg-[#141912] text-[#D4AF37] border border-[#D4AF37]/30">
                  {typeof inspectSource.page === "number" ? `Page ${inspectSource.page}` : inspectSource.page}
                </span>
              )}
            </div>

            {/* Embedded Live PDF Viewer */}
            <div className="w-full flex-1 min-h-[480px] rounded-2xl overflow-hidden border border-white/[0.1] bg-[#121610] relative mb-4">
              {inspectSource.document ? (
                <iframe
                  src={`${(backendUrl || process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "")}/documents/${encodeURIComponent(inspectSource.document)}#page=${
                    typeof inspectSource.page === "string" ? inspectSource.page.replace(/\D+/g, "") || "1" : inspectSource.page || 1
                  }`}
                  className="w-full h-full border-none min-h-[480px]"
                  title={inspectSource.title || "PDF Document"}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-sm text-[#8E9689]">
                  Document preview unavailable.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-[#8E9689]">
              {inspectSource.document ? (
                <a
                  href={`${(backendUrl || process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "")}/documents/${encodeURIComponent(inspectSource.document)}#page=${
                    typeof inspectSource.page === "string" ? inspectSource.page.replace(/\D+/g, "") || "1" : inspectSource.page || 1
                  }`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1.5 text-[#D4AF37] hover:underline font-medium"
                >
                  <span>Open Full PDF in New Tab</span>
                  <ExternalLink size={12} />
                </a>
              ) : (
                <div />
              )}
              <button
                onClick={() => setInspectSource(null)}
                className="px-5 py-2 rounded-xl bg-[#D4AF37] text-black font-medium hover:bg-[#E5C358] transition-colors font-sans"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatView;
