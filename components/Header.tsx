"use client";

import React from "react";
import Logo from "./Logo";
import { PenSquare, Menu, SlidersHorizontal, Search } from "lucide-react";

interface HeaderProps {
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onOpenModal: (modalName: string) => void;
  onOpenCommandPalette?: () => void;
  user: { name: string; email: string } | null;
  isSidebarOpen: boolean;
  activeThreadTitle?: string | null;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  onNewChat,
  onOpenModal,
  onOpenCommandPalette,
  user,
  isSidebarOpen,
  activeThreadTitle,
}) => {
  return (
    <header
      className={`fixed top-0 right-0 z-30 flex items-center justify-between h-14 sm:h-16 px-3.5 sm:px-6 pointer-events-none select-none bg-transparent transition-[left] duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
        isSidebarOpen ? "md:left-[260px]" : "left-0"
      } left-0`}
    >
      {/* Left Navigation */}
      <div
        className={`flex items-center space-x-2 pointer-events-auto transition-opacity duration-300 ease-out ${
          isSidebarOpen ? "md:opacity-0 md:pointer-events-none" : "opacity-100"
        }`}
      >
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-[#9FA89B] hover:text-[#F4F6F2] hover:bg-white/[0.05] active:scale-95 transition-all focus:outline-none"
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
        >
          <Menu size={18} />
        </button>

        <button
          onClick={onNewChat}
          className="flex items-center space-x-2 p-1.5 rounded-xl hover:opacity-90 transition-opacity focus:outline-none group"
        >
          <Logo size={24} withText={true} />
        </button>

        {activeThreadTitle ? (
          <div className="hidden md:flex items-center space-x-2 pl-2 border-l border-white/[0.08] text-xs text-[#9FA89B] max-w-[240px] truncate">
            <span className="truncate">{activeThreadTitle}</span>
          </div>
        ) : null}

        <button
          onClick={onNewChat}
          className="p-2 text-[#9FA89B] hover:text-[#F4F6F2] hover:bg-white/[0.05] rounded-xl transition-all focus:outline-none"
          title="New conversation"
          aria-label="New conversation"
        >
          <PenSquare size={15} strokeWidth={1.75} />
        </button>
      </div>

      {/* Right Navigation */}
      <div className="pointer-events-auto flex items-center space-x-1.5 sm:space-x-2">
        {/* Command Palette Button */}
        {onOpenCommandPalette && (
          <button
            onClick={onOpenCommandPalette}
            className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[#121610] hover:bg-[#181D14] border border-white/[0.08] hover:border-[#D4AF37]/35 text-xs text-[#8E9689] hover:text-[#F4F6F2] transition-all focus:outline-none"
            title="Command Palette (⌘K)"
          >
            <Search size={12} className="text-[#D4AF37]" />
            <span>Search</span>
            <kbd className="text-[10px] bg-white/[0.06] text-[#8E9689] px-1.5 py-0.5 rounded font-mono-code ml-0.5">
              ⌘K
            </kbd>
          </button>
        )}

        <button
          onClick={() => onOpenModal("about")}
          className="text-xs font-medium text-[#9FA89B] hover:text-[#F4F6F2] px-3 py-1.5 rounded-full hover:bg-white/[0.05] transition-colors hidden sm:inline-block focus:outline-none"
        >
          About
        </button>

        <button
          onClick={() => onOpenModal("settings")}
          className="p-2 text-[#9FA89B] hover:text-[#F4F6F2] hover:bg-white/[0.05] rounded-full transition-all focus:outline-none"
          title="System Settings"
          aria-label="Settings"
        >
          <SlidersHorizontal size={15} />
        </button>

        {user ? (
          <button
            onClick={() => onOpenModal("signin")}
            className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#D4AF37] to-[#E5C358] text-black font-semibold text-xs flex items-center justify-center shadow-md ring-1 ring-white/[0.1] hover:ring-2 hover:ring-[#D4AF37]/50 transition-all active:scale-95 ml-1"
            title={user.name}
          >
            {user.name.charAt(0)}
          </button>
        ) : (
          <button
            onClick={() => onOpenModal("signin")}
            className="text-xs font-medium text-[#F4F6F2] hover:text-[#D4AF37] px-3.5 py-1.5 rounded-full bg-[#121610] hover:bg-[#181D14] border border-white/[0.08] hover:border-[#D4AF37]/35 shadow-sm transition-all active:scale-95 ml-1"
          >
            Sign in
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;
