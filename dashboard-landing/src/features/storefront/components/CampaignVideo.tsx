"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function CampaignVideo() {
  const sectionRef = useRef<HTMLElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const sloganRef = useRef<HTMLHeadingElement>(null);
  const accentRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const section = sectionRef.current;
      const reveal = revealRef.current;
      const words = sloganRef.current?.querySelectorAll<HTMLElement>("[data-word]");
      const accent = accentRef.current;
      if (!section || !reveal || !words?.length || !accent) return;

      // The video stays visible. Only the reveal layer starts hidden, so it
      // cannot flash or finish before the section enters the viewport.
      gsap.set(reveal, { autoAlpha: 0, y: 64, scale: 0.975 });
      gsap.set(words, { autoAlpha: 0, y: 28, filter: "blur(7px)" });
      gsap.set(accent, { scaleX: 0, transformOrigin: "left center" });

      const timeline = gsap.timeline({
        paused: true,
        defaults: { overwrite: "auto" },
        onComplete: () => {
          gsap.set(reveal, { clearProps: "transform,opacity,visibility" });
        },
      });

      timeline
        .to(reveal, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 1.15,
          ease: "power3.out",
        })
        .to(
          words,
          {
            autoAlpha: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 0.8,
            stagger: 0.14,
            ease: "power3.out",
            clearProps: "transform,filter,opacity,visibility",
          },
          "-=0.55",
        )
        .to(
          accent,
          {
            scaleX: 1,
            duration: 0.65,
            ease: "power2.out",
          },
          "-=0.35",
        );

      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top 82%",
        once: true,
        onEnter: () => timeline.play(),
      });

      return () => {
        trigger.kill();
        timeline.kill();
      };
    });

    return () => media.revert();
  }, { scope: sectionRef });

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
      <div
        ref={revealRef}
        className="relative mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 sm:py-28"
      >
        <div className="inline-flex max-w-full flex-col items-start gap-5">
          <h2
            ref={sloganRef}
            className="flex flex-wrap gap-x-[0.22em] text-4xl font-semibold tracking-[-0.045em] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)] sm:text-6xl lg:text-7xl"
          >
            <span className="inline-block overflow-hidden py-1"><span data-word className="inline-block">Made</span></span>
            <span className="inline-block overflow-hidden py-1"><span data-word className="inline-block">to</span></span>
            <span className="inline-block overflow-hidden py-1"><span data-word className="inline-block">Move.</span></span>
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
