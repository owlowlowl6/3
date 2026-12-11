"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export default function StorefrontHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const titleWords = copyRef.current?.querySelectorAll<HTMLElement>("[data-hero-word]");
      const button = copyRef.current?.querySelector<HTMLElement>("[data-hero-cta]");
      if (!titleWords?.length || !button) return;

      gsap.set(titleWords, { autoAlpha: 0, yPercent: 115, rotateX: -35 });
      gsap.set(button, { autoAlpha: 0, y: 18 });

      gsap.timeline({ delay: 0.12 })
        .to(titleWords, {
          autoAlpha: 1,
          yPercent: 0,
          rotateX: 0,
          duration: 0.9,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "transform",
        })
        .to(button, {
          autoAlpha: 1,
          y: 0,
          duration: 0.65,
          ease: "power2.out",
          clearProps: "transform,opacity,visibility",
        }, "-=0.35");
    });

    return () => media.revert();
  }, { scope: sectionRef });

  return (
    <section
      ref={sectionRef}
      className="relative isolate min-h-[62svh] w-full overflow-hidden sm:min-h-[78svh]"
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
        <source src="/videos/video-1.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-black/15" aria-hidden="true" />
      <div className="relative mx-auto flex min-h-[62svh] w-full max-w-7xl items-center px-5 py-16 sm:min-h-[78svh] sm:px-8 sm:py-24">
        <div ref={copyRef} className="flex flex-col items-start gap-5">
          <h1
            className="flex flex-wrap gap-x-[0.22em] text-3xl font-medium tracking-[-0.035em] text-white drop-shadow-lg sm:text-5xl lg:text-6xl"
            style={{ perspective: "900px" }}
          >
            <span className="inline-block overflow-hidden py-1"><span data-hero-word className="inline-block">Denim,</span></span>
            <span className="inline-block overflow-hidden py-1"><span data-hero-word className="inline-block">Defined.</span></span>
          </h1>
          <Link
            href="#collection"
            data-hero-cta
            className="inline-flex items-center gap-3 rounded-full border border-white/55 bg-white/15 px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-black/15 backdrop-blur-md transition-[background-color,border-color,box-shadow] hover:border-white/80 hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            Explore collection <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
