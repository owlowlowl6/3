"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Props = {
  children: ReactNode;
  className?: string;
};

export default function FooterBounce({ children, className }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const motionRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const section = sectionRef.current;
        const motionLayer = motionRef.current;
        if (!section || !motionLayer) return;

        // Keep the glass panel fully painted; only its position and scale animate.
        gsap.set(motionLayer, {
          y: 132,
          scale: 0.97,
          transformOrigin: "center bottom",
          force3D: true,
        });

        const springIn = gsap.to(motionLayer, {
          y: 0,
          scale: 1,
          duration: 1.5,
          ease: "elastic.out(1, 0.48)",
          paused: true,
          onComplete: () => {
            gsap.set(motionLayer, {
              clearProps: "transform,willChange",
            });
          },
        });

        let hasPlayed = false;
        const observer = new IntersectionObserver(
          (entries) => {
            const enteredViewport = entries.some(
              (entry) => entry.isIntersecting,
            );

            if (!enteredViewport || hasPlayed) return;

            hasPlayed = true;
            observer.disconnect();
            springIn.play(0);
          },
          {
            root: null,
            rootMargin: "0px",
            threshold: 0,
          },
        );

        observer.observe(section);

        return () => {
          observer.disconnect();
          springIn.kill();
        };
      });

      return () => media.revert();
    },
    { scope: sectionRef },
  );

  return (
    <footer ref={sectionRef} className={className}>
      <div ref={motionRef} className="will-change-transform">
        {children}
      </div>
    </footer>
  );
}
