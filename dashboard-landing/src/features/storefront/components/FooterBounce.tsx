"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  children: ReactNode;
  className?: string;
};

export default function FooterBounce({ children, className }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const section = sectionRef.current;
      const panel = panelRef.current;
      if (!section || !panel) return;

      gsap.set(panel, {
        autoAlpha: 0,
        y: -76,
        scale: 0.96,
        transformOrigin: "50% 100%",
      });

      const bounceIn = gsap.timeline({
        paused: true,
        onComplete: () => {
          gsap.set(panel, { clearProps: "transform,opacity,visibility" });
        },
      });

      bounceIn
        .to(panel, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.72,
          ease: "power3.out",
        })
        .to(panel, {
          y: -12,
          duration: 0.18,
          ease: "power2.out",
        })
        .to(panel, {
          y: 5,
          duration: 0.16,
          ease: "power2.in",
        })
        .to(panel, {
          y: -3,
          duration: 0.13,
          ease: "power2.out",
        })
        .to(panel, {
          y: 0,
          duration: 0.2,
          ease: "power2.inOut",
        });

      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top 88%",
        once: true,
        onEnter: () => bounceIn.play(),
      });

      return () => {
        trigger.kill();
        bounceIn.kill();
      };
    });

    return () => media.revert();
  }, { scope: sectionRef });

  return (
    <footer ref={sectionRef} className={className}>
      <div ref={panelRef}>{children}</div>
    </footer>
  );
}
