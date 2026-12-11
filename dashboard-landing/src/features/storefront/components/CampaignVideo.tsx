"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function CampaignVideo() {
  const sectionRef = useRef<HTMLElement>(null);
  const sloganRef = useRef<HTMLHeadingElement>(null);
  const accentRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
          motionOK: "(prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const { reduceMotion } = context.conditions as {
            reduceMotion: boolean;
            motionOK: boolean;
          };

          if (reduceMotion) {
            gsap.set([sloganRef.current, accentRef.current], {
              clearProps: "all",
            });
            return;
          }

          const timeline = gsap.timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 78%",
              once: true,
            },
          });

          timeline
            .fromTo(
              sloganRef.current,
              { autoAlpha: 0, y: 38, filter: "blur(10px)" },
              {
                autoAlpha: 1,
                y: 0,
                filter: "blur(0px)",
                duration: 1.05,
                ease: "power3.out",
              },
            )
            .fromTo(
              accentRef.current,
              { scaleX: 0, transformOrigin: "left center" },
              { scaleX: 1, duration: 0.65, ease: "power2.out" },
              "-=0.55",
            );
        },
      );

      return () => media.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      aria-label="ShZ campaign video"
      className="relative isolate flex min-h-[42svh] w-full items-center overflow-hidden sm:min-h-[68svh]"
    >
      <video
        className="absolute inset-0 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
      >
        <source src="/videos/video-2.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-black/20" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="inline-flex max-w-full flex-col items-start gap-4">
          <h2
            ref={sloganRef}
            className="text-3xl font-medium tracking-[-0.035em] text-white drop-shadow-lg sm:text-5xl lg:text-6xl"
          >
            Made to Move.
          </h2>
          <div
            ref={accentRef}
            className="h-px w-20 bg-white/85 shadow-sm sm:w-28"
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
}
