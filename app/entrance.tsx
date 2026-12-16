"use client";

import {
  createContext, useCallback, useContext, useLayoutEffect, useRef, useState,
  type ReactNode,
} from "react";
import { BrandedLoader, ReloadPage } from "./brand";

const Ready = createContext<() => void>(() => {});

// The streamed route can finish hydrating after its layout.
export function usePageReady() {
  const ready = useContext(Ready);
  useLayoutEffect(ready, [ready]);
}

async function playEntrance(loader: HTMLElement, logo: HTMLImageElement, onLeave: () => void) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // The CSS sequence starts before hydration. Let its first stroke finish on
  // fast loads, but never start another cycle just because the page is ready.
  const stroke = loader.querySelector(".brand-rule > span")?.getAnimations()[0];
  if (stroke?.effect && (stroke.effect.getComputedTiming().currentIteration ?? 0) < 1) {
    stroke.effect.updateTiming({ iterations: 1 });
    await stroke.finished;
  }

  const mark = loader.querySelector<HTMLImageElement>(".brand-mark");
  const lockup = loader.querySelector<HTMLElement>(".brand-lockup");
  if (!mark || !lockup || !mark.naturalWidth || !logo.naturalWidth ||
      !mark.animate || getComputedStyle(loader).visibility === "hidden") return;

  const start = lockup.getBoundingClientRect();
  const end = logo.getBoundingClientRect();
  if (!start.width || !end.width) return;
  const dx = end.left + end.width / 2 - start.left - start.width / 2;
  const dy = end.top + end.height / 2 - start.top - start.height / 2;
  const scale = end.width / start.width;
  const duration = 560;

  // The header reserves its final space from the first paint.
  const landing = `translate(${dx}px, ${dy}px) scale(${scale})`;
  const flight = mark.animate(
    [
      { transform: "none", opacity: 1, easing: "cubic-bezier(.4, .02, .16, 1)" },
      { transform: landing, opacity: 1, offset: .83 },
      { transform: landing, opacity: 0 },
    ],
    { duration, fill: "forwards" },
  );
  loader.style.setProperty("--flight", duration + "ms");
  logo.animate([{ opacity: 0 }, { opacity: 1 }], {
    delay: duration * .8, duration: duration * .13, fill: "backwards",
  });
  // Reveal the title only once the mark has cleared the line of type.
  const sheet = logo.closest(".sheet");
  sheet?.querySelector(".masthead")?.animate([{ opacity: 0 }, { opacity: 1 }], {
    delay: duration * .6, duration: duration * .36, fill: "backwards",
  });
  sheet?.animate(
    [{ transform: "translateY(6px)" }, { transform: "translateY(0)" }],
    { delay: duration * .36, duration: duration * .52, easing: "ease-out", fill: "backwards" },
  );
  onLeave();
  await flight.finished;
}

export default function Entrance({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<"loading" | "leaving" | "ready">("loading");
  const started = useRef(false);

  const ready = useCallback(() => {
    if (started.current) return;
    started.current = true;
    const loader = document.querySelector<HTMLElement>(".brand-loader");
    const logo = document.querySelector<HTMLImageElement>(".hall-logo");
    const finish = () => setPhase("ready");
    if (!loader || !logo) return finish();

    playEntrance(loader, logo, () => setPhase("leaving")).then(finish, finish);
  }, []);

  return (
    <Ready.Provider value={ready}>
      {phase !== "ready" && (
        <div className="entrance" data-phase={phase} aria-hidden={phase === "leaving"}>
          <BrandedLoader />
          <div className="startup-recovery route-message">
            <p role="alert">يستغرق تحميل الصفحة وقتًا أطول من المعتاد.</p>
            <ReloadPage />
          </div>
        </div>
      )}
      {children}
    </Ready.Provider>
  );
}
