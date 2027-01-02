import { Reveal } from "@/components/ui/Reveal";

export function About() {
  return (
    <section id="nosotros" aria-labelledby="about-heading" className="bg-white py-16 text-ink-900 md:py-24">
      <div className="section-x">
        <ul className="mb-9 grid gap-3 border-b border-black/10 pb-7 md:grid-cols-3 md:gap-6" aria-label="Confianza">
          <li className="flex items-center gap-2 text-[15px] font-semibold">Más de 16 años</li>
          <li className="flex items-center gap-2 text-[15px] font-semibold">Poza Rica y Villahermosa</li>
          <li className="flex items-center gap-2 text-[15px] font-semibold">Dentegra y Dentalia</li>
        </ul>
        <Reveal>
          <p className="type-eyebrow">Nuestra historia</p>
          <h2 id="about-heading" className="type-section mt-3">
            Nacimos en Poza Rica. Seguimos cerca.
          </h2>
        </Reveal>
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <Reveal delay={0.08} className="type-body space-y-4">
            <p>
              Dent Art nació en Poza Rica. Más de 16 años acompañando sonrisas con estética,
              prevención y tratamientos personalizados.
            </p>
            <p>
              Trabajamos con equipo de vanguardia: dos unidades dentales, rayos X individual y
              panorámico, y láser terapéutico, para ver con claridad antes de tratar.
            </p>
          </Reveal>
          <Reveal delay={0.16} className="type-body space-y-4">
            <p>
              Hace un año abrimos sede en Villahermosa para estar más cerca de quienes ya confiaban
              en nosotros. En ambas clínicas el trato es el mismo: explicación honesta, plan a tu
              medida y atención cercana.
            </p>
            <p className="font-serif text-lg text-ink-900">
              La confianza se construye consulta a consulta.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
