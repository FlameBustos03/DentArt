// src/lib/whatsapp.ts — NEW. Single builder for every WhatsApp CTA (hero, footer, hours, FAB, chip, service cards, sede pages, forms).
// Replaces the ad-hoc strings in mockData.ts:942-948 and Hero.tsx:28-31.
import { buildWhatsAppUrl } from "@/lib/utils";

export type WaIntent = "agendar" | "urgencia" | "info";

export function buildWaMessage(opts: { intent: WaIntent; sedeCity: string; service?: string }): string {
  const { intent, sedeCity, service } = opts;
  if (intent === "urgencia") return `Hola Dent Art, necesito atención de urgencia en la sede de ${sedeCity}.`;
  if (intent === "info") return `Hola Dent Art, quiero información de la sede de ${sedeCity}${service ? ` sobre ${service}` : ""}.`;
  return service
    ? `Hola Dent Art, quiero agendar una cita en la sede de ${sedeCity}. Me interesa: ${service}.`
    : `Hola Dent Art, quiero agendar una cita en la sede de ${sedeCity}. Quiero una valoración.`;
}

export const waHref = (phoneDigits: string, opts: Parameters<typeof buildWaMessage>[0]) =>
  buildWhatsAppUrl(phoneDigits, buildWaMessage(opts));
