"use client";

import { useEffect } from "react";

// Browsers restore the scroll position on back/forward, but only against the page as
// it is at that moment. When a Server Action has called refresh() (rating, liking…),
// Next drops its cached pages, so going back renders a short loading skeleton first:
// the browser clamps the scroll to it, and scroll anchoring then pins the footer as the
// real content streams in above, leaving you at the very bottom. This remembers each
// page's scroll and, on back/forward, holds it until the page is tall enough.

const STORAGE_KEY = "lusic-scroll";
const GIVE_UP_MS = 5000;

const pageKey = () => location.pathname + location.search;

function readPositions(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function ScrollRestorer() {
  useEffect(() => {
    const positions = readPositions();
    let restoring = false;
    let frame = 0;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;

    const persist = () => {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
      } catch {
        // storage full or blocked: positions still work for this page load
      }
    };

    const onScroll = () => {
      if (restoring) return;
      positions[pageKey()] = window.scrollY;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(persist, 200);
    };

    const stopRestoring = () => {
      if (!restoring) return;
      restoring = false;
      cancelAnimationFrame(frame);
      document.documentElement.style.removeProperty("overflow-anchor");
      positions[pageKey()] = window.scrollY;
    };

    const onPopState = () => {
      const target = positions[pageKey()];
      if (!target) return;
      stopRestoring();
      restoring = true;
      document.documentElement.style.overflowAnchor = "none";
      const started = performance.now();
      let settledFrames = 0;

      const tick = () => {
        if (!restoring) return;
        const reachable = document.documentElement.scrollHeight - window.innerHeight >= target;
        if (reachable && Math.abs(window.scrollY - target) > 1) window.scrollTo(0, target);
        // Keep holding a little after reaching it, in case more content streams in.
        settledFrames = reachable ? settledFrames + 1 : 0;
        if (settledFrames > 30 || performance.now() - started > GIVE_UP_MS) return stopRestoring();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    // Any scrolling by the user cancels the restore.
    const userInput = ["wheel", "touchstart", "keydown", "mousedown"] as const;
    userInput.forEach((type) => window.addEventListener(type, stopRestoring, { passive: true }));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPopState);
    return () => {
      userInput.forEach((type) => window.removeEventListener(type, stopRestoring));
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPopState);
      stopRestoring();
      clearTimeout(saveTimer);
      persist();
    };
  }, []);

  return null;
}
