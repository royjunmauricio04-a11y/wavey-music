import { cn } from "@/lib/utils";

export function WaveMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-7 w-7", className)} aria-hidden>
      <defs>
        <linearGradient id="wm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7B5CFF" />
          <stop offset="1" stopColor="#2EE6C8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#0B0B12" stroke="rgba(255,255,255,0.08)" />
      <g fill="none" stroke="url(#wm)" strokeWidth="5" strokeLinecap="round">
        <path d="M8 24c6-8 12-8 18 0s12 8 18 0 8-5 12-2" />
        <path d="M8 36c6-8 12-8 18 0s12 8 18 0 8-5 12-2" />
        <path d="M14 48c5-6 10-6 15 0s10 6 15 0 6-3 8-2" />
      </g>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 select-none", className)}>
      <WaveMark className="h-8 w-8" />
      <span className="font-display text-2xl font-bold tracking-tight">
        wa<span className="wave-text">vey</span>
      </span>
    </span>
  );
}
