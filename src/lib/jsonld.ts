// src/lib/jsonld.ts — NEW. Builds the sitewide @graph and per-route graphs from the same data the UI renders,
// so NAP / services can never drift from the visible text. Output is byte-for-byte the content of
// jsonld-final.json / jsonld-routes.json (checked by /workspace/dentart-seo/check_builder.mjs).
import { clinicInfo, locations, socialLinks } from "@/data/mockData";
import { DOCTORS, SEDES, type DoctorKey, type SedeConfig } from "@/data/sedes";
import { ROUTE_META, type RoutePath } from "@/data/seoMeta";
import { absoluteUrl } from "@/lib/siteUrl";
import type { ClinicLocation } from "@/types";

type Json = Record<string, unknown>;
const ref = (key: string) => ({ "@id": absoluteUrl(`/#${key}`) });
const idOf = (key: string) => absoluteUrl(`/#${key}`);

const LOGO = absoluteUrl("/brand/dent-art-lockup.png"); // 1125x422 PNG
const PHONE = clinicInfo.phoneDisplay; // MUST read "+52 782 210 8172" (see spec: change mockData.ts clinicInfo.phoneDisplay)
const EMAIL = clinicInfo.email;

const openingHoursSpecification: Json[] = [
  { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "10:00", closes: "13:00" },
  { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "16:00", closes: "19:00" },
  { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "10:00", closes: "13:00" },
];

const insurers: Json[] = [
  { "@type": "LocationFeatureSpecification", name: "Aseguradoras dentales", value: "Dentegra (incluye odontopediatría), Dentalia" },
  { "@type": "LocationFeatureSpecification", name: "Planes empresariales", value: "Home Depot, Liverpool, Sector Petrolero (según convenio vigente)" },
];

// hasOfferCatalog (not availableService): schema.org defines availableService only for Hospital, MedicalClinic and Physician,
// so it is invalid on Dentist. hasOfferCatalog applies to any Organization and takes Offer -> Service items.
function offerCatalog(sede: SedeConfig, providerId: string): Json {
  return {
    "@type": "OfferCatalog",
    name: `Servicios de ${sede.name}`,
    itemListElement: sede.services.map((group) => ({
      "@type": "OfferCatalog",
      name: group.name,
      itemListElement: group.items.map((item) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: item, serviceType: group.name, provider: { "@id": providerId } },
      })),
    })),
  };
}

