"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { Banner } from "@/lib/data/types";

export function HeroCarousel({ slides }: { slides: Banner[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (paused || count < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(t);
  }, [paused, count]);

  if (!count) return null;

  return (
    <section
      className="relative h-full overflow-hidden rounded-3xl bg-slate-900 shadow-card"
      aria-roledescription="carousel"
      aria-label="Featured offers"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex h-full transition-transform duration-700 ease-out" style={{ transform: `translateX(-${index * 100}%)` }}>
        {slides.map((s, i) => (
          <div
            key={s.id}
            className="relative aspect-[4/3] w-full shrink-0 sm:aspect-[16/8] lg:aspect-auto lg:h-full lg:min-h-[380px]"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}: ${s.title}`}
            aria-hidden={i !== index}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt="" className="absolute inset-0 h-full w-full object-cover object-[78%_center]" loading={i === 0 ? "eager" : "lazy"} />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent sm:bg-gradient-to-r sm:from-slate-950/70 sm:via-slate-950/30 sm:to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-5 pb-12 sm:max-w-[60%] sm:justify-center sm:p-10 lg:p-12">
              <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-marigold-200 ring-1 ring-white/25 backdrop-blur">{s.eyebrow}</span>
              <h2 className="mt-3 text-2xl font-extrabold leading-tight text-white sm:text-4xl lg:text-[2.6rem]">{s.title}</h2>
              <p className="mt-2 max-w-md text-sm text-slate-100/90 sm:text-base">{s.subtitle}</p>
              <Link href={s.ctaHref} tabIndex={i === index ? 0 : -1} className="btn-accent mt-5 w-fit px-5 py-3">
                {s.ctaLabel}
                <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        ))}
      </div>
      {count > 1 && (
        <>
          <button type="button" onClick={() => go(index - 1)} className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/80 p-2 text-slate-800 shadow hover:bg-white sm:block" aria-label="Previous slide">
            <ChevronLeft size={18} />
          </button>
          <button type="button" onClick={() => go(index + 1)} className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/80 p-2 text-slate-800 shadow hover:bg-white sm:block" aria-label="Next slide">
            <ChevronRight size={18} />
          </button>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                className={`h-2 rounded-full transition-all ${i === index ? "w-7 bg-marigold-400" : "w-2 bg-white/60 hover:bg-white"}`}
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === index}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
