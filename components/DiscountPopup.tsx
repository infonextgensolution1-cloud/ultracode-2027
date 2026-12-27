"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const STORAGE_KEY = "ngsms-discount-popup-dismissed";

// 10% first-booking offer: a slim strip in the bottom-left corner (above the
// mobile call bar, clear of the WhatsApp button). It appears once the visitor
// scrolls past the first screen, so it never covers the headline or buttons there.
export default function DiscountPopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      // storage blocked: just show it
    }
    if (dismissed) return;
    const onScroll = () => {
      if (window.scrollY < window.innerHeight) return;
      setOpen(true);
      window.removeEventListener("scroll", onScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore: it still closes for this page view
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;

  return (
    <aside
      role="complementary"
      aria-label="First booking offer"
      className="fixed z-[60] left-3 right-3 sm:right-auto sm:left-5 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] sm:bottom-[calc(1rem+env(safe-area-inset-bottom))] panel flex items-center gap-2 py-1 pl-4 pr-1 animate-fade-up"
    >
      <p className="text-sm text-mist leading-snug">
        <strong className="text-paper">10% off your first booking</strong>, code{" "}
        <strong className="text-paper">NGX10</strong>. Not on solar cleaning.
      </p>
      <Link href="/contact" onClick={close} className="shrink-0 ml-auto inline-flex min-h-11 items-center px-2 text-sm font-semibold text-blue underline">
        Ask us
      </Link>
      <button
        type="button"
        onClick={close}
        aria-label="Close offer"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-btn text-mist hover:text-paper hover:bg-white/5"
      >
        ✕
      </button>
    </aside>
  );
}
