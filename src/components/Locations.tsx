"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { useClinicLocation } from "@/components/LocationProvider";
import { LocationSwitch } from "@/components/LocationSwitch";
import { clinicHoursLabel, clinicInfo, locationsIntro } from "@/data/mockData";
import { PENDING_MARKERS, SEDES } from "@/data/sedes";
import type { ClinicLocation } from "@/types";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";

export function SedeMap({ location }: { location: ClinicLocation }) {
  const [loaded, setLoaded] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(location.mapQuery)}&z=15&hl=es&output=embed`;

  useEffect(() => {
    if (!loaded) {
      return;
    }
    frameRef.current?.focus();
  }, [loaded]);

  return (
    <div className="mt-5">
      <p className="text-sm text-black/70">{location.mapTitle}</p>
      <div className="sede-map relative mt-2 h-56 rounded-2xl border border-black/10 bg-mist">
        {loaded ? (
          <iframe
            ref={frameRef}
            title={location.mapTitle}
            src={mapSrc}
            tabIndex={-1}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin"
          />
        ) : (
          <button
            type="button"
            className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm font-medium text-ink-900"
            onClick={() => setLoaded(true)}
          >
            Cargar mapa de {location.city}
          </button>
        )}
      </div>
    </div>
  );
}

export function Locations() {
  const { locationId, locations, setLocationId } = useClinicLocation();

  return (
    <section
      id="sedes"
      aria-labelledby="locations-heading"
      className="relative z-0 isolate overflow-x-clip bg-ink-900 py-16 text-white md:py-20"
    >
      <div className="section-x">
        <Reveal className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="type-eyebrow-dark">Sedes</p>
            <h2 id="locations-heading" className="type-section mt-3 text-white">
              Poza Rica y Villahermosa
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-[1.625rem] text-white/85">{locationsIntro}</p>
          </div>
          <LocationSwitch tone="dark" className="max-w-full shrink sm:max-w-[20rem]" />
        </Reveal>

        <ul className="mt-10 grid gap-6 lg:grid-cols-2">
          {locations.map((location, index) => {
            const selected = location.id === locationId;
            return (
              <li key={location.id} className="min-w-0">
                <Reveal delay={index * 0.1} amount={0.1} className="h-full">
                <article
                  aria-labelledby={`location-${location.id}`}
                  className={cn(
                    "isolate min-w-0 overflow-hidden rounded-3xl border p-6 transition-colors",
                    selected
                      ? "border-lime-500 bg-mist shadow-sm"
                      : "border-white/15 bg-white hover:border-lime-500/50",
                  )}
                >
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <p className="text-xs uppercase tracking-[0.16em] text-lime-800">
                      {selected ? "Sede seleccionada" : "Sede"}
                    </p>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setLocationId(location.id)}
                      className={cn(
                        "min-h-11 min-w-0 max-w-full break-words rounded-full border px-3 py-2 text-center text-xs uppercase leading-tight tracking-[0.12em] transition-colors",
                        selected
                          ? "border-lime-500 bg-lime-500 text-ink-900"
                          : "border-black/15 text-ink-800 hover:border-lime-800 hover:text-lime-800",
                      )}
                    >
                      Elegir {location.city}
                    </button>
                  </div>
                  <h3
                    id={`location-${location.id}`}
                    className="type-card mt-2 min-w-0 text-balance break-words text-ink-900"
                  >
                    {SEDES[location.id].name}
                  </h3>
                  <p className="mt-2 text-sm text-black/70">{PENDING_MARKERS.postalCode}</p>
                  <p className="mt-2">
                    <a className="text-link inline-flex min-h-11 items-center text-sm" href={`/sedes/${location.id}`}>
                      Dentista en {location.city}
                    </a>
                  </p>
                  <p className="mt-3 flex items-start gap-2 text-black/75">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-lime-800" aria-hidden="true" />
                    <span>
                      {location.addressLines.map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </span>
                  </p>
                  <p className="mt-3 flex items-start gap-2 text-sm text-black/70">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-lime-800" aria-hidden="true" />
                    <span className="text-ink-900">{clinicHoursLabel}</span>
                  </p>
                  <p className="mt-3 flex items-center gap-2 text-sm text-ink-800">
                    <Phone className="h-4 w-4 text-lime-800" aria-hidden="true" />
                    {clinicInfo.phoneDisplay}
                  </p>
                  <p className="mt-2 flex items-center gap-2 text-sm text-ink-800">
                    <Mail className="h-4 w-4 text-lime-800" aria-hidden="true" />
                    {clinicInfo.email}
                  </p>
                  <SedeMap location={location} />
                </article>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
