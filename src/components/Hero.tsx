"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, MapPin, MessageCircle } from "lucide-react";
import { ButterflyFlight } from "@/components/hero/ButterflyFlight";
import { HeroButterfly } from "@/components/hero/HeroButterfly";
import { useClinicLocation } from "@/components/LocationProvider";
import { Button } from "@/components/ui/Button";
import { clinicHoursLabel, clinicInfo, emergencyPrefillMessage, heroSubhead } from "@/data/mockData";
import { SEDES } from "@/data/sedes";
import { buildWhatsAppUrl, scrollToId } from "@/lib/utils";

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);
  const [heroInView, setHeroInView] = useState(true);
  const { location, locationId } = useClinicLocation();
  const whatsappHref = buildWhatsAppUrl(
    clinicInfo.whatsappNumber,
    `${emergencyPrefillMessage} ${location.city}.`,
  );

  const onIntersect = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => setHeroInView(entry.isIntersecting),
      { rootMargin: "200px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => onIntersect(), [onIntersect]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-heading"
      className="bg-black text-white"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 min-[900px]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] min-[900px]:gap-12 min-[900px]:py-20 sm:px-6">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-lime-500">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span className="min-w-0 sm:min-w-[18rem]">
              {location.city} · {location.addressLines[0]}
            </span>
          </p>
          <h1
            id="hero-heading"
            className="mt-5 text-balance font-serif text-[clamp(44px,11vw,112px)] font-medium leading-none tracking-[-0.02em] text-white"
          >
            Atrévete a <em className="italic text-lime-500">Sonreír</em>
          </h1>
          <p className="mt-5 max-w-[40rem] text-[17px] leading-relaxed text-white/85">{heroSubhead}</p>
          <div className="mt-7 flex flex-col gap-3 max-[480px]:[&_a]:w-full max-[480px]:[&_button]:w-full min-[481px]:flex-row">
            <Button
              variant="primary"
              size="lg"
              className="min-[481px]:min-w-[12.632rem]"
              onClick={() => scrollToId("booking")}
            >
              <span className="inline-block min-w-[7.507rem] text-center">Agendar cita</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Button>
            <a
              id="hero-emergency"
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-white/50 px-7 text-sm font-semibold uppercase tracking-[0.06em] text-white hover:bg-white/10 min-[481px]:min-w-[16.901rem]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="inline-block min-w-[11.776rem] text-center">{SEDES[locationId].whatsappCta}</span>
            </a>
          </div>
          <p className="mt-4 max-w-[36rem] text-sm text-white/70">{clinicHoursLabel}</p>
        </div>
        <div className="flex justify-center">
          <div id="hero-butterfly" className="butterfly-stage">
            <ButterflyFlight>
              <HeroButterfly
                pointerRef={pointerRef}
                scrollRef={scrollRef}
                visible={heroInView}
                awake={heroInView}
              />
            </ButterflyFlight>
          </div>
        </div>
      </div>
    </section>
  );
}
