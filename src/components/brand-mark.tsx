import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-[#111111] bg-[var(--surface)] text-[#111111] transition-colors dark:border-[#FAF9F6] dark:text-[#FAF9F6]",
        className
      )}
    >
      {/* Monogram serif interlocking SK untuk identitas visual Sumbu Kode */}
      <svg
        viewBox="0 0 36 36"
        className="h-5 w-5"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <text
          x="5.5"
          y="25.5"
          fill="currentColor"
          fontFamily="var(--font-instrument-serif), Georgia, serif"
          fontSize="24"
          fontWeight="400"
          letterSpacing="-1.5"
        >
          S
        </text>
        <text
          x="14.5"
          y="26.5"
          fill="currentColor"
          fontFamily="var(--font-instrument-serif), Georgia, serif"
          fontSize="24"
          fontWeight="400"
        >
          K
        </text>
      </svg>
    </span>
  );
}
