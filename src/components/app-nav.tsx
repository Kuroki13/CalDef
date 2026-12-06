"use client";

/**
 * The shell's navigation (spec §16.2, CalDef 2.0 phase 2).
 *
 *   phone    a light top bar — "L1 open porcelain": white in light mode,
 *            the page's near-black in dark, so iOS's default status bar
 *            reads on it either way — with the wordmark and the "More"
 *            grid; a solid four-tab bar at the bottom, whose first row is
 *            the session capsule while a workout runs.
 *   desktop  the Midnight sidebar with every destination; no top bar, and
 *            the capsule docked bottom right.
 *
 * Where you are is said three ways — colour, a heavier stroke with a mark
 * above the tab, and `aria-current` — never by colour alone.
 */

import { ChevronRight, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { LinkPending } from "@/components/pending-nav";
import { useIsClient, useNow } from "@/components/training/use-now";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  MORE_GRID,
  PRIMARY_NAV,
  SECONDARY_NAV,
  isActiveItem,
  isActivePath,
} from "@/lib/nav";
import {
  capsuleView,
  parseUnsent,
  type CapsuleSession,
} from "@/lib/training/capsule";
import { formatClock } from "@/lib/training/format";
import { parseRestTimer } from "@/lib/training/timer";
import { cn } from "@/lib/utils";

/** The live workout's address: full screen, no top bar, no tab bar. */
const LIVE_SESSION = "/training/session";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("display flex items-center gap-1.5 text-xl", className)}>
      <span aria-hidden className="bg-volt size-2 rounded-full" />
      CalDef
    </span>
  );
}

/** Sidebar, shown from `lg` upwards. */
export function AppSidebar() {
  const pathname = usePathname();

  const item = (
    { href, label, icon: Icon }: (typeof PRIMARY_NAV)[number],
    active: boolean,
  ) => (
    <Link
      key={href}
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors",
        active
          ? "bg-volt text-volt-foreground font-semibold"
          : "text-slab-muted hover:bg-sidebar-accent hover:text-slab-foreground",
      )}
    >
      <LinkPending>
        <Icon className="size-[18px]" aria-hidden />
      </LinkPending>
      {label}
    </Link>
  );

  return (
    <nav
      aria-label="Main"
      className="on-slab hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:gap-1 lg:p-4"
    >
      <Wordmark className="px-3 pt-2 pb-6 text-2xl" />
      {/* The sidebar lists every destination, so each lights only for its
          own path. (The phone's four tabs have to stand in for the rest:
          there, Nutrition also covers Recipes, Progress also the phase.) */}
      {PRIMARY_NAV.map((entry) => item(entry, isActivePath(pathname, entry.href)))}
      <span className="eyebrow px-3 pt-6 pb-1">More</span>
      {SECONDARY_NAV.map((entry) =>
        item(entry, isActivePath(pathname, entry.href)),
      )}
    </nav>
  );
}

/**
 * The phone's top bar, "L1 open porcelain". It is the colour iOS is told
 * the top of the page is (`themeColor` in the root layout), so the status
 * bar's clock is dark on it in light mode and light in dark mode.
 */
