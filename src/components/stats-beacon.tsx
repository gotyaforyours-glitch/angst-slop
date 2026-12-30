"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { VIEW_SECONDS, finishSeconds, looksAutomated } from "@/lib/stats-filter";

const trackRef = makeFunctionReference<
  "mutation",
  {
    kind: "view" | "finish" | "event";
    storySlug?: string;
    chapterSlug?: string;
    event?: string;
    newVisitor?: boolean;
    source?: string;
    device?: string;
  },
  null
>("public:track");

/** Set on any device where Chloe opens the admin; that browser is never counted. */
export const NO_TRACK_KEY = "sc-no-track";

function sourceFromReferrer(): string {
  const from = new URLSearchParams(window.location.search).get("from");
  if (from) return from;
  const ref = document.referrer;
  if (!ref) return "direct";
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "");
    if (host === window.location.hostname) return "direct";
    if (/facebook|fb\.|messenger/.test(host)) return "facebook";
    if (/instagram/.test(host)) return "instagram";
    if (/google\./.test(host)) return "google";
    if (/discord/.test(host)) return "discord";
    if (/t\.co$|twitter|x\.com/.test(host)) return "x";
    if (/tiktok/.test(host)) return "tiktok";
    return "other";
  } catch {
    return "other";
  }
}

function parse(path: string) {
  const m = path.match(/^\/stories\/([^/]+)(?:\/chapters\/([^/]+))?/);
  return { storySlug: m?.[1], chapterSlug: m?.[2] };
}

export function StatsBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_CONVEX_URL;
    if (!url) return;
    if (!pathname || pathname.startsWith("/preview")) return;
    if (looksAutomated(navigator.userAgent, navigator.webdriver)) return;
    if (localStorage.getItem(NO_TRACK_KEY)) return;
    const client = new ConvexHttpClient(url);
    const track = (args: Parameters<typeof client.mutation<typeof trackRef>>[1]) =>
      client.mutation(trackRef, args);
    const { storySlug, chapterSlug: pathChapter } = parse(pathname);
    // One-shots show their text on the story page itself.
    let chapterSlug = pathChapter;
    function findOneShot() {
      if (chapterSlug || !storySlug) return;
      chapterSlug =
        document.querySelector("[data-one-shot-chapter]")?.getAttribute("data-one-shot-chapter") ??
        undefined;
    }

    // Remember the source right away, so a quick first page doesn't lose ?from=.
    const source = sessionStorage.getItem("sc-src") ?? sourceFromReferrer();
    sessionStorage.setItem("sc-src", source);

    let seconds = 0;
    let viewed = false;
    let finished = false;
    let reachedEnd = false;

    function checkEnd() {
      if (reachedEnd || !chapterSlug) return;
      const prose = document.querySelector(".reader-prose");
      if (prose && prose.getBoundingClientRect().bottom < window.innerHeight + 80) reachedEnd = true;
    }

    // Only time with the page actually on screen counts.
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      seconds += 1;
      findOneShot();
      if (!viewed && seconds >= VIEW_SECONDS) {
        viewed = true;
        const today = new Date().toISOString().slice(0, 10);
        const newVisitor = localStorage.getItem("sc-seen") !== today;
        if (newVisitor) localStorage.setItem("sc-seen", today);
        void track({
          kind: "view",
          storySlug,
          chapterSlug,
          newVisitor,
          source,
          device: window.innerWidth < 768 ? "phone" : "computer",
        }).catch(() => {});
      }
      checkEnd();
      if (!finished && reachedEnd && chapterSlug) {
        const text = document.querySelector(".reader-prose")?.textContent ?? "";
        const words = text.split(/\s+/).filter(Boolean).length;
        if (seconds >= finishSeconds(words)) {
          finished = true;
          void track({ kind: "finish", storySlug, chapterSlug }).catch(() => {});
        }
      }
      if (viewed && (finished || !chapterSlug)) window.clearInterval(timer);
    }, 1000);

    // Opening redacted scenes / author's vision; clicking into a song player.
    function onToggle(event: Event) {
      const el = event.target as HTMLDetailsElement;
      if (!el.open) return;
      const kind = el.classList.contains("redacted") ? "redact" : el.classList.contains("story-vision") ? "vision" : null;
      if (kind) void track({ kind: "event", event: kind, storySlug, chapterSlug }).catch(() => {});
    }
    function onBlur() {
      const active = document.activeElement;
      if (active?.tagName === "IFRAME" && active.closest(".chapter-song")) {
        void track({ kind: "event", event: "song", storySlug, chapterSlug }).catch(() => {});
      }
    }
    window.addEventListener("scroll", checkEnd, { passive: true });
    document.addEventListener("toggle", onToggle, true);
    window.addEventListener("blur", onBlur);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("scroll", checkEnd);
      document.removeEventListener("toggle", onToggle, true);
      window.removeEventListener("blur", onBlur);
    };
  }, [pathname]);

  return null;
}
