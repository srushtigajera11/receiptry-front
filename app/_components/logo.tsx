import Link from "next/link";
import Image from "next/image";

export default function Logo() {
  return (
    <Link
      href="/dashboard"
      aria-label="Receiptry home"
      className="inline-flex shrink-0 items-center rounded-xl bg-[#21134f] px-1 py-0.5"
    >
      <span className="sr-only">Receiptry</span>
      <span className="relative block h-[42px] w-[150px]">
        <Image
          src="/receiptry-logo.svg"
          alt=""
          fill
          priority
          sizes="150px"
          className="object-contain"
        />
      </span>
    </Link>
  );
}
