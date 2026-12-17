import { demos } from "@/lib/site";
import SectionHead from "./SectionHead";
import PerspectiveShowcase from "./PerspectiveShowcase";

export default function Projects() {
  return (
    <section className="section" id="proyectos" aria-labelledby="proyectos-title">
      <div className="container">
        <SectionHead
          label="Laboratorio"
          titleId="proyectos-title"
          title={
            <>
              Lo que estamos <em className="serif">construyendo</em>.
            </>
          }
          lead="Proyectos de demostración con marcas y datos ficticios (y lo decimos claramente) para que veas cómo trabajamos antes de decidir."
        />

        <PerspectiveShowcase items={demos} />
      </div>
    </section>
  );
}
