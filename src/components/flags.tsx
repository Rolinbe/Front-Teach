import { cn } from "@/lib/utils";

interface FlagProps {
  className?: string;
}

export function FlagFR({ className }: FlagProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-stretch overflow-hidden rounded-[3px] shadow-sm ring-1 ring-inset ring-black/10",
        className,
      )}
    >
      <svg viewBox="0 0 3 2" className="block h-full w-full" aria-hidden="true">
        <rect width="1" height="2" fill="#002395" />
        <rect x="1" width="1" height="2" fill="#fff" />
        <rect x="2" width="1" height="2" fill="#ED2939" />
      </svg>
    </span>
  );
}

export function FlagMG({ className }: FlagProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-stretch overflow-hidden rounded-[3px] shadow-sm ring-1 ring-inset ring-black/10",
        className,
      )}
    >
      <svg viewBox="0 0 3 2" className="block h-full w-full" aria-hidden="true">
        <rect width="1" height="2" fill="#fff" />
        <rect x="1" width="2" height="1" fill="#FC3D32" />
        <rect x="1" y="1" width="2" height="1" fill="#007E3A" />
      </svg>
    </span>
  );
}
