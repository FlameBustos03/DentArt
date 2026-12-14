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
import { buildRouteGraph } from "@/lib/jsonld";

export default function HomePage() {
  return (
    <main id="main-content">
      <JsonLd data={buildRouteGraph("/")} />
      <Hero />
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
