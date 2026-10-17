"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { whenAppReady } from "@/components/app-ready";

gsap.registerPlugin(ScrollTrigger);

// 页面滚动发生在 (site) layout 的 <main> 里，ScrollTrigger 默认只看 window，会漏掉触发点
function scrollAncestor(el: HTMLElement): HTMLElement | null {
  let node = el.parentElement;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight
    )
      return node;
    node = node.parentElement;
  }
  return null;
}

type FadeContentProps = {
  children: ReactNode;
  container?: string | HTMLElement;
  blur?: boolean;
  duration?: number;
  delay?: number;
  ease?: string;
  threshold?: number;
  initialOpacity?: number;
  disappearAfter?: number;
  disappearDuration?: number;
  disappearEase?: string;
  onComplete?: () => void;
  onDisappearanceComplete?: () => void;
  className?: string;
  style?: CSSProperties;
};

export default function FadeContent({
  children,
  container,
  blur = false,
  duration = 1000,
  ease = "power2.out",
  delay = 0,
  threshold = 0.1,
  initialOpacity = 0,
  disappearAfter = 0,
  disappearDuration = 0.5,
  disappearEase = "power2.in",
  onComplete,
  onDisappearanceComplete,
  className = "",
  style,
}: FadeContentProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let cleanup: (() => void) | null = null;

    // 封面还盖着的时候入场动画会在幕后跑完，所以等揭幕信号再挂触发器
    const arm = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(el, { autoAlpha: 1, filter: "blur(0px)" });
        return;
      }

      const scrollerTarget =
        typeof container === "string"
          ? document.querySelector(container)
          : container || scrollAncestor(el);

      const startPct = (1 - threshold) * 100;
      const getSeconds = (val: number) =>
        typeof val === "number" && val > 10 ? val / 1000 : val;

      gsap.set(el, {
        autoAlpha: initialOpacity,
        filter: blur ? "blur(10px)" : "blur(0px)",
        willChange: "opacity, filter, transform",
      });

      const tl = gsap.timeline({
        paused: true,
        delay: getSeconds(delay),
        onComplete: () => {
          // 入场结束后把 blur 与 will-change 摘掉，别留常驻合成层；触发器用过即弃
          gsap.set(el, { clearProps: "filter,willChange" });
          st.kill();
          onComplete?.();
          if (disappearAfter > 0) {
            gsap.to(el, {
              autoAlpha: initialOpacity,
              filter: blur ? "blur(10px)" : "blur(0px)",
              delay: getSeconds(disappearAfter),
              duration: getSeconds(disappearDuration),
              ease: disappearEase,
              onComplete: () => onDisappearanceComplete?.(),
            });
          }
        },
      });

      tl.to(el, {
        autoAlpha: 1,
        filter: "blur(0px)",
        duration: getSeconds(duration),
        ease,
      });

      const st = ScrollTrigger.create({
        trigger: el,
        scroller: scrollerTarget || window,
        start: `top ${startPct}%`,
        once: true,
        onEnter: () => tl.play(),
      });

      cleanup = () => {
        st.kill();
        tl.kill();
        gsap.killTweensOf(el);
      };
    };

    const unsubscribe = whenAppReady(arm);

    return () => {
      unsubscribe();
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}
