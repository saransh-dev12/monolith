"use client";

import { useEffect } from "react";
import Lenis from "lenis";

import { gsap, ScrollTrigger } from "@/lib/gsap";
import { isFramed } from "@/lib/framed";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Native scrolling when framed (no extra frame loop) or motion is reduced.
    if (isFramed() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ScrollTrigger.refresh();
      let active = true;
      document.fonts?.ready.then(() => { if (active) ScrollTrigger.refresh(); }).catch(() => {});
      return () => { active = false; };
    }

    let active = true;
    const lenis = new Lenis({
      // High enough that the page settles within about a third of a second.
      lerp: 0.22,
      autoRaf: false,
      smoothWheel: true,
      syncTouch: false,
      stopInertiaOnNavigate: true,
    });

    const onScroll = () => ScrollTrigger.update();
    const onTick = (time: number) => lenis.raf(time * 1000);
    const refresh = () => {
      if (active) ScrollTrigger.refresh();
    };
    const resize = () => lenis.resize();

    lenis.on("scroll", onScroll);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);
    ScrollTrigger.addEventListener("refresh", resize);
    window.addEventListener("load", refresh);

    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    document.fonts?.ready.then(refresh).catch(() => {});

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("load", refresh);
      ScrollTrigger.removeEventListener("refresh", resize);
      gsap.ticker.remove(onTick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
