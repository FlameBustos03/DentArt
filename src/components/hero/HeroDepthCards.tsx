"use client";

import { MapPin, Shield } from "lucide-react";

/** Glass notes that share the butterfly's column. In flow, so they cannot cover it. */
export function HeroDepthCards() {
  return (
    <div className="hidden w-full flex-col gap-3 lg:flex" aria-hidden="true">
      <article className="hero-depth-card rounded-2xl px-4 py-3">
        <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-lime-400">
          <MapPin className="h-3.5 w-3.5" />
          Dos sedes
        </p>
        <p className="mt-1 min-w-0 break-words font-serif text-lg text-white">Poza Rica y Villahermosa</p>
      </article>
      <article className="hero-depth-card rounded-2xl px-4 py-3">
        <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-lime-400">
          <Shield className="h-3.5 w-3.5" />
          Más de 16 años
        </p>
        <p className="mt-1 font-serif text-lg text-white">Cuidado definido en consulta</p>
      </article>
    </div>
  );
}