export function AppTopBar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // The live workout is full screen: it has its own top, with a way back.
  if (pathname === LIVE_SESSION) return null;

  return (
    <header className="bg-card dark:bg-background pt-safe sticky top-0 z-30 border-b lg:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Link href="/dashboard" aria-label="CalDef — today" className="flex min-h-11 items-center">
          <Wordmark />
        </Link>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            aria-label="More"
            className="bg-muted text-foreground -mr-1 flex size-11 items-center justify-center rounded-full"
          >
            <LayoutGrid className="size-5" aria-hidden />
          </SheetTrigger>
          <SheetContent
            side="bottom"
            className="mx-auto w-full max-w-md rounded-t-3xl px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] data-[side=bottom]:h-auto"
          >
            <SheetHeader className="px-1">
              <SheetTitle className="display text-2xl">More</SheetTitle>
              <SheetDescription>
                Opens over the tab you are on. Each page has its own way back.
              </SheetDescription>
            </SheetHeader>
            <ul className="grid grid-cols-3 gap-2">
              {MORE_GRID.map(({ href, label, icon: Icon }) => {
                const active = isActivePath(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl px-1.5 py-3 text-center text-sm leading-tight font-medium transition-transform active:scale-[0.97]",
                        active ? "bg-volt-soft ring-volt ring-1" : "bg-muted",
                      )}
                    >
                      <Icon className="text-volt size-6" aria-hidden />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

/**
 * True while a text field has the keyboard. The tab bar and its capsule
 * step aside then, so the field and the keyboard have the screen.
 */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const isTyping = (el: Element | null) => {
      if (!el) return false;
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
      if (el instanceof HTMLInputElement) {
        return !["checkbox", "radio", "button", "submit", "reset", "range", "file", "color"].includes(el.type);
      }
      return el instanceof HTMLElement && el.isContentEditable;
    };
    const onIn = (event: FocusEvent) => setOpen(isTyping(event.target as Element));
    // Moving from one field to the next fires out-then-in: decide once focus
    // has settled, or the bar would flash in between.
    const onOut = () => window.setTimeout(() => setOpen(isTyping(document.activeElement)), 0);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);
  return open;
}

type ShellSession = { session: CapsuleSession | null; userId: string };

/**
 * Bottom tab bar, below `lg`: a solid bar, never a layer over content — the
 * page's padding ends above it. While a workout runs its first row is the
 * session capsule.
 */
export function AppTabBar({ session, userId }: ShellSession) {
  const pathname = usePathname();
  const typing = useKeyboardOpen();
  // The capsule's facts come from the server with the shell, which a client
  // navigation does not re-read. Leaving the live workout is when they have
  // changed — sets were logged there — so the shell is read again once.
  const router = useRouter();
  const was = useRef(pathname);
  useEffect(() => {
    if (was.current === LIVE_SESSION && pathname !== LIVE_SESSION) router.refresh();
    was.current = pathname;
  }, [pathname, router]);
  // The live workout is full screen, its one action at the bottom.
  if (typing || pathname === LIVE_SESSION) return null;

  const showCapsule = session !== null;

  return (
    <nav
      aria-label="Main"
      className="bg-card pb-safe fixed inset-x-0 bottom-0 z-30 border-t lg:hidden"
    >
      {showCapsule ? (
        <div className="mx-auto max-w-xl px-2.5 pt-2">
          <SessionCapsule session={session} userId={userId} />
        </div>
      ) : null}
      <ul className="mx-auto flex max-w-md pt-1.5">
        {PRIMARY_NAV.map((entry) => {
          const { href, label, icon: Icon } = entry;
          const active = isActiveItem(pathname, entry);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-1 text-xs",
                  active ? "text-volt font-semibold" : "text-muted-foreground font-medium",
                )}
              >
                {active ? (
                  <span aria-hidden className="bg-volt absolute top-0 h-[3px] w-6 rounded-full" />
                ) : null}
                <LinkPending spinnerClassName="size-6">
                  <Icon className="size-6" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                </LinkPending>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The capsule on a wide screen, where there is no tab bar to hold it. */
export function DesktopCapsule({ session, userId }: ShellSession) {
  const pathname = usePathname();
  if (!session || pathname === LIVE_SESSION) return null;
  return (
    <div className="fixed right-8 bottom-8 z-20 hidden w-[26rem] lg:block">
      <SessionCapsule session={session} userId={userId} />
    </div>
  );
}

/**
 * The session capsule: where the workout is, one tap back to it.
 *
 * It reads what the session screen keeps on this device — sets not yet
 * sent and a running rest — under the same account- and session-scoped
 * keys, and never writes them. Its clock is `now − timestamp`, so it is
 * right after the phone was locked. Rendered in full only in the browser,
 * where storage and "now" exist.
 */
function SessionCapsule({
  session,
  userId,
}: {
  session: CapsuleSession;
  userId: string;
}) {
  const isClient = useIsClient();
  const now = useNow(1000);

  let unsent: ReturnType<typeof parseUnsent> = [];
  let rest = null;
  if (isClient) {
    const prefix = `caldef.${userId}.session.${session.id}.`;
    try {
      unsent = parseUnsent(window.localStorage.getItem(`${prefix}queue`));
      rest = parseRestTimer(window.localStorage.getItem(`${prefix}rest`));
    } catch {
      // Storage unavailable: the server's view stands.
    }
  }
  const view = capsuleView({ session, unsent, rest, now: isClient ? now : Date.parse(session.startedAt) });
  const warn = view.waiting > 0;

  return (
    <Link
      href="/training/session"
      aria-label={`Return to the workout: ${view.title}`}
      className="on-slab aurora flex min-h-[3.25rem] w-full items-center gap-3 rounded-2xl py-1.5 pr-3 pl-3.5 shadow-[0_12px_28px_-18px_rgb(31_21_48/0.7)] transition-transform active:scale-[0.98] dark:ring-1 dark:ring-white/10"
    >
      <span
        aria-hidden
        className={cn(
          "size-2.5 shrink-0 rounded-full",
          warn
            ? "bg-warning shadow-[0_0_0_4px_color-mix(in_oklch,var(--warning)_22%,transparent)]"
            : "bg-lume animate-[capsule-pulse_2.4s_ease-in-out_infinite] shadow-[0_0_0_4px_color-mix(in_oklch,var(--lume)_18%,transparent)]",
        )}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm leading-tight font-semibold">{view.title}</span>
        <span className="text-slab-muted block truncate text-xs">{view.detail}</span>
      </span>
      <span
        className={cn(
          "shrink-0 tabular-nums",
          view.mode === "resting" ? "figure text-2xl" : "text-slab-muted text-xs",
        )}
        aria-label={view.mode === "resting" ? "Rest left" : "Workout time"}
      >
        {isClient ? formatClock(view.seconds) : ""}
      </span>
      <ChevronRight className="text-slab-muted size-[18px] shrink-0" aria-hidden />
    </Link>
  );
}
