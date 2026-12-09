"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  Plus,
  Sliders,
  HelpCircle,
  BookOpen,
  X,
  MessageSquare,
  ArrowRight,
} from "lucide-react";
import { ChatThread } from "./Sidebar";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  chatThreads: ChatThread[];
  onSelectThread: (id: string) => void;
  onNewChat: () => void;
  onOpenModal: (modal: string) => void;
  citationMode: boolean;
  onToggleCitationMode: (val: boolean) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  chatThreads,
  onSelectThread,
  onNewChat,
  onOpenModal,
  citationMode,
  onToggleCitationMode,
}) => {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (isOpen) setQuery("");
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredThreads = chatThreads.filter((t) =>
    t.title.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/80 backdrop-blur-md animate-in-gentle"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#0E120D]/95 backdrop-blur-2xl border border-white/[0.09] rounded-3xl shadow-2xl overflow-hidden select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-white/[0.06] space-x-3">
          <Search size={16} className="text-[#D4AF37] flex-shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search recent chats..."
            autoFocus
            className="w-full bg-transparent text-sm text-[#F4F6F2] placeholder-[#5C6457] outline-none font-sans"
          />
          <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[10px] text-[#8E9689] font-mono-code">
            ESC
          </kbd>
        </div>

        {/* Action List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1 custom-scrollbar text-xs">
          {/* Quick Actions */}
          <div className="px-3 py-1 text-[10px] uppercase font-medium text-[#5C6457] tracking-wider">
            Quick Actions
          </div>

          <button
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left hover:bg-white/[0.05] text-[#F4F6F2] transition-colors group"
          >
            <div className="flex items-center space-x-2.5">
              <Plus size={14} className="text-[#D4AF37]" />
              <span>Start New Conversation</span>
            </div>
            <kbd className="text-[10px] text-[#5C6457] font-mono-code">⌘N</kbd>
          </button>

          <button
            onClick={() => {
              onToggleCitationMode(!citationMode);
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left hover:bg-white/[0.05] text-[#F4F6F2] transition-colors group"
          >
            <div className="flex items-center space-x-2.5">
              <BookOpen size={14} className="text-[#D4AF37]" />
              <span>{citationMode ? "Hide Document Citations" : "Show Document Citations"}</span>
            </div>
            <span className="text-[11px] text-[#8E9689]">{citationMode ? "Enabled" : "Disabled"}</span>
          </button>

          <button
            onClick={() => {
              onOpenModal("settings");
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left hover:bg-white/[0.05] text-[#F4F6F2] transition-colors group"
          >
            <div className="flex items-center space-x-2.5">
              <Sliders size={14} className="text-[#D4AF37]" />
              <span>Open System Settings</span>
            </div>
            <ArrowRight size={12} className="text-[#5C6457] group-hover:text-[#D4AF37]" />
          </button>

          <button
            onClick={() => {
              onOpenModal("help");
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left hover:bg-white/[0.05] text-[#F4F6F2] transition-colors group"
          >
            <div className="flex items-center space-x-2.5">
              <HelpCircle size={14} className="text-[#D4AF37]" />
              <span>Campus Help Desk</span>
            </div>
            <ArrowRight size={12} className="text-[#5C6457] group-hover:text-[#D4AF37]" />
          </button>

          {/* Recent Conversations */}
          {filteredThreads.length > 0 && (
            <>
              <div className="px-3 pt-3 pb-1 text-[10px] uppercase font-medium text-[#5C6457] tracking-wider">
                Recent Conversations
              </div>
              {filteredThreads.map((thread) => (
                <button
                  key={thread.id}
                  onClick={() => {
                    onSelectThread(thread.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left hover:bg-white/[0.05] text-[#9FA89B] hover:text-[#F4F6F2] transition-colors group"
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <MessageSquare size={13} className="text-[#5C6457] group-hover:text-[#D4AF37] flex-shrink-0" />
                    <span className="truncate">{thread.title}</span>
                  </div>
                  <span className="text-[10px] text-[#5C6457] flex-shrink-0 ml-2">{thread.timestamp}</span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
