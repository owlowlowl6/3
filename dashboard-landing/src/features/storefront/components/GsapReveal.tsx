"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Props = {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
};

export default function GsapReveal({
  children,
  className,
  delay = 0,
  y = 28,
}: Props) {
  const elementRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const element = elementRef.current;
      if (!element) return;

      gsap.fromTo(
        element,
        { autoAlpha: 0, y, filter: "blur(5px)" },
        {
          autoAlpha: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.85,
          delay,
          ease: "power3.out",
          scrollTrigger: {
            trigger: element,
            start: "top 94%",
            once: true,
          },
        },
      );
    });
    return () => media.revert();
  }, { scope: elementRef });

  return (
    <div ref={elementRef} className={className}>
      {children}
    </div>
  );
}
