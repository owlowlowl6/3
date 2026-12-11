"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export default function CampaignVideo() {
  const sectionRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const sloganRef = useRef<HTMLHeadingElement>(null);
  const accentRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mediaQuery = gsap.matchMedia();

    mediaQuery.add("(prefers-reduced-motion: no-preference)", () => {
      const section = sectionRef.current;
      const mediaLayer = mediaRef.current;
      const words = sloganRef.current?.querySelectorAll<HTMLElement>("[data-word]");
      const accent = accentRef.current;

      if (!section || !mediaLayer || !words?.length || !accent) return;

      // Keep the section's layout stable; only animate its visual layers.
      gsap.set(mediaLayer, { autoAlpha: 0, scale: 1.04, transformOrigin: "50% 50%" });
      gsap.set(words, { autoAlpha: 0, y: 30, filter: "blur(8px)" });
      gsap.set(accent, { scaleX: 0, transformOrigin: "left center" });

      const reveal = gsap.timeline({
        paused: true,
        defaults: { overwrite: "auto" },
        onComplete: () => {
          gsap.set([mediaLayer, words, accent], {
            clearProps: "transform,filter,opacity,visibility",
          });
        },
      });

      reveal
        .to(mediaLayer, {
          autoAlpha: 1,
          scale: 1,
          duration: 1.2,
          ease: "power3.out",
        })
        .to(
          words,
          {
            autoAlpha: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 0.75,
            stagger: 0.13,
            ease: "power3.out",
          },
          "-=0.45",
        )
        .to(
          accent,
          {
            scaleX: 1,
            duration: 0.6,
            ease: "power2.out",
          },
          "-=0.3",
        );

      let hasPlayed = false;
      let observer: IntersectionObserver | null = null;

      const playReveal = () => {
        if (hasPlayed) return;
        hasPlayed = true;
        observer?.disconnect();
        reveal.play(0);
      };

      if ("IntersectionObserver" in window) {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              playReveal();
            }
          },
          {
            root: null,
            rootMargin: "0px",
            threshold: 0,
          },
        );

        observer.observe(section);
      } else {
        // Graceful fallback for browsers without IntersectionObserver.
        playReveal();
      }

      return () => {
        observer?.disconnect();
        reveal.kill();
      };
    });

    return () => mediaQuery.revert();
  }, { scope: sectionRef });

  return (
    <section
      ref={sectionRef}
      aria-label="ShZ campaign video"
      className="relative isolate flex min-h-[42svh] w-full items-center overflow-hidden sm:min-h-[68svh]"
    >
      <div ref={mediaRef} className="absolute inset-0">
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
      </div>
      <div className="relative mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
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
