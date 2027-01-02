"use client";

import { useState, type ComponentType, type SVGProps } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Layers, SmilePlus, Sparkles, Zap } from "lucide-react";
import { PENDING_MARKERS, SEDES } from "@/data/sedes";
import { useClinicLocation } from "@/components/LocationProvider";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ServiceGlyph } from "@/components/ui/ServiceGlyph";
import { TiltCard } from "@/components/ui/TiltCard";
import { scrollToId } from "@/lib/utils";

const GROUP_ICONS: Record<string, ComponentType<SVGProps<SVGSVGElement>>> = {
  estetica: Sparkles,
  general: SmilePlus,
  protesis: Layers,
  imagen: Zap,
  laser: Zap,
};

export function ServicesCatalog() {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const { locationId } = useClinicLocation();
  const groups = SEDES[locationId].services;
  const rows = groups.flatMap((group) => group.items.map((name) => ({ group: group.name, name })));

  return (
    <section id="servicios" aria-labelledby="services-heading" className="bg-black py-16 text-white md:py-24">
      <div className="section-x">
        <motion.p
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="type-eyebrow-dark"
        >
          Servicios
        </motion.p>
        <motion.h2
          id="services-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="type-section mt-3 text-white"
        >
          Estética, general, prótesis y láser
        </motion.h2>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85">
          Tratamientos agrupados para que elijas con claridad. El láser apoya el tratamiento; no
          sustituye el diagnóstico.
        </p>

        <ul className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
          {groups.map((group, index) => {
            const Icon = GROUP_ICONS[group.id] ?? Sparkles;
            return (
              <motion.li
                key={group.id}
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={reduceMotion ? { duration: 0 } : { delay: index * 0.06 }}
              >
                <TiltCard className="h-full rounded-2xl border border-black/10 bg-white">
                  <div className="p-5 md:p-4">
                    <div className="flex items-center gap-3">
                      <ServiceGlyph icon={Icon} />
                      <h3 className="type-card">{group.name}</h3>
                    </div>
                    <ul className="mt-5 space-y-2">
                      {group.items.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-[15px] text-black/70">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime-800" aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                    {locationId === "villahermosa" ? (
                      <p className="type-caption mt-5">{PENDING_MARKERS.villahermosaServices}</p>
                    ) : null}
                  </div>
                </TiltCard>
              </motion.li>
            );
          })}
        </ul>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => setOpen(true)}>
            Ver catálogo
          </Button>
          <Button variant="ghost" className="border-white/50 text-white hover:bg-white/10" onClick={() => scrollToId("booking")}>
            Agendar cita
          </Button>
        </div>
      </div>

      <Modal open={open} title="Catálogo de servicios" onClose={() => setOpen(false)}>
        <ol className="divide-y divide-black/10 text-sm">
          {rows.map((row, index) => (
            <li key={`${row.group}-${row.name}`} className="flex items-baseline gap-3 py-2.5">
              <span className="w-6 shrink-0 text-black/70">{index + 1}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
                <span className="type-eyebrow sm:w-56 sm:shrink-0">{row.group}</span>
                <span className="text-ink-900">{row.name}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="type-caption mt-4">El láser no sustituye el diagnóstico clínico.</p>
        <Button
          variant="primary"
          className="mt-6"
          onClick={() => {
            setOpen(false);
            scrollToId("booking");
          }}
        >
          Agendar cita
        </Button>
      </Modal>
    </section>
  );
}
