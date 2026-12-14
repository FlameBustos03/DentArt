import { Scale } from "lucide-react";
import { faqs, medicalDisclaimer } from "@/data/mockData";
import { Accordion } from "@/components/ui/Accordion";
import { Reveal } from "@/components/ui/Reveal";

export function FAQ() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="stack-surface bg-black py-16 text-white md:py-24">
      <div className="section-x">
        <Reveal>
          <p className="text-xs uppercase tracking-[0.2em] text-lime-500">Preguntas frecuentes</p>
          <h2 id="faq-heading" className="type-section mt-3 text-white">
            Respuestas claras
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85">
            Horarios, urgencias, seguros aceptados y el alcance del láser —en tono clínico, sin
            promesas de resultado.
          </p>
        </Reveal>
        <Reveal delay={0.1} amount={0.1} className="mt-8">
          <Accordion items={faqs} />
        </Reveal>
        <p className="mt-8 flex max-w-2xl items-start gap-2 text-[13px] leading-5 text-white/75">
          <Scale className="mt-0.5 h-4 w-4 shrink-0 text-lime-500" aria-hidden="true" />
          <span>{medicalDisclaimer}</span>
        </p>
      </div>
    </section>
  );
}
