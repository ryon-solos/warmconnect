import { useLayoutEffect, useRef } from "react";

const REVEAL_SELECTOR = "[data-reveal], .stagger-in";
const AUTO_SELECTOR = "main .space-y-6 > *, main .space-y-7 > *";

/**
 * Scroll-linked polish:
 * - reveals [data-reveal], .stagger-in and the top-level blocks of workspace pages
 *   as they enter the viewport (progressive enhancement; content stays visible if
 *   JS/IntersectionObserver or motion is unavailable)
 * - renders a slim gradient scroll-progress bar above the sticky header
 */
export function ScrollEffects() {
  const progressRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.dataset.scrollReveal !== "on") return;
    if (!("IntersectionObserver" in window)) {
      root.removeAttribute("data-scroll-reveal");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          target.dataset.revealed = "";
          observer.unobserve(target);
        }
      },
      { rootMargin: "0px 0px -7% 0px", threshold: 0.01 },
    );

    const observed = new WeakSet<Element>();

    const register = (element: Element) => {
      if (!(element instanceof HTMLElement)) return;
      if (observed.has(element) || element.dataset.revealed !== undefined) return;
      if (element.closest("[data-no-reveal]")) return;

      if (element.matches(REVEAL_SELECTOR)) {
        observed.add(element);
        observer.observe(element);
        return;
      }

      if (element.matches(AUTO_SELECTOR)) {
        if (element.matches("[data-reveal], .stagger-in")) return;
        element.dataset.autoReveal = "";
        observed.add(element);
        observer.observe(element);
      }
    };

    const scan = (scope: ParentNode = document) => {
      scope.querySelectorAll(REVEAL_SELECTOR).forEach(register);
      scope.querySelectorAll(AUTO_SELECTOR).forEach(register);
      if (scope instanceof Element && (scope.matches(REVEAL_SELECTOR) || scope.matches(AUTO_SELECTOR))) {
        register(scope);
      }
    };

    scan();

    const mutation = new MutationObserver((mutations) => {
      for (const record of mutations) {
        for (const node of record.addedNodes) {
          if (node instanceof Element) scan(node);
        }
      }
    });
    mutation.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutation.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const bar = progressRef.current;
    if (!bar) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.clipPath = `inset(0 ${(1 - progress) * 100}% 0 0)`;
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    let resizeObserver: ResizeObserver | undefined;
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(schedule);
      resizeObserver.observe(document.body);
    }

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resizeObserver?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[75] h-[3px] overflow-hidden"
    >
      <div
        ref={progressRef}
        className="h-full w-full bg-gradient-to-r from-pine-600 via-ember-400 to-gold-300 shadow-[0_0_14px_rgba(196,113,42,0.5)] transition-[clip-path] duration-75 ease-out"
        style={{ clipPath: "inset(0 100% 0 0)" }}
      />
    </div>
  );
}
