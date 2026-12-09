"use client";

import React, { useState } from "react";
import {
  Plus,
  HelpCircle,
  SlidersHorizontal,
  MoreHorizontal,
  Trash2,
  Search,
  PanelLeftClose,
  Pin,
  PinOff,
  Edit2,
  Check,
} from "lucide-react";
import Logo from "./Logo";

export interface SourceItem {
  title: string;
  page?: string;
  url?: string;
  excerpt?: string;
  date?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  timestamp: string;
  isPinned?: boolean;
  messages: Array<{
    role: "user" | "assistant";
    text: string;
    files?: File[];
    sources?: SourceItem[];
    isStreaming?: boolean;
    isError?: boolean;
  }>;
}

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  chatThreads: ChatThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
  onNewChat: () => void;
  onDeleteThread: (threadId: string) => void;
  onTogglePin?: (threadId: string) => void;
  onRenameThread?: (threadId: string, newTitle: string) => void;
  onOpenModal: (modalName: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  chatThreads,
  activeThreadId,
  onSelectThread,
  onNewChat,
  onDeleteThread,
  onTogglePin,
  onRenameThread,
  onOpenModal,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpenThreadId, setMenuOpenThreadId] = useState<string | null>(null);
  const [editingThreadId, setEditingThreadId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const handleSelectThread = (id: string) => {
    if (editingThreadId) return;
    onSelectThread(id);
    if (window.innerWidth < 768) onToggle();
  };

  const handleNewChat = () => {
    onNewChat();
    if (window.innerWidth < 768) onToggle();
  };

  const startRename = (thread: ChatThread) => {
    setEditingThreadId(thread.id);
    setEditTitle(thread.title);
    setMenuOpenThreadId(null);
  };

  const saveRename = (threadId: string) => {
    if (editTitle.trim()) {
      onRenameThread?.(threadId, editTitle.trim());
    }
    setEditingThreadId(null);
  };

  const filteredThreads = chatThreads.filter((t) =>
    t.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pinnedThreads = filteredThreads.filter((t) => t.isPinned);
  const unpinnedThreads = filteredThreads.filter((t) => !t.isPinned);

  const renderThreadRow = (thread: ChatThread) => {
    const isActive = thread.id === activeThreadId;
    const isEditing = editingThreadId === thread.id;

    return (
      <div
        key={thread.id}
        className="relative group rounded-xl"
        onMouseLeave={() => setMenuOpenThreadId(null)}
      >
        {isEditing ? (
          <div className="flex items-center space-x-1 px-2 py-1.5 rounded-xl bg-[#141912] border border-[#D4AF37]/40">
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveRename(thread.id);
                if (e.key === "Escape") setEditingThreadId(null);
              }}
              autoFocus
              className="w-full bg-transparent text-[12.5px] text-[#F4F6F2] outline-none"
            />
            <button
              onClick={() => saveRename(thread.id)}
              className="p-1 rounded text-[#D4AF37] hover:bg-white/[0.08]"
              title="Save"
            >
              <Check size={12} />
            </button>
          </div>
        ) : (
          <>
            <button
              onClick={() => handleSelectThread(thread.id)}
              className={`w-full flex items-center px-3 py-2 rounded-xl text-left text-[13px] transition-colors ${
                isActive
                  ? "bg-white/[0.08] text-[#F4F6F2] font-medium"
                  : "text-[#9FA89B] hover:text-[#F4F6F2] hover:bg-white/[0.04]"
              }`}
            >
              {thread.isPinned && (
                <Pin size={11} className="text-[#D4AF37] mr-1.5 flex-shrink-0" />
              )}
              <span className="truncate flex-1 pr-4">{thread.title}</span>
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpenThreadId(menuOpenThreadId === thread.id ? null : thread.id);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#5C6457] hover:text-[#F4F6F2] hover:bg-white/[0.06] opacity-0 group-hover:opacity-100 transition-opacity"
              title="Options"
            >
              <MoreHorizontal size={13} />
            </button>

            {menuOpenThreadId === thread.id && (
              <div className="absolute right-2 top-8 w-32 bg-[#121610] border border-white/[0.08] rounded-xl shadow-2xl p-1 z-30 animate-in-gentle select-none space-y-0.5">
                <button
                  onClick={() => {
                    onTogglePin?.(thread.id);
                    setMenuOpenThreadId(null);
                  }}
                  className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs text-[#F4F6F2] hover:bg-white/[0.06] text-left"
                >
                  {thread.isPinned ? <PinOff size={12} className="text-[#9FA89B]" /> : <Pin size={12} className="text-[#D4AF37]" />}
                  <span>{thread.isPinned ? "Unpin chat" : "Pin to top"}</span>
                </button>

                <button
                  onClick={() => startRename(thread)}
                  className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs text-[#F4F6F2] hover:bg-white/[0.06] text-left"
                >
                  <Edit2 size={12} className="text-[#9FA89B]" />
                  <span>Rename</span>
                </button>

                <button
                  onClick={() => {
                    onDeleteThread(thread.id);
                    setMenuOpenThreadId(null);
                  }}
                  className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs text-red-400 hover:bg-white/[0.04] text-left"
                >
                  <Trash2 size={12} />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        className={`fixed inset-0 bg-black/70 backdrop-blur-[2px] z-40 md:hidden transition-opacity duration-300 ease-out ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onToggle}
      />

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 left-0 h-full w-[260px] max-w-[85vw] z-50 flex flex-col bg-[#0A0C09] select-none border-r border-white/[0.06] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] will-change-transform ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2 flex-shrink-0 h-14 sm:h-16">
          <Logo size={26} withText={true} />
          <button
            onClick={onToggle}
            className="p-1.5 rounded-lg text-[#5C6457] hover:text-[#F4F6F2] hover:bg-white/[0.05] transition-colors focus:outline-none"
            title="Close sidebar"
            aria-label="Close sidebar"
          >
            <PanelLeftClose size={17} />
          </button>
        </div>

        {/* New Chat Pill */}
        <div className="px-3 pt-2 pb-3 flex-shrink-0">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] hover:border-[#D4AF37]/30 text-[#F4F6F2] transition-all text-xs font-medium group active:scale-[0.98]"
          >
            <div className="flex items-center space-x-2">
              <Plus size={14} className="text-[#D4AF37] group-hover:rotate-90 transition-transform duration-200" />
              <span>New conversation</span>
            </div>
            <span className="text-[10px] text-[#5C6457] font-mono-code">⌘N</span>
          </button>
        </div>

        {/* Search bar */}
        {chatThreads.length > 2 && (
          <div className="px-3 pb-2.5 flex-shrink-0">
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-[#0E110D] border border-white/[0.05] text-xs">
              <Search size={12} className="text-[#5C6457]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                className="w-full bg-transparent text-[#F4F6F2] placeholder-[#5C6457] outline-none text-xs"
              />
            </div>
          </div>
        )}

        {/* Conversations Archive List */}
        <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-2 custom-scrollbar">
          {/* Pinned Section */}
          {pinnedThreads.length > 0 && (
            <div className="space-y-0.5">
              <div className="px-3 py-1 text-[10px] font-medium text-[#D4AF37] uppercase tracking-wider flex items-center space-x-1">
                <Pin size={10} />
                <span>Pinned</span>
              </div>
              {pinnedThreads.map(renderThreadRow)}
            </div>
          )}

          {/* Recent Section */}
          <div className="space-y-0.5">
            {pinnedThreads.length > 0 && (
              <div className="px-3 py-1 text-[10px] font-medium text-[#5C6457] uppercase tracking-wider">
                Recent
              </div>
            )}
            {unpinnedThreads.length === 0 && pinnedThreads.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#5C6457]">
                {searchQuery ? "No matching chats" : "No recent chats"}
              </div>
            ) : (
              unpinnedThreads.map(renderThreadRow)
            )}
          </div>
        </div>

        {/* Bottom Options Shelf */}
        <div className="flex-shrink-0 p-3 border-t border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center space-x-1">
            <button
              onClick={() => onOpenModal("help")}
              className="p-2 rounded-xl text-[#9FA89B] hover:text-[#F4F6F2] hover:bg-white/[0.05] transition-colors"
              title="Help Desk"
              aria-label="Help Desk"
            >
              <HelpCircle size={15} />
            </button>
            <button
              onClick={() => onOpenModal("settings")}
              className="p-2 rounded-xl text-[#9FA89B] hover:text-[#F4F6F2] hover:bg-white/[0.05] transition-colors"
              title="System Settings"
              aria-label="System Settings"
            >
              <SlidersHorizontal size={15} />
            </button>
          </div>

          <button
            onClick={() => onOpenModal("about")}
            className="text-[11px] text-[#5C6457] hover:text-[#9FA89B] transition-colors"
          >
            v1.0
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
