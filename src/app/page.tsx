import { JsonLd } from "@/components/JsonLd";
import { About } from "@/components/About";
import { BookingForm } from "@/components/BookingForm";
import { FAQ } from "@/components/FAQ";
import { Hero } from "@/components/Hero";
import { Hours } from "@/components/Hours";
import { Insurers } from "@/components/Insurers";
import { Locations } from "@/components/Locations";
import { ServicesCatalog } from "@/components/ServicesCatalog";
import { Team } from "@/components/Team";
import { TrustStrip } from "@/components/TrustStrip";
import { buildRouteGraph } from "@/lib/jsonld";

export default function HomePage() {
  return (
    <main id="main-content">
      <JsonLd data={buildRouteGraph("/")} />
      <Hero />
      <TrustStrip />
      <About />
      <ServicesCatalog />
      <Team />
      <Insurers />
      <Locations />
      <Hours />
      <FAQ />
      <BookingForm />
    </main>
  );
}
