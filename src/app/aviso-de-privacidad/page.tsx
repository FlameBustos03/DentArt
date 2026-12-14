import { JsonLd } from "@/components/JsonLd";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { buildRouteGraph } from "@/lib/jsonld";
import { routeMetadata } from "@/lib/routeMetadata";

export const metadata = routeMetadata("/aviso-de-privacidad");

export default function AvisoDePrivacidadPage() {
  return (
    <main id="main-content" className="bg-white">
      <JsonLd data={buildRouteGraph("/aviso-de-privacidad")} />
      <article className="section-x py-16 md:py-20">
        <PrivacyNotice level={1} />
      </article>
    </main>
  );
}
