import Link from "next/link";
import { ReceiptIcon } from "./icons";

export default function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 font-bold uppercase tracking-[0.2em]">
      <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground shadow-sm">
        <ReceiptIcon className="size-[18px]" />
      </span>
      <span className="text-base">Receiptry</span>
    </Link>
  );
}
