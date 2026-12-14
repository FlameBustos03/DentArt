"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, MessageCircle } from "lucide-react";
import { BrandLockup } from "@/components/BrandLockup";
import { CinematicButterfly } from "@/components/CinematicButterfly";
import { HeroButterfly } from "@/components/hero/HeroButterfly";
import { HeroDepthCards } from "@/components/hero/HeroDepthCards";
import { LocationSwitch } from "@/components/LocationSwitch";
import { useClinicLocation } from "@/components/LocationProvider";
import { Button } from "@/components/ui/Button";
import {
  clinicInfo,
  emergencyPrefillMessage,
  heroSubhead,
  heroImages,
} from "@/data/mockData";
import { SEDES } from "@/data/sedes";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { buildWhatsAppUrl, scrollToId } from "@/lib/utils";

export function Hero() {
  const dockRef = useRef<HTMLSpanElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);
  const [lockupVisible, setLockupVisible] = useState(false);
  const [heroInView, setHeroInView] = useState(true);
  const onSettled = useCallback(() => setLockupVisible(true), []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setHeroInView(entry.isIntersecting),
      { rootMargin: "200px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);
  const reducedMotion = usePrefersReducedMotion();
  const { location, locationId } = useClinicLocation();
  const whatsappHref = buildWhatsAppUrl(
    clinicInfo.whatsappNumber,
    `${emergencyPrefillMessage} ${location.city}.`,
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden bg-ink-900 text-white"
    >
      <Image
        src={heroImages.portrait.src}
        alt=""
        fill
        priority
        className="object-cover"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-ink-veil" />
      <div className="hero-ambient" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent" />

      <CinematicButterfly targetRef={dockRef} onSettled={onSettled} />

      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1fr)_11rem] md:py-16 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:py-20">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.55 }}
          className="relative z-10 order-2 min-w-0 max-w-3xl md:order-1"
        >
          <BrandLockup dockRef={dockRef} showLockup={lockupVisible} size="hero" />
          <h1 id="hero-heading" className="mt-4 text-balance font-serif text-4xl leading-tight text-white md:text-5xl">
            {clinicInfo.slogan}
          </h1>
          <motion.p
            data-hero-exclude
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.5, delay: 0.15 }}
            className="mt-6 max-w-xl text-base text-white/85 sm:text-lg"
          >
            {heroSubhead}
          </motion.p>
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.5, delay: 0.28 }}
          >
            <LocationSwitch tone="hero" className="mt-6 w-full sm:w-auto" />
          </motion.div>
          <motion.div
            data-hero-exclude
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.5, delay: 0.4 }}
            className="mt-8 flex w-full flex-col gap-3 sm:flex-row">
            <Button
              variant="primary"
              size="lg"
              className="w-full sm:w-auto"
              onClick={() => scrollToId("booking")}
            >
              Agendar cita
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <a
              id="hero-emergency"
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-lime-500/80 px-7 py-3.5 text-center text-xs uppercase tracking-[0.12em] text-white hover:bg-white/10 sm:w-auto sm:text-sm"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {SEDES[locationId].whatsappCta} ({clinicInfo.phoneDisplay})
            </a>
          </motion.div>
        </motion.div>
        <div className="order-1 flex flex-col items-center gap-4 md:order-2 md:items-stretch">
          <div className="relative h-36 w-36 md:h-40 md:w-40 lg:mx-auto lg:h-52 lg:w-52">
            <HeroButterfly
              pointerRef={pointerRef}
              scrollRef={scrollRef}
              visible={heroInView}
              awake={heroInView}
            />
          </div>
          <HeroDepthCards />
        </div>
      </div>
    </section>
  );
}
