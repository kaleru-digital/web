"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

type Item = { title: string; kind: string; text: string };

function layoutSlides(slides: HTMLElement[], selected: number, count: number, animate: boolean) {
  const compact = window.matchMedia("(max-width: 700px)").matches;
  const spread = compact ? 84 : 72;
  slides.forEach((slide, i) => {
    let distance = i - selected;
    if (distance > count / 2) distance -= count;
    if (distance < -count / 2) distance += count;
    const values = {
      xPercent: distance * spread - 50,
      rotationY: distance * -32,
      scale: distance === 0 ? 1 : compact ? 0.82 : 0.84,
      autoAlpha: distance === 0 ? 1 : compact ? 0.56 : 0.7,
      zIndex: distance === 0 ? 3 : 1,
    };
    if (animate) gsap.to(slide, { ...values, duration: 0.72, ease: "power3.out", overwrite: true });
    else gsap.set(slide, values);
  });
}

function Arrow({ direction }: { direction: "previous" | "next" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      {direction === "previous" ? <path d="M19 12H5m0 0 7 7m-7-7 7-7" /> : <path d="M5 12h14m0 0-7-7m7 7-7 7" />}
    </svg>
  );
}

function ProjectPreview({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="preview preview--web" aria-hidden="true">
        <div className="preview__browser"><i /><i /><i /><span>norte.studio</span></div>
        <div className="preview__web-content">
          <span className="preview__eyebrow">ARQUITECTURA · PAISAJE</span>
          <strong>Espacios para<br /><em>vivir distinto.</em></strong>
          <span className="preview__link">Explorar estudio</span>
          <div className="preview__landscape"><i /><i /><i /></div>
        </div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="preview preview--flow" aria-hidden="true">
        <div className="preview__flow-head"><span>WORKFLOW / 04</span><span className="preview__live"><i /> SIMULACIÓN</span></div>
        <div className="preview__flow-row"><span className="preview__node preview__node--mail">@</span><span className="preview__connector" /><span className="preview__node preview__node--ai">AI</span></div>
        <div className="preview__flow-row preview__flow-row--lower"><span className="preview__node preview__node--review">OK</span><span className="preview__connector" /><span className="preview__node preview__node--crm">CRM</span></div>
        <span className="preview__flow-caption">Cada acción, bajo control.</span>
      </div>
    );
  }

  return (
    <div className="preview preview--app" aria-hidden="true">
      <div className="preview__sidebar"><b>K.</b><i /><i /><i /><i /></div>
      <div className="preview__dashboard">
        <div className="preview__dashboard-head"><span>Tu espacio</span><i /></div>
        <div className="preview__welcome">Buenos días, Alex</div>
        <div className="preview__stat-row"><i /><i /><i /></div>
        <div className="preview__chart"><div><i /><i /><i /><i /><i /><i /><i /><i /></div><span>Actividad reciente</span></div>
      </div>
    </div>
  );
}

export default function PerspectiveShowcase({ items }: { items: readonly Item[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const enhanced = useRef(false);
  const selectRef = useRef<(index: number) => void>(() => undefined);

  const { contextSafe } = useGSAP(() => {
    const element = root.current;
    if (!element) return;
    const slides = Array.from(element.querySelectorAll<HTMLElement>(".showcase__slide"));
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      enhanced.current = true;
      element.classList.add("showcase--ready");
      layoutSlides(slides, activeRef.current, items.length, false);
      const onResize = () => layoutSlides(slides, activeRef.current, items.length, false);
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("resize", onResize);
        enhanced.current = false;
        element.classList.remove("showcase--ready");
      };
    });
    return () => media.revert();
  }, { scope: root });

  selectRef.current = contextSafe((next: number) => {
    const index = (next + items.length) % items.length;
    activeRef.current = index;
    setActive(index);
    if (enhanced.current) {
      const slides = Array.from(root.current?.querySelectorAll<HTMLElement>(".showcase__slide") ?? []);
      layoutSlides(slides, index, items.length, true);
    }
  });

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectRef.current(active - 1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectRef.current(active + 1);
    }
  }

  return (
    <div className="showcase" ref={root} onKeyDown={onKeyDown}>
      <div className="showcase__stage" role="region" aria-roledescription="carrusel" aria-label="Proyectos de demostración" tabIndex={0}>
        {items.map((item, index) => (
          <article className={`showcase__slide${active === index ? " is-active" : ""}`} key={item.title} role="group" aria-roledescription="diapositiva" aria-label={`${index + 1} de ${items.length}`}>
            <ProjectPreview index={index} />
            <div className="showcase__body">
              <div className="showcase__meta"><span>{item.kind}</span><span className="showcase__status">Demo conceptual</span></div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <button type="button" className="showcase__card" onClick={() => selectRef.current(index)} aria-pressed={active === index}>
                {active === index ? "Demo seleccionada" : "Centrar esta demo"}
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="showcase__controls" aria-label="Controles del carrusel">
        <button type="button" className="showcase__arrow" onClick={() => selectRef.current(active - 1)} aria-label="Proyecto anterior"><Arrow direction="previous" /></button>
        <div className="showcase__pagination" aria-label="Seleccionar proyecto">
          {items.map((item, index) => (
            <button key={item.title} type="button" className={`showcase__dot${active === index ? " is-active" : ""}`} onClick={() => selectRef.current(index)} aria-label={`Ir al proyecto ${index + 1}: ${item.title}`} aria-current={active === index ? "true" : undefined} />
          ))}
        </div>
        <span className="showcase__count" aria-live="polite"><b>{String(active + 1).padStart(2, "0")}</b> / {String(items.length).padStart(2, "0")}</span>
        <button type="button" className="showcase__arrow" onClick={() => selectRef.current(active + 1)} aria-label="Proyecto siguiente"><Arrow direction="next" /></button>
      </div>
      <p className="showcase__hint">Usa las flechas del teclado para explorar</p>
    </div>
  );
}
