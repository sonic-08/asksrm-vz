"use client";

import React, { useState } from "react";
import {
  X,
  HelpCircle,
  Sliders,
  BookOpen,
  GraduationCap,
  Building2,
  Check,
} from "lucide-react";
import Logo from "./Logo";

interface ModalsProps {
  activeModal: string | null;
  onClose: () => void;
  user: { name: string; email: string; avatarUrl?: string } | null;
  onSignIn: (user: { name: string; email: string }) => void;
  onSignOut: () => void;
  citationMode?: boolean;
  onToggleCitationMode?: (val: boolean) => void;
  responseStyle?: "concise" | "balanced" | "comprehensive";
  onChangeResponseStyle?: (style: "concise" | "balanced" | "comprehensive") => void;
}

export const Modals: React.FC<ModalsProps> = ({
  activeModal,
  onClose,
  user,
  onSignIn,
  onSignOut,
  citationMode = true,
  onToggleCitationMode,
  responseStyle = "balanced",
  onChangeResponseStyle,
}) => {
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!activeModal) return null;

  const handleSaveSettings = () => {
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 700);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in-gentle"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#0B0E0A]/95 backdrop-blur-2xl border border-white/[0.08] rounded-3xl shadow-2xl p-6 sm:p-7 relative overflow-y-auto max-h-[90vh] custom-scrollbar select-none"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-[#5C6457] hover:text-[#F4F6F2] hover:bg-white/[0.06] transition-colors focus:outline-none"
          aria-label="Close modal"
        >
          <X size={15} />
        </button>

        {/* ===== ABOUT MODAL ===== */}
        {activeModal === "about" && (
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Logo size={36} />
              <div className="flex flex-col">
                <h3 className="text-base font-semibold text-[#F4F6F2]">
                  SRM UNIVERSITY <span className="text-[#D4AF37]">AP</span>
                </h3>
                <span className="text-xs text-[#8E9689]">Campus AI & Academic Assistant</span>
              </div>
            </div>

            <p className="text-xs text-[#9FA89B] leading-relaxed">
              AskSRM provides students, researchers, and faculty with verified guidance
              for coursework, academic circulars, code debugging, and university publications.
            </p>

            <div className="space-y-2 pt-1">
              <div className="p-3 bg-[#111510] rounded-2xl border border-white/[0.05] space-y-1">
                <div className="flex items-center space-x-2 text-xs font-semibold text-[#F4F6F2]">
                  <Building2 size={13} className="text-[#D4AF37]" />
                  <span>Campus & Student Affairs</span>
                </div>
                <p className="text-[11px] text-[#8E9689] leading-snug">
                  Hostel notices, academic schedules, administrative circulars, and university guidelines.
                </p>
              </div>

              <div className="p-3 bg-[#111510] rounded-2xl border border-white/[0.05] space-y-1">
                <div className="flex items-center space-x-2 text-xs font-semibold text-[#F4F6F2]">
                  <GraduationCap size={13} className="text-[#D4AF37]" />
                  <span>Academic & Research Intelligence</span>
                </div>
                <p className="text-[11px] text-[#8E9689] leading-snug">
                  Coursework assistance, code synthesis, mathematical derivations, and project references.
                </p>
              </div>

              <div className="p-3 bg-[#111510] rounded-2xl border border-white/[0.05] space-y-1">
                <div className="flex items-center space-x-2 text-xs font-semibold text-[#F4F6F2]">
                  <BookOpen size={13} className="text-[#D4AF37]" />
                  <span>Verified Citations</span>
                </div>
                <p className="text-[11px] text-[#8E9689] leading-snug">
                  Direct citations referencing official university notices and document page numbers.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ===== SIGN IN / USER PROFILE MODAL ===== */}
        {activeModal === "signin" && (
          <div className="space-y-4 text-center py-2">
            {user ? (
              <>
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#D4AF37] to-[#E5C358] text-[#070906] flex items-center justify-center text-xl font-bold mx-auto shadow-lg ring-2 ring-white/[0.1]">
                  {user.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#F4F6F2]">{user.name}</h3>
                  <p className="text-xs text-[#8E9689] mt-0.5">{user.email}</p>
                  <span className="inline-block mt-2 px-3 py-1 rounded-full text-[10.5px] font-medium bg-[#141A12] text-[#D4AF37] border border-[#D4AF37]/30">
                    Authenticated Session
                  </span>
                </div>
                <div className="pt-3">
                  <button
                    onClick={() => {
                      onSignOut();
                      onClose();
                    }}
                    className="w-full py-2.5 rounded-xl text-xs font-medium bg-red-500/10 text-red-300 hover:bg-red-500/20 border border-red-500/20 transition-all focus:outline-none"
                  >
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-center mb-3">
                  <Logo size={52} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#F4F6F2]">Campus Single Sign-On</h3>
                  <p className="text-xs text-[#8E9689] mt-1">
                    Sign in with your university account credentials
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => {
                      onSignIn({ name: "Alex Mercer", email: "alex.mercer@srmap.edu.in" });
                      onClose();
                    }}
                    className="w-full flex items-center justify-center space-x-3 py-3 px-4 rounded-2xl bg-[#121610] hover:bg-[#181D14] border border-white/[0.08] hover:border-[#D4AF37]/35 text-[#F4F6F2] font-medium text-xs shadow-lg transition-all active:scale-[0.98] group"
                  >
                    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span className="group-hover:text-[#D4AF37] transition-colors">
                      Continue with University SSO
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ===== SETTINGS MODAL: SYSTEM PREFERENCES ===== */}
        {activeModal === "settings" && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2.5">
              <Sliders size={16} className="text-[#D4AF37]" />
              <h3 className="text-base font-semibold text-[#F4F6F2]">System Settings</h3>
            </div>

            <div className="space-y-3 text-xs">
              {/* Citations Toggle */}
              <div className="p-3 bg-[#111510] rounded-2xl border border-white/[0.05] flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#F4F6F2]">Show Document Citations</div>
                  <div className="text-[11px] text-[#8E9689] mt-0.5">
                    Display source badges and page references under answers
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleCitationMode?.(!citationMode)}
                  className={`w-9 h-5 rounded-full transition-colors relative p-0.5 flex-shrink-0 ${
                    citationMode ? "bg-[#D4AF37]" : "bg-[#1E241B]"
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-black transition-transform ${
                      citationMode ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Response Detail Level */}
              <div className="p-3 bg-[#111510] rounded-2xl border border-white/[0.05] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#F4F6F2]">Response Detail</span>
                  <span className="text-[10.5px] text-[#D4AF37] font-mono-code capitalize">
                    {responseStyle === "comprehensive" ? "detailed" : responseStyle}
                  </span>
                </div>
                <div className="flex items-center p-1 rounded-xl bg-[#0E120D] border border-white/[0.06] gap-1">
                  {[
                    { id: "concise", label: "Concise" },
                    { id: "balanced", label: "Balanced" },
                    { id: "comprehensive", label: "Detailed" },
                  ].map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeResponseStyle?.(id as any)}
                      className={`flex-1 py-1.5 px-2 rounded-lg text-center transition-all text-xs font-medium truncate ${
                        responseStyle === id
                          ? "bg-[#D4AF37] text-black font-semibold shadow-sm"
                          : "text-[#8E9689] hover:text-[#F4F6F2] hover:bg-white/[0.04]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleSaveSettings}
              className={`w-full py-2.5 rounded-xl text-xs font-medium transition-all ${
                savedSuccess
                  ? "bg-[#141A12] text-[#D4AF37] border border-[#D4AF37]/35"
                  : "bg-[#D4AF37] text-black hover:bg-[#E5C358] shadow-md active:scale-95"
              }`}
            >
              {savedSuccess ? "Preferences Saved ✓" : "Save Preferences"}
            </button>
          </div>
        )}

        {/* ===== HELP DESK MODAL ===== */}
        {activeModal === "help" && (
          <div className="space-y-3.5">
            <div className="flex items-center space-x-2">
              <HelpCircle size={16} className="text-[#D4AF37]" />
              <h3 className="text-base font-semibold text-[#F4F6F2]">Academic Help Desk</h3>
            </div>

            <p className="text-xs text-[#9FA89B] leading-relaxed">
              Reach campus administration and technical support for academic questions.
            </p>

            <div className="space-y-2 pt-1 text-xs">
              <div className="p-3 bg-[#111510] rounded-2xl border border-white/[0.05] space-y-1">
                <span className="font-medium text-[#F4F6F2]">Academic & Examination Cell</span>
                <p className="text-[11px] text-[#8E9689]">academics@srmap.edu.in • Admin Block 3rd Floor</p>
              </div>
              <div className="p-3 bg-[#111510] rounded-2xl border border-white/[0.05] space-y-1">
                <span className="font-medium text-[#F4F6F2]">Student Affairs & Hostel Office</span>
                <p className="text-[11px] text-[#8E9689]">studentaffairs@srmap.edu.in • Hostel Complex Desk</p>
              </div>
              <div className="p-3 bg-[#111510] rounded-2xl border border-white/[0.05] space-y-1">
                <span className="font-medium text-[#F4F6F2]">IT & Campus Network Services</span>
                <p className="text-[11px] text-[#8E9689]">itsupport@srmap.edu.in • Tech Helpdesk Ext. 4401</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Modals;
