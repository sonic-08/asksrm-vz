"use client";

import React, { useState, useRef, useEffect } from "react";
import { Plus, FileText, Image as ImageIcon, Code2 } from "lucide-react";

interface AttachmentMenuProps {
  onFilesSelected?: (files: FileList) => void;
}

export const AttachmentMenu: React.FC<AttachmentMenuProps> = ({
  onFilesSelected,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [acceptType, setAcceptType] = useState<string>("*");
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const triggerUpload = (accept: string) => {
    setAcceptType(accept);
    setIsOpen(false);
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 50);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected?.(e.target.files);
    }
  };

  return (
    <div className="relative inline-flex items-center" ref={menuRef}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        multiple
        accept={acceptType}
        className="hidden"
      />

      {/* Plus Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-center w-8 h-8 rounded-full transition-all duration-150 focus:outline-none ${
          isOpen
            ? "bg-[#D4AF37]/20 text-[#D4AF37]"
            : "text-[#9FA89B] hover:text-[#F4F6F2] hover:bg-white/[0.08]"
        }`}
        title="Add files or content"
        aria-label="Add files"
      >
        <Plus
          size={16}
          strokeWidth={2}
          className={`transition-transform duration-200 ${isOpen ? "rotate-45" : ""}`}
        />
      </button>

      {/* Clean, Unified Popover Menu */}
      {isOpen && (
        <div
          className="absolute left-0 bottom-full mb-2.5 w-56 rounded-2xl bg-[#121610] border border-white/[0.1] shadow-2xl p-1.5 z-50 animate-in-gentle select-none space-y-0.5"
          role="menu"
        >
          {/* Documents */}
          <button
            onClick={() => triggerUpload(".pdf,.doc,.docx,.txt,.csv")}
            className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-left hover:bg-white/[0.05] transition-colors group focus:outline-none"
            role="menuitem"
          >
            <FileText size={16} className="text-[#D4AF37] flex-shrink-0 group-hover:scale-105 transition-transform" />
            <div className="flex flex-col min-w-0">
              <span className="text-[13px] font-medium text-[#F4F6F2] group-hover:text-[#D4AF37] transition-colors leading-snug">
                Documents
              </span>
              <span className="text-[10.5px] text-[#9FA89B] leading-none mt-0.5">
                PDF, Word, TXT, CSV
              </span>
            </div>
          </button>

          {/* Images */}
          <button
            onClick={() => triggerUpload("image/*")}
            className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-left hover:bg-white/[0.05] transition-colors group focus:outline-none"
            role="menuitem"
          >
            <ImageIcon size={16} className="text-[#D4AF37] flex-shrink-0 group-hover:scale-105 transition-transform" />
            <div className="flex flex-col min-w-0">
              <span className="text-[13px] font-medium text-[#F4F6F2] group-hover:text-[#D4AF37] transition-colors leading-snug">
                Photos & Images
              </span>
              <span className="text-[10.5px] text-[#9FA89B] leading-none mt-0.5">
                PNG, JPG, screenshots
              </span>
            </div>
          </button>

          {/* Code */}
          <button
            onClick={() => triggerUpload(".py,.ts,.js,.cpp,.c,.json,.rs,.go,.java")}
            className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-left hover:bg-white/[0.05] transition-colors group focus:outline-none"
            role="menuitem"
          >
            <Code2 size={16} className="text-[#D4AF37] flex-shrink-0 group-hover:scale-105 transition-transform" />
            <div className="flex flex-col min-w-0">
              <span className="text-[13px] font-medium text-[#F4F6F2] group-hover:text-[#D4AF37] transition-colors leading-snug">
                Code & Datasets
              </span>
              <span className="text-[10.5px] text-[#9FA89B] leading-none mt-0.5">
                Python, C++, JS, JSON
              </span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
};

export default AttachmentMenu;
