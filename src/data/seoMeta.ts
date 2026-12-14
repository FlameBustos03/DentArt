// src/data/seoMeta.ts — NEW. One source for <title>/<meta description> AND the JSON-LD page nodes (they must match).
// "copy" rows are verbatim from copy-final-es-mx.md; "proposed" rows are not in the copy yet (need Copywriter/Julián OK).
export type PageKind = "WebPage" | "AboutPage" | "CollectionPage" | "ContactPage";
export interface RouteMeta { title: string; description: string; kind: PageKind; crumb: string; source: "copy" | "proposed" | "pr" }

export const ROUTE_META = {
  "/": { title: "Dent Art | Dentista en Poza Rica y Villahermosa", description: "Odontología estética y general en Poza Rica, Veracruz, y Villahermosa, Tabasco. Más de 16 años de trayectoria. Agenda tu cita o escríbenos por WhatsApp.", kind: "WebPage", crumb: "Inicio", source: "copy" },
  "/nosotros": { title: "Nosotros | Dent Art — Atrévete a Sonreír", description: "Conoce a Dent Art: más de 16 años de odontología en Poza Rica y Villahermosa, quién te atiende y cómo llegar.", kind: "AboutPage", crumb: "Nosotros", source: "copy" },
  "/servicios": { title: "Servicios dentales | Dent Art", description: "Estética dental, odontología general, prótesis, ortodoncia y láser en Dent Art. Sedes en Poza Rica y Villahermosa.", kind: "CollectionPage", crumb: "Servicios", source: "copy" },
  "/pacientes": { title: "Tu primera cita dental: qué traer y qué esperar | Dent Art", description: "Prepara tu primera cita en Dent Art: qué traer, horarios y preguntas frecuentes. Poza Rica y Villahermosa.", kind: "WebPage", crumb: "Pacientes", source: "proposed" },
  "/seguros": { title: "Seguros dentales Dentegra y Dentalia | Dent Art", description: "Dentegra (incluye odontopediatría), Dentalia y planes empresariales (Home Depot, Liverpool, Sector Petrolero). Coberturas según plan vigente.", kind: "WebPage", crumb: "Seguros", source: "proposed" },
  "/contacto": { title: "Contacto y ubicación en Poza Rica y Villahermosa | Dent Art", description: "Cipres #204, Col. Chapultepec (Poza Rica) y Ermitaño 9, mz 22, Valle del Jaguar (Villahermosa). Lun–Vie 10–13 y 16–19, Sáb 10–13.", kind: "ContactPage", crumb: "Contacto", source: "proposed" },
  "/aviso-de-privacidad": { title: "Aviso de Privacidad | Dent Art", description: "Aviso de privacidad integral de Dent Art: datos que recabamos, finalidades, derechos ARCO y cómo revocar el consentimiento.", kind: "WebPage", crumb: "Aviso de Privacidad", source: "pr" },
  "/sedes/poza-rica": { title: "Dentista en Poza Rica: láser y rayos X digital | Dent Art", description: "Dent Art Poza Rica: estética dental, odontología general, prótesis, brackets, blanqueamiento con láser y rayos X digital. Cipres #204, Col. Chapultepec.", kind: "WebPage", crumb: "Dent Art Poza Rica", source: "proposed" },
  "/sedes/villahermosa": { title: "Dentista en Villahermosa, Tabasco | Dent Art", description: "Dent Art Villahermosa: diseño de sonrisa y láser terapéutico con la Dra. Claudia Solís. Ermitaño 9, mz 22, Valle del Jaguar.", kind: "WebPage", crumb: "Dent Art Villahermosa", source: "proposed" },
} as const satisfies Record<string, RouteMeta>;

export type RoutePath = keyof typeof ROUTE_META;
export const ROUTE_PATHS = Object.keys(ROUTE_META) as RoutePath[];
