import Link from "next/link";

/** The mark on its own: a receipt with a torn edge on an orange tile. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#C2410C" />
      <path
        d="M10 7.5h12a1 1 0 0 1 1 1V24l-2.4-1.6-2.3 1.6-2.3-1.6-2.3 1.6-2.3-1.6L9 24V8.5a1 1 0 0 1 1-1Z"
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12.5 12.5h7M12.5 16h7M12.5 19.5h4" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ href = "/dashboard" }: { href?: string }) {
  return (
    <Link href={href} aria-label="Receiptry home" className="inline-flex shrink-0 items-center gap-2 rounded-lg">
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight text-foreground">Receiptry</span>
    </Link>
  );
}
