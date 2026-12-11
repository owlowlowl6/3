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

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const words = sloganRef.current?.querySelectorAll("[data-word]");
        if (!words?.length || !accentRef.current) return;

        gsap.set(words, {
          autoAlpha: 0,
          y: 90,
          rotateX: -55,
          scale: 0.88,
          filter: "blur(12px)",
          transformOrigin: "50% 100%",
        });
        gsap.set(accentRef.current, {
          scaleX: 0,
          transformOrigin: "left center",
        });

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 88%",
            once: true,
          },
        });

        timeline
          .to(words, {
            autoAlpha: 1,
            y: 0,
            rotateX: 0,
            scale: 1,
            filter: "blur(0px)",
            duration: 1.15,
            stagger: 0.22,
            ease: "back.out(1.35)",
          })
          .to(
            accentRef.current,
            {
              scaleX: 1,
              duration: 0.8,
              ease: "power3.out",
            },
            "-=0.55",
          );
      });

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
      <div className="absolute inset-0 bg-black/25" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="inline-flex max-w-full flex-col items-start gap-5">
          <h2
            ref={sloganRef}
            className="flex flex-wrap gap-x-[0.22em] text-4xl font-semibold tracking-[-0.045em] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)] sm:text-6xl lg:text-7xl"
            style={{ perspective: "800px" }}
          >
            <span className="inline-block overflow-hidden py-1">
              <span data-word className="inline-block">Made</span>
            </span>
            <span className="inline-block overflow-hidden py-1">
              <span data-word className="inline-block">to</span>
            </span>
            <span className="inline-block overflow-hidden py-1">
              <span data-word className="inline-block">Move.</span>
            </span>
          </h2>
          <div
            ref={accentRef}
            className="h-[2px] w-24 bg-white shadow-[0_0_14px_rgba(255,255,255,0.65)] sm:w-32"
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  );
}
