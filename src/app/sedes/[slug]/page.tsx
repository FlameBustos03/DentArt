import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { SedeMap } from "@/components/Locations";
import { PageHero } from "@/components/PageHero";
import { PageSection } from "@/components/PageSection";
import { clinicHoursLabel, clinicInfo, getLocationById } from "@/data/mockData";
import { DOCTORS, PENDING_MARKERS, SEDES } from "@/data/sedes";
import { ROUTE_META, type RoutePath } from "@/data/seoMeta";
import { buildRouteGraph } from "@/lib/jsonld";
import { routeMetadata } from "@/lib/routeMetadata";
import { buildWaMessage } from "@/lib/whatsapp";
import { buildWhatsAppUrl } from "@/lib/utils";
import type { LocationId } from "@/types";

export const dynamicParams = false;

export function generateStaticParams() {
  return (Object.keys(SEDES) as LocationId[]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const path = `/sedes/${slug}` as RoutePath;
  if (!ROUTE_META[path]) {
    return {};
  }
  return routeMetadata(path);
}

export default async function SedePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sede = SEDES[slug as LocationId];
  if (!sede) {
    notFound();
  }
  const location = getLocationById(sede.slug);
  const path = `/sedes/${sede.slug}` as RoutePath;
  const wa = buildWhatsAppUrl(
    clinicInfo.whatsappNumber,
    buildWaMessage({ intent: "agendar", sedeCity: location.city }),
  );

  return (
    <main id="main-content">
      <JsonLd data={buildRouteGraph(path)} />
      <PageHero
        eyebrow="Sede"
        title={`Dentista en ${location.city}, ${location.region}`}
        lead={sede.name}
      />
      <PageSection id="servicios" labelledBy="sede-servicios-heading" band="a">
        <h2 id="sede-servicios-heading" className="text-balance font-serif text-3xl text-ink-900 sm:text-5xl">
          Servicios en {location.city}
        </h2>
        {sede.slug === "villahermosa" ? (
          <p className="mt-4 max-w-2xl text-pretty text-black/70">{PENDING_MARKERS.villahermosaServices}</p>
        ) : null}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {sede.services.map((group) => (
            <article key={group.id} className="rounded-2xl border border-black/10 bg-white p-6">
              <h3 className="text-balance font-serif text-2xl text-ink-900">{group.name}</h3>
              <ul className="mt-4 space-y-2">
                {group.items.map((item) => (
                  <li key={item} className="text-pretty text-black/70">
                    {item}
                  </li>
                ))}
              </ul>
              {group.id === "imagen" ? (
                <p className="mt-4 text-pretty text-sm text-ink-800">{PENDING_MARKERS.imagingNote}</p>
              ) : null}
            </article>
          ))}
        </div>
      </PageSection>
      <PageSection id="llegar" labelledBy="sede-llegar-heading" band="b">
        <h2 id="sede-llegar-heading" className="text-balance font-serif text-3xl text-ink-900 sm:text-5xl">
          Cómo llegar y horario
        </h2>
        <p className="mt-4 text-pretty text-ink-900">{sede.name}</p>
        {location.addressLines.map((line) => (
          <p key={line} className="text-pretty text-black/70">
            {line}
          </p>
        ))}
        <p className="mt-2 text-sm text-ink-800">{PENDING_MARKERS.postalCode}</p>
        <p className="mt-3 text-pretty text-ink-900">{clinicHoursLabel}</p>
        <p className="mt-2">
          <a className="text-link inline-flex min-h-11 items-center" href={`tel:${clinicInfo.phoneTel}`}>
            {clinicInfo.phoneDisplay}
          </a>
        </p>
        <SedeMap location={location} />
        <p className="mt-6">
          <a className="inline-flex min-h-11 items-center font-medium text-lime-800" href={wa}>
            Agendar por WhatsApp
          </a>
        </p>
      </PageSection>
      <PageSection id="equipo" labelledBy="sede-equipo-heading" band="a">
        <h2 id="sede-equipo-heading" className="text-balance font-serif text-3xl text-ink-900 sm:text-5xl">
          Quién te atiende
        </h2>
        <ul className="mt-6 space-y-4">
          {sede.doctors.map((key) => {
            const doctor = DOCTORS[key];
            return (
              <li key={key} className="text-pretty text-ink-900">
                {doctor.honorificPrefix} {doctor.name} · {doctor.jobTitle}
                {doctor.approval === "pendiente" ? (
                  <span className="mt-1 block text-sm text-ink-800">{PENDING_MARKERS.arletteApproval}</span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </PageSection>
    </main>
  );
}
