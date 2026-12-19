import { Clock, MessageCircle, Phone } from "lucide-react";
import {
  clinicHoursLabel,
  clinicInfo,
  conciergePrefillMessage,
  locationsIntro,
} from "@/data/mockData";
import { contactoCopy } from "@/data/phase3";
import { Reveal } from "@/components/ui/Reveal";
import { buildWhatsAppUrl, cn } from "@/lib/utils";

export function Hours({
  id = "horarios",
  heading = "Horarios y urgencias",
  headingId = "hours-heading",
  intro = locationsIntro,
  variant = "home",
  className,
}: {
  id?: string;
  heading?: string;
  headingId?: string;
  intro?: string;
  variant?: "home" | "contact";
  className?: string;
}) {
  const whatsappHref = buildWhatsAppUrl(clinicInfo.whatsappNumber, conciergePrefillMessage);

  if (variant === "contact") {
    return (
      <section
        id={id}
        aria-labelledby={headingId}
        className={cn("section-band hash-target bg-white", className)}
      >
        <div className="section-x">
          <h2 id={headingId} className="type-section">
            {heading}
          </h2>
          <article className="card-lift mt-8 rounded-2xl border border-black/10 bg-mist p-6">
            <p className="flex items-start gap-2 text-ink-900">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-lime-800" aria-hidden="true" />
              <span>
                <span className="block">{contactoCopy.weekdayHours}</span>
                <span className="mt-2 block">{contactoCopy.saturdayHours}</span>
              </span>
            </p>
          </article>
        </div>
      </section>
    );
  }

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn("band-ink stack-surface bg-black py-16 text-white md:py-24", className)}
    >
      <div className="section-x">
        <Reveal>
          <p className="text-xs uppercase tracking-[0.2em] text-lime-500">Horarios</p>
          <h2 id={headingId} className="type-section mt-3 text-white">
            {heading}
          </h2>
          {intro ? <p className="type-body mt-4 max-w-2xl">{intro}</p> : null}
        </Reveal>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Reveal delay={0.08} className="min-w-0">
            <article className="card-lift h-full rounded-2xl border border-black/10 bg-mist p-6">
              <p className="flex items-start gap-2 text-ink-900">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-lime-800" aria-hidden="true" />
                <span className="type-card">{clinicHoursLabel}</span>
              </p>
            </article>
          </Reveal>
          <Reveal delay={0.16} className="min-w-0">
            <article className="card-lift h-full rounded-2xl border border-black/10 bg-mist p-6">
              <p className="flex items-start gap-2 text-sm text-ink-800">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-lime-800" aria-hidden="true" />
                <span>
                  Tel/WA:{" "}
                  <a href={`tel:${clinicInfo.phoneTel}`} className="text-link">
                    {clinicInfo.phoneDisplay}
                  </a>
                  {" · "}
                  <a href={`mailto:${clinicInfo.email}`} className="text-link">
                    {clinicInfo.email}
                  </a>
                </span>
              </p>
              <p className="mt-4">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="text-link inline-flex min-h-11 items-center gap-2 text-sm"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp {clinicInfo.phoneDisplay}
                </a>
              </p>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
