"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { LogoMark } from "./logo";

// The review screen in miniature, as live HTML (not a picture): an invoice on
// the left, the values Receiptry read from it on the right. Every 3 seconds
// the next field is "read": its spot on the invoice lights up together with
// its row, the same link the real click-to-source highlight makes. Synthetic
// sample invoice (the one the demo workspace starts with). Rests on the total
// under reduced motion.

type FieldKey = "supplier" | "gstin" | "number" | "total";

const ORDER: FieldKey[] = ["supplier", "gstin", "number", "total"];
const STEP_MS = 3000;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function useReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED_MOTION);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true,
  );
}

const ROWS: { key: FieldKey; label: string; value: string; check?: string }[] = [
  { key: "supplier", label: "Supplier", value: "Office World Supplies" },
  { key: "gstin", label: "GSTIN", value: "29ABCDE1234F1ZW", check: "Checksum valid" },
  { key: "number", label: "Invoice no.", value: "INV-0451" },
  { key: "total", label: "Total", value: "₹2,891.00", check: "Subtotal + tax = total" },
];

const LINES = [
  { item: "A4 copier paper, 5 reams", qty: 10, amount: "1,250.00" },
  { item: "Laser toner cartridge", qty: 2, amount: "900.00" },
  { item: "Heavy-duty stapler", qty: 3, amount: "300.00" },
];

export default function ReviewPreview() {
  const still = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (still) return;
    const timer = window.setInterval(() => setStep((s) => (s + 1) % ORDER.length), STEP_MS);
    return () => window.clearInterval(timer);
  }, [still]);

  const active: FieldKey = still ? "total" : ORDER[step]!;
  const on = (key: FieldKey) => (active === key ? "true" : "false");

  return (
    <div
      role="img"
      aria-label="Receiptry's review screen: an invoice from Office World Supplies beside the supplier, GSTIN, invoice number and total read from it."
      className="w-full overflow-hidden rounded-xl border border-white/10 bg-card text-foreground shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]"
    >
      <div aria-hidden="true">
        {/* Window bar */}
        <div className="flex items-center gap-3 border-b border-line bg-subtle px-4 py-2.5">
          <LogoMark className="size-5" />
          <span className="truncate text-[13px] font-medium">office-supplies-invoice.pdf</span>
          <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
            <span className="size-1.5 rounded-full bg-amber-500" />
            Needs review
          </span>
        </div>

        <div className="grid grid-cols-[1.08fr_1fr]">
          {/* The original document */}
          <div className="border-r border-line bg-stone-100 p-4">
            <div className="rounded-sm bg-white p-4 text-[10.5px] leading-[1.45] text-stone-700 shadow-sm ring-1 ring-stone-200">
              <div className="-mx-4 -mt-4 mb-3 h-1.5 rounded-t-sm bg-stone-800" />
              <p className="text-[13px] font-semibold text-stone-900">
                <span className="preview-field px-0.5" data-active={on("supplier")}>
                  Office World Supplies
                </span>
              </p>
              <p className="mt-0.5 text-stone-500">MG Road, Bengaluru</p>
              <p className="text-stone-500">
                GSTIN{" "}
                <span className="preview-field px-0.5 font-mono text-[10px] text-stone-700" data-active={on("gstin")}>
                  29ABCDE1234F1ZW
                </span>
              </p>

              <div className="mt-3 flex justify-between gap-2 border-y border-stone-200 py-1.5">
                <span>
                  Invoice{" "}
                  <span className="preview-field px-0.5 font-medium text-stone-900" data-active={on("number")}>
                    INV-0451
                  </span>
                </span>
                <span>10 Dec 2026</span>
              </div>

              <table className="mt-2 w-full">
                <tbody>
                  {LINES.map((line) => (
                    <tr key={line.item}>
                      <td className="py-0.5 pr-2">{line.item}</td>
                      <td className="py-0.5 pr-2 text-right tabular-nums text-stone-500">×{line.qty}</td>
                      <td className="py-0.5 text-right tabular-nums">{line.amount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-2 space-y-0.5 border-t border-stone-200 pt-1.5 tabular-nums">
                <p className="flex justify-between">
                  <span>Subtotal</span>
                  <span>2,450.00</span>
                </p>
                <p className="flex justify-between">
                  <span>GST 18%</span>
                  <span>441.00</span>
                </p>
                <p className="flex justify-between text-[11.5px] font-semibold text-stone-900">
                  <span>Total</span>
                  <span className="preview-field px-0.5" data-active={on("total")}>
                    Rs. 2,891.00
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* What Receiptry read */}
          <div className="flex flex-col p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Extracted fields</p>
            <ul className="mt-2 space-y-1.5">
              {ROWS.map((row) => {
                const isActive = active === row.key;
                return (
                  <li
                    key={row.key}
                    className={`rounded-lg border px-2.5 py-1.5 transition-colors duration-300 ${
                      isActive ? "border-accent/60 bg-accent-soft" : "border-line bg-card"
                    }`}
                  >
                    <p className="text-[10.5px] font-medium text-muted">{row.label}</p>
                    <p className="truncate text-[12.5px] font-medium tabular-nums">{row.value}</p>
                    {row.check && (
                      <p className="mt-0.5 flex items-center gap-1 text-[10.5px] font-medium text-success">
                        <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {row.check}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="mt-auto flex gap-2 pt-3">
              <span className="flex-1 rounded-lg border border-line px-2 py-1.5 text-center text-[11.5px] font-medium">
                Save draft
              </span>
              <span className="flex-1 rounded-lg bg-accent px-2 py-1.5 text-center text-[11.5px] font-medium text-accent-foreground">
                Approve
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
