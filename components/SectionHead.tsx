import type { ReactNode } from "react";

type Props = {
  label: string;
  title: ReactNode;
  titleId: string;
  lead?: ReactNode;
  /** false en secciones que anima su propio componente (p. ej. con pin) */
  reveal?: boolean;
};

/** Cabecera editorial: etiqueta a la izquierda, titular y entradilla a la derecha. */
export default function SectionHead({ label, title, titleId, lead, reveal = true }: Props) {
  const r = reveal ? { "data-reveal": "" } : {};
  return (
    <header className="head">
      <p className="head__label" {...r}>
        {label}
      </p>
      <div className="head__main">
        <h2 className="head__title" id={titleId} {...r}>
          {title}
        </h2>
        {lead && (
          <p className="head__lead" {...r}>
            {lead}
          </p>
        )}
      </div>
    </header>
  );
}
