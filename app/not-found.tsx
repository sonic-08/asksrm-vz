import Link from "next/link";
import Logo from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="h-screen w-full flex flex-col items-center justify-center bg-[#080907] text-[#F4F6F2] p-4 font-sans select-none">
      <div className="mb-4">
        <Logo size={48} />
      </div>
      <h2 className="text-xl font-semibold mb-2">Page Not Found</h2>
      <p className="text-xs text-[#9FA89B] mb-6">
        The requested university resource or page could not be located.
      </p>
      <Link
        href="/"
        className="px-4 py-2 rounded-xl bg-[#141812] border border-white/[0.08] text-xs font-medium text-[#D4AF37] hover:border-[#D4AF37]/40 transition-colors"
      >
        Return to AskSRM Home
      </Link>
    </main>
  );
}
