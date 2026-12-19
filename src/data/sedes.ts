// src/data/sedes.ts — NEW. Per-location services and clinicians (the ONLY place that decides who offers what).
// Names come from /workspace/dentart-kickoff/copy-final-es-mx.md (copy wins over mockData.ts).
// Location split comes from Julián's criteria (relayed by Co-CEO, 13 dic 2026):
//   - Poza Rica = sede principal. Only Poza Rica: blanqueamiento con láser, rayos X digital (+ nota de radiografía),
//     láser como apoyo en anestesia.
//   - Villahermosa offers far fewer services; it must never list the three items above.
import type { LocationId } from "@/types";

export type DoctorKey = "claudia" | "arlette";
export interface SedeServiceGroup {
  id: "estetica" | "general" | "protesis" | "imagen" | "laser";
  name: string;
  items: string[];
}
export interface SedeConfig {
  slug: LocationId;                // route: /sedes/<slug>
  name: string;                    // legal-visible name used in JSON-LD, H1/H2, footer and sede cards
  doctors: DoctorKey[];
  services: SedeServiceGroup[];
  /** Hero WhatsApp label. Only these two strings are allowed. */
  whatsappCta: "Escribir por WhatsApp" | "Emergencia por WhatsApp";
  /** Page-only text (NOT schema): shown only on this sede's page. */
  imagingNote?: string;
}

export const SEDES: Record<LocationId, SedeConfig> = {
  "poza-rica": {
    slug: "poza-rica",
    name: "Dent Art Poza Rica",
    doctors: ["claudia", "arlette"],
    whatsappCta: "Escribir por WhatsApp",
    services: [
      { id: "estetica", name: "Estética dental", items: ["Diseño de sonrisa", "Carillas", "Blanqueamiento", "Blanqueamiento con láser"] },
      { id: "general", name: "Odontología general", items: ["Limpieza dental", "Resinas", "Amalgamas", "Incrustaciones"] },
      { id: "protesis", name: "Prótesis y ortodoncia", items: ["Brackets", "Ortopedia maxilar", "Prótesis totales, parciales y flexibles", "Puentes fijos y removibles"] },
      { id: "imagen", name: "Diagnóstico por imagen", items: ["Rayos X digital (individual y panorámico)"] },
      { id: "laser", name: "Láser", items: ["Láser como apoyo en anestesia"] },
    ],
    // Suggested text from copy v2 (benchmark-citas.md, "radiografía": fuente lista). Publish only after Julián approves.
    imagingNote: "Tomamos radiografías solo cuando están clínicamente justificadas, con criterios de protección radiológica.",
  },
  villahermosa: {
    slug: "villahermosa",
    name: "Dent Art Villahermosa",
    doctors: ["claudia"],
    whatsappCta: "Escribir por WhatsApp",
    // STRICT floor = only what sources tie to Villahermosa/Dra. Claudia (copy §3-D + mockData:63 láser terapéutico; copy §4 bio: diseño de sonrisa).
    // Julián must send the full list ("far fewer services"); add items here and the page + JSON-LD update together.
    services: [
      { id: "estetica", name: "Estética dental", items: ["Diseño de sonrisa"] },
      { id: "laser", name: "Láser", items: ["Láser terapéutico"] },
    ],
  },
};

export const DOCTORS: Record<DoctorKey, { name: string; honorificPrefix: string; jobTitle: string; photo?: string; knowsAbout?: string[]; approval?: "pendiente" }> = {
  claudia: { name: "Claudia Solís", honorificPrefix: "Dra.", jobTitle: "Estética dental y diseño de sonrisa", photo: "/team/dra-claudia-solis.webp", knowsAbout: ["Estética dental", "Diseño de sonrisa"] },
  arlette: { name: "Arlette Aquino", honorificPrefix: "Dra.", jobTitle: "Odontología general", approval: "pendiente" },
};

export function sedeBookingChoices(locationId: LocationId): { id: string; name: string; group: string }[] {
  return SEDES[locationId].services.flatMap((group) =>
    group.items.map((item) => ({ id: `${locationId}:${item}`, name: item, group: group.name })),
  );
}

/** Visible until Julián confirms them. Not written into JSON-LD. */
export const PENDING_MARKERS = {
  villahermosaServices: "Lista de servicios de Villahermosa: pendiente de confirmar",
  postalCode: "Código postal: pendiente de confirmar",
  arletteApproval: "Aparición de la Dra. Arlette Aquino: pendiente de confirmar",
  imagingNote: "Nota de radiografía: pendiente de confirmar",
} as const;
