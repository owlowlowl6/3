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

  useGSAP(() => {
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const section = sectionRef.current;
      const motionLayer = motionRef.current;
      if (!section || !motionLayer) return;

      // Only move the wrapper. Keep the glass panel's opacity and
      // backdrop-filter untouched so its blur is present from first paint.
      gsap.set(motionLayer, { y: -42, force3D: true });

      const bounceIn = gsap.timeline({
        paused: true,
        onComplete: () => {
          gsap.set(motionLayer, { clearProps: "transform,willChange" });
        },
      });

      bounceIn
        .to(motionLayer, {
          y: 0,
          duration: 0.78,
          ease: "back.out(1.35)",
        })
        .to(motionLayer, {
          y: -8,
          duration: 0.16,
          ease: "power2.out",
        })
        .to(motionLayer, {
          y: 3,
          duration: 0.18,
          ease: "power2.inOut",
        })
        .to(motionLayer, {
          y: -1,
          duration: 0.14,
          ease: "power2.out",
        })
        .to(motionLayer, {
          y: 0,
          duration: 0.2,
          ease: "power2.inOut",
        });

      let hasPlayed = false;
      const observer = new IntersectionObserver(
        (entries) => {
          const isClearlyVisible = entries.some(
            (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.25,
          );

          if (!isClearlyVisible || hasPlayed) return;

          hasPlayed = true;
          observer.disconnect();
          bounceIn.play(0);
        },
        {
          root: null,
          rootMargin: "0px",
          threshold: [0, 0.25, 0.4],
        },
      );

      observer.observe(section);

      return () => {
        observer.disconnect();
        bounceIn.kill();
      };
    });

    return () => media.revert();
  }, { scope: sectionRef });

  return (
    <footer ref={sectionRef} className={className}>
      <div ref={motionRef} className="will-change-transform">
        {children}
      </div>
    </footer>
  );
}
