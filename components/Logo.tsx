import React from "react";
import Image from "next/image";

interface LogoProps {
  size?: number;
  className?: string;
  withText?: boolean;
  subtitle?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 28,
  className = "",
  withText = false,
  subtitle,
}) => {
  return (
    <div className={`inline-flex items-center space-x-2.5 select-none ${className}`}>
      {/* Circular Crest Emblem */}
      <div
        className="relative rounded-full overflow-hidden flex-shrink-0 border border-[#D4AF37]/35 bg-[#0E110D]"
        style={{ width: size, height: size }}
      >
        <Image
          src="/srm-seal.png"
          alt="AskSRM"
          width={size}
          height={size}
          className="object-cover w-full h-full"
          priority
          unoptimized
          suppressHydrationWarning
        />
      </div>

      {withText && (
        <div className="flex items-center font-sans leading-none">
          <span className="text-[15px] font-semibold text-[#F4F6F2] tracking-tight">
            Ask
          </span>
          <span className="text-[15px] font-semibold text-[#D4AF37] tracking-tight">
            SRM
          </span>
          {subtitle && (
            <span className="text-[10px] text-[#5C6457] ml-1.5">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default Logo;
