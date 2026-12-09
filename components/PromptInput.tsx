"use client";

import React, { useState, useRef, useEffect } from "react";
import AttachmentMenu from "./AttachmentMenu";
import { Mic, ArrowUp, X, FileText } from "lucide-react";

interface PromptInputProps {
  onSubmit?: (message: string, files?: File[]) => void;
  isChatActive?: boolean;
}

const ROTATING_PLACEHOLDERS = [
  "Ask about hostel notices, circulars, or deadlines...",
  "Ask about B.Tech CSE coursework & prerequisites...",
  "Ask about quantum algorithms, Python, or code...",
  "Ask about semester exams and academic handbook...",
];

export const PromptInput: React.FC<PromptInputProps> = ({
  onSubmit,
  isChatActive = false,
}) => {
  const [prompt, setPrompt] = useState("");
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  // Cycle rotating placeholders when prompt is empty
  useEffect(() => {
    if (isChatActive || prompt.length > 0) return;
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_PLACEHOLDERS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [isChatActive, prompt]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = "en-US";
        recognition.onresult = (event: any) => {
          const transcript = Array.from(event.results)
            .map((result: any) => result[0].transcript)
            .join("");
          setPrompt(transcript);
        };
        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
        recognitionRef.current = recognition;
      }
    }
  }, []);

  // Auto-resize textarea smoothly without layout jumps
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [prompt]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    const trimmed = prompt.trim();
    if (!trimmed && attachedFiles.length === 0) return;
    onSubmit?.(trimmed, attachedFiles);
    setPrompt("");
    setAttachedFiles([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleFilesSelected = (files: FileList) => {
    setAttachedFiles((prev) => [...prev, ...Array.from(files)]);
  };

  const removeFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleMic = () => {
    if (!recognitionRef.current) {
      alert("Voice input (Speech Recognition) is not supported by your current browser. Please try using Google Chrome or Microsoft Edge.");
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  const hasContent = prompt.trim().length > 0 || attachedFiles.length > 0;

  const currentPlaceholder = isListening
    ? "Listening... Speak clearly"
    : isChatActive
    ? "Ask a follow-up question..."
    : ROTATING_PLACEHOLDERS[placeholderIndex];

  return (
    <div className="w-full relative z-30">
      {/* Seamless Obsidian Capsule - Consistent Geometry */}
      <div className="w-full bg-[#10130E]/90 backdrop-blur-xl border border-white/[0.08] hover:border-[#D4AF37]/35 focus-within:border-[#D4AF37]/50 focus-within:ring-2 focus-within:ring-[#D4AF37]/15 transition-colors duration-200 rounded-3xl p-2.5 sm:px-3 sm:py-2.5 shadow-2xl relative">
        {/* Attached Files Chips */}
        {attachedFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 px-1 pt-0.5 pb-2">
            {attachedFiles.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center space-x-1.5 bg-[#161B14] text-xs text-[#F4F6F2] px-2.5 py-1 rounded-full border border-white/[0.08] shadow-sm animate-in-gentle"
              >
                <FileText size={12} className="text-[#D4AF37]" />
                <span className="truncate max-w-[130px] font-medium">{file.name}</span>
                <span className="text-[10px] text-[#5C6457]">
                  ({(file.size / 1024).toFixed(0)}kb)
                </span>
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  className="text-[#9FA89B] hover:text-white ml-0.5 p-0.5"
                >
                  <X size={11} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Input Row: Natural items-end alignment with smooth height expansion */}
        <div className="flex items-end space-x-2">
          {/* Left Attachment Icon */}
          <div className="flex-shrink-0 mb-0.5">
            <AttachmentMenu onFilesSelected={handleFilesSelected} />
          </div>

          {/* Input Textarea with Rotating Placeholder */}
          <div className="flex-1 min-w-0 flex items-center py-1">
            <textarea
              ref={textareaRef}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={currentPlaceholder}
              className="w-full bg-transparent text-[14px] sm:text-[14.5px] text-[#F4F6F2] placeholder-[#5C6457] outline-none border-none resize-none min-h-[24px] max-h-[160px] leading-relaxed px-1 font-sans transition-all"
              rows={1}
              autoComplete="off"
              spellCheck="false"
            />
          </div>

          {/* Right Action Suite (Mic + Send) */}
          <div className="flex items-center space-x-1.5 flex-shrink-0 mb-0.5">
            {/* Voice Input Button */}
            <button
              type="button"
              onClick={toggleMic}
              className={`p-2 rounded-full transition-all flex items-center justify-center ${
                isListening
                  ? "bg-red-500/15 text-red-400 border border-red-500/25 px-2.5"
                  : "text-[#9FA89B] hover:text-[#F4F6F2] hover:bg-white/[0.06]"
              }`}
              title={isListening ? "Stop listening" : "Voice input"}
              aria-label="Voice input"
            >
              {isListening ? (
                <div className="flex items-center space-x-1">
                  <span className="w-1 h-3 bg-red-400 rounded-full soundwave-bar" style={{ animationDelay: "0ms" }} />
                  <span className="w-1 h-3 bg-red-400 rounded-full soundwave-bar" style={{ animationDelay: "150ms" }} />
                  <span className="w-1 h-3 bg-red-400 rounded-full soundwave-bar" style={{ animationDelay: "300ms" }} />
                </div>
              ) : (
                <Mic size={16} />
              )}
            </button>

            {/* Send Action Button */}
            <button
              type="button"
              onClick={handleSend}
              disabled={!hasContent}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 ${
                hasContent
                  ? "bg-[#D4AF37] text-black hover:bg-[#E5C358] shadow-md shadow-[#D4AF37]/25 active:scale-95 cursor-pointer"
                  : "bg-white/[0.04] text-[#5C6457] cursor-not-allowed border border-white/[0.04]"
              }`}
              title="Send message (Enter)"
              aria-label="Send message"
            >
              <ArrowUp size={15} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>

      {/* Micro Keyboard Helper Hints */}
      {!isChatActive && (
        <div className="hidden sm:flex items-center justify-center space-x-3 mt-3 text-[11px] text-[#5C6457] select-none animate-in-gentle">
          <span>
            Press <kbd className="px-1.5 py-0.5 rounded bg-[#121610] border border-white/[0.08] text-[#8E9689] font-mono-code text-[10px]">↵</kbd> to send
          </span>
          <span>·</span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded bg-[#121610] border border-white/[0.08] text-[#8E9689] font-mono-code text-[10px]">Shift</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-[#121610] border border-white/[0.08] text-[#8E9689] font-mono-code text-[10px]">↵</kbd> new line
          </span>
          <span>·</span>
          <span>
            Attach files with <kbd className="px-1.5 py-0.5 rounded bg-[#121610] border border-white/[0.08] text-[#8E9689] font-mono-code text-[10px]">+</kbd>
          </span>
        </div>
      )}
    </div>
  );
};

export default PromptInput;
