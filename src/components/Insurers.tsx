import Image from "next/image";
import type { StaticImageData } from "next/image";
import {
  corporatePlans,
  insurers,
  insurersHelper,
  insurersIntro,
  insurersMicrocopy,
  plansFooter,
  plansIntro,
} from "@/data/mockData";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";

/** ~160×80 tiles; native brand colors; no grayscale / lime overlay. */
function LogoTile({
  image,
  alt = "",
  fit = "contain",
  padded = true,
}: {
  image: StaticImageData;
  alt?: string;
  fit?: "contain" | "cover";
  padded?: boolean;
}) {
  const decorative = alt.length === 0;
  return (
    <div
      aria-hidden={decorative || undefined}
      className={cn(
        "relative h-20 w-40 overflow-hidden rounded-2xl border border-black/10 bg-white",
        "logo-tile",
        "motion-reduce:transform-none",
      )}
    >
      <Image
        src={image}
        alt={alt}
        fill
        className={
          fit === "cover" ? "object-cover object-center" : padded ? "object-contain p-2.5" : "object-contain"
        }
        sizes="160px"
      />
    </div>
  );
}

export function InsurerGrid({
  heading = "Seguros dentales",
  headingId = "insurers-heading",
  showEyebrow = true,
  intro = insurersIntro,
}: {
  heading?: string;
  headingId?: string;
  showEyebrow?: boolean;
  intro?: string;
}) {
  return (
    <div>
      <Reveal>
        {showEyebrow ? <p className="type-eyebrow">Seguros</p> : null}
        <h2 id={headingId} className={cn("type-section", showEyebrow && "mt-3")}>
          {heading}
        </h2>
        {intro ? <p className="type-body mt-4 max-w-2xl">{intro}</p> : null}
      </Reveal>
      <ul className="mt-10 flex flex-wrap gap-6">
        {insurers.map((insurer, index) => (
          <li key={insurer.id} className="max-w-[160px]">
            <Reveal delay={index * 0.08} y={12}>
              {insurer.logo ? (
                <LogoTile image={insurer.logo} />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-20 w-40 items-center justify-center rounded-2xl border border-black/10 bg-white px-3 text-center"
                >
                  <span className="text-sm font-semibold tracking-wide text-ink-900">{insurer.name}</span>
                </div>
              )}
              <p className="mt-3 text-sm text-black/70">{insurer.caption}</p>
            </Reveal>
          </li>
        ))}
      </ul>
      <p className="type-body mt-6 max-w-2xl">{insurersMicrocopy}</p>
      <p className="type-caption mt-2 max-w-2xl">{insurersHelper}</p>
    </div>
  );
}

export function PartnerRow({
  heading = "Planes empresariales",
  headingId = "planes-heading",
  headingAs = "h3",
  className,
}: {
  heading?: string;
  headingId?: string;
  headingAs?: "h2" | "h3";
  className?: string;
}) {
  const HeadingTag = headingAs;

  return (
    <div className={cn("pt-8", className)}>
      <Reveal>
        <HeadingTag id={headingId} className="type-section">
          {heading}
        </HeadingTag>
        <p className="type-body mt-3 max-w-2xl">{plansIntro}</p>
      </Reveal>
      <ul className="mt-8 flex flex-wrap items-stretch gap-6">
        {corporatePlans.map((plan, index) => (
          <li key={plan.id} className="min-w-[10rem] max-w-[160px]">
            <Reveal delay={index * 0.08} y={12}>
              {plan.variant === "badge" ? (
                <div className="flex h-20 items-center" aria-hidden="true">
                  <span className="inline-flex rounded-full border border-lime-800/30 bg-lime-500/20 px-4 py-2 text-sm font-medium text-ink-900">
                    {plan.name}
                  </span>
                </div>
              ) : plan.logo ? (
                <LogoTile
                  image={plan.logo}
                  alt={plan.id === "sector-petrolero" ? "Logo Sector Petrolero" : ""}
                  fit={plan.id === "sector-petrolero" ? "cover" : "contain"}
                  padded={plan.id !== "sector-petrolero"}
                />
              ) : (
                <div
                  className="flex h-20 w-40 items-center justify-center rounded-2xl border border-dashed border-black/25 bg-mist px-3 text-center"
                  aria-hidden="true"
                >
                  <span className="text-sm font-semibold tracking-wide text-ink-900">{plan.name}</span>
                </div>
              )}
              <p className="mt-3 max-w-[160px] text-sm text-black/70">{plan.note}</p>
            </Reveal>
          </li>
        ))}
      </ul>
      <p className="type-body mt-6 max-w-2xl">{plansFooter}</p>
    </div>
  );
}

export function Insurers() {
  return (
    <section id="seguros" aria-labelledby="insurers-heading" className="band-ink bg-black pb-16 pt-16 text-white md:py-24">
      <div className="section-x">
        <InsurerGrid />
        <PartnerRow />
      </div>
    </section>
  );
}