function dentistNode(location: ClinicLocation): Json {
  const sede = SEDES[location.id];
  const id = idOf(location.id);
  return {
    "@type": "Dentist",
    "@id": id,
    name: sede.name,
    url: absoluteUrl(`/sedes/${sede.slug}`),
    parentOrganization: { "@id": idOf("organization") },
    medicalSpecialty: "https://schema.org/Dentistry",
    slogan: clinicInfo.slogan,
    image: LOGO,
    address: {
      "@type": "PostalAddress",
      streetAddress: location.addressLines[0], // must equal the visible first address line (footer, sede card, /contacto)
      addressLocality: location.city,
      addressRegion: location.region,
      addressCountry: "MX",
      // postalCode: add ONLY when Julián confirms it (unknown today)
    },
    areaServed: { "@type": "City", name: location.city },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.mapQuery)}`,
    // geo: add ONLY with verified coordinates (>=5 decimals)
    telephone: PHONE,
    email: EMAIL,
    openingHoursSpecification,
    amenityFeature: insurers,
    hasOfferCatalog: offerCatalog(sede, id),
    employee: sede.doctors.map((d) => ref(d)),
  };
}

function personNode(key: DoctorKey): Json {
  const d = DOCTORS[key];
  const works = (Object.values(SEDES) as SedeConfig[]).filter((s) => s.doctors.includes(key)).map((s) => ref(s.slug === "poza-rica" ? "poza-rica" : s.slug));
  const node: Json = {
    "@type": "Person",
    "@id": idOf(key),
    name: d.name,
    honorificPrefix: d.honorificPrefix,
    jobTitle: d.jobTitle,
  };
  if (d.photo) node.image = absoluteUrl(d.photo);
  node.url = absoluteUrl("/nosotros");
  if (d.knowsAbout) node.knowsAbout = d.knowsAbout;
  node.worksFor = works.length === 1 ? works[0] : works;
  node.memberOf = ref("organization");
  return node;
}

export function buildSitewideGraph(): Json {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": idOf("organization"),
        name: clinicInfo.name,
        alternateName: `${clinicInfo.name} — ${clinicInfo.slogan}`,
        url: absoluteUrl("/"),
        logo: { "@type": "ImageObject", "@id": idOf("logo"), url: LOGO, contentUrl: LOGO, width: 1125, height: 422, caption: `${clinicInfo.name} — ${clinicInfo.slogan}` },
        image: LOGO,
        slogan: clinicInfo.slogan,
        email: EMAIL,
        telephone: PHONE,
        contactPoint: [{ "@type": "ContactPoint", telephone: PHONE, email: EMAIL, contactType: "customer service", availableLanguage: "es", areaServed: "MX" }],
        sameAs: socialLinks.map((l) => l.href),
        department: locations.map((l) => ref(l.id)),
        employee: (Object.keys(DOCTORS) as DoctorKey[]).map((k) => ref(k)),
        // NO hasOfferCatalog here: a brand-level union would imply Villahermosa offers Poza Rica-only services.
      },
      {
        "@type": "WebSite",
        "@id": idOf("website"),
        url: absoluteUrl("/"),
        name: clinicInfo.name,
        inLanguage: "es-MX",
        description: "Odontología estética y general en Poza Rica, Veracruz, y Villahermosa, Tabasco.",
        publisher: ref("organization"),
      },
      ...locations.map(dentistNode),
      ...(Object.keys(DOCTORS) as DoctorKey[]).map(personNode),
    ],
  };
}

const SERVICE_ANCHORS: Array<[string, string]> = [["estetica", "Estética dental"], ["general", "Odontología general"], ["protesis", "Prótesis y ortodoncia"], ["laser", "Láser"]];

export function buildRouteGraph(path: RoutePath): Json {
  const m = ROUTE_META[path];
  const url = absoluteUrl(path);
  const page: Json = {
    "@type": m.kind,
    "@id": `${url}#webpage`,
    url,
    name: m.title, // same string as metadata.title
    description: m.description,
    inLanguage: "es-MX",
    isPartOf: ref("website"),
    about: ref("organization"),
  };
  const nodes: Json[] = [page];
  if (path !== "/") page.breadcrumb = { "@id": `${url}#breadcrumb` };
  if (path === "/contacto") page.mainEntity = ref("organization");
  if (path === "/sedes/poza-rica") { page.about = ref("poza-rica"); page.mainEntity = ref("poza-rica"); }
  if (path === "/sedes/villahermosa") { page.about = ref("villahermosa"); page.mainEntity = ref("villahermosa"); }
  if (path === "/seguros") page.mentions = ["Dentegra", "Dentalia", "Home Depot", "Liverpool", "Sector Petrolero"].map((name) => ({ "@type": "Organization", name }));
  if (path === "/servicios") {
    // group level only: sede-exclusive services must never appear sitewide without a sede qualifier
    page.mainEntity = {
      "@type": "ItemList",
      "@id": `${url}#servicios-lista`,
      name: "Servicios de Dent Art",
      itemListElement: SERVICE_ANCHORS.map(([anchor, name], i) => ({ "@type": "ListItem", position: i + 1, name, url: `${url}#${anchor}` })),
    };
  }
  if (path !== "/") {
    nodes.push({
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: m.crumb, item: url },
      ],
    });
  }
  return { "@context": "https://schema.org", "@graph": nodes };
}
