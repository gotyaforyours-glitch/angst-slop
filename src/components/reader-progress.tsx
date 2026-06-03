"use client";

import { useEffect, useRef } from "react";

/** Thin reading-progress bar fixed to the top edge; tracks chapter prose scroll. */
export function ReaderProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const target = document.querySelector<HTMLElement>("[data-reader-progress-target]");
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      let progress = 0;

      if (target) {
        const rect = target.getBoundingClientRect();
        const top = rect.top + scrollTop;
        const bottom = top + rect.height;
        const end = Math.max(top, bottom - window.innerHeight);
        progress = end > top ? (scrollTop - top) / (end - top) : scrollTop >= top ? 1 : 0;
      }

      progress = Math.min(1, Math.max(0, progress));
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress})`;
      }
    };

    const onScroll = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, []);

  return (
    <div className="reader-progress" role="presentation">
      <div ref={barRef} className="reader-progress-bar" />
    </div>
  );
}
