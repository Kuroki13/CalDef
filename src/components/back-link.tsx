"use client";

/**
 * "‹ Back" at the top of a page opened from the More grid or from another
 * screen (CalDef 2.0 V3: every destination has a way back to where it was
 * opened). With history, it goes back — so the tab and its scroll position
 * come back as they were; opened directly, it goes to the page it belongs
 * to. It is a real link, so it also works before the page's script loads.
 */

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function BackLink({ fallback, label = "Back" }: { fallback: string; label?: string }) {
  const router = useRouter();
  return (
    <Link
      href={fallback}
      onClick={(event) => {
        if (window.history.length > 1) {
          event.preventDefault();
          router.back();
        }
      }}
      className="text-volt -ml-2 inline-flex min-h-11 items-center gap-0.5 rounded-full pr-3 pl-1 text-[0.9375rem] font-semibold"
    >
      <ChevronLeft className="size-5" aria-hidden />
      {label}
    </Link>
  );
}
