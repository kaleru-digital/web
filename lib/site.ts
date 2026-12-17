// Configuración central del sitio. Cambia aquí textos de contacto y RRSS.

export const site = {
  name: "KALERU digital",
  shortName: "KALERU",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  description:
    "Estudio tecnológico en España: webs estáticas, webs con login, aplicaciones web y móviles y flujos agénticos que automatizan procesos de empresa.",
  // TODO: sustituir por el email definitivo cuando el dominio esté verificado.
  email: "hola@kaleru.digital",
  location: "España",
  // Cambia el formato de ejemplo y añade href con el número real antes de activar llamadas.
  phone: { display: "+34 6XX XXX XXX", href: "", example: true },
  // Deja `href` vacío mientras la cuenta no exista: se mostrará como "Próximamente".
  social: [
    { name: "Instagram", href: "https://www.instagram.com/kalerutech/", handle: "@kalerutech" },
    { name: "TikTok", href: "https://www.tiktok.com/@kalerutech", handle: "@kalerutech" },
    { name: "LinkedIn", href: "", handle: "" },
  ],
} as const;

export const nav = [
  { label: "Servicios", href: "#servicios" },
  { label: "IA", href: "#ia" },
  { label: "Planes", href: "#planes" },
  { label: "Proceso", href: "#proceso" },
  { label: "Contacto", href: "#contacto" },
] as const;

export const services = [
  {
    id: "web",
    title: "Webs estáticas",
    line: "Creative Web",
    text: "Webs corporativas y landing pages rápidas, con diseño propio, animaciones con propósito y SEO técnico desde el primer día.",
    tags: ["Next.js", "GSAP", "SEO", "Responsive"],
  },
  {
    id: "login",
    title: "Webs con login",
    line: "Creative Web + Software",
    text: "Áreas privadas, portales de clientes, reservas y paneles con autenticación segura y datos propios.",
    tags: ["Auth", "Supabase", "PostgreSQL", "Roles"],
  },
  {
    id: "apps",
    title: "Apps web y móviles",
    line: "Apps & Software",
    text: "MVPs, herramientas internas y aplicaciones multiplataforma que pueden crecer contigo sin rehacerlo todo.",
    tags: ["React", "Expo", "APIs", "Paneles"],
  },
  {
    id: "agents",
    title: "Flujos agénticos",
    line: "AI & Automation",
    text: "Automatizamos procesos reales de tu empresa conectando correo, CRM, calendarios y documentos, con supervisión humana en lo importante.",
    tags: ["n8n", "LLMs", "Webhooks", "Trazabilidad"],
  },
] as const;

export const plans = [
  {
    group: "Web Experience",
    items: [
      { name: "KALERU Web", price: "590 €", from: false, note: "1–5 páginas", text: "Web corporativa responsive, formulario, SEO técnico inicial, analítica básica y animaciones discretas." },
      { name: "KALERU Experience", price: "1.290 €", from: false, note: "Alcance cerrado", text: "Diseño más personalizado, animaciones GSAP, microinteracciones y una experiencia móvil especialmente cuidada.", featured: true },
      { name: "KALERU Immersive", price: "2.500 €", from: true, note: "A medida", text: "Experiencias 3D, storytelling interactivo y transiciones avanzadas." },
    ],
  },
  {
    group: "AI & Automation",
    items: [
      { name: "KALERU Automate", price: "490 €", from: true, note: "Un proceso", text: "Automatización acotada: recibir formularios, clasificar solicitudes y registrarlas en tu CRM." },
      { name: "KALERU Agent", price: "1.200 €", from: true, note: "Con validación humana", text: "Agente con herramientas y fuentes controladas, integraciones, pruebas y trazabilidad." },
    ],
  },
  {
    group: "Apps & Software",
    items: [
      { name: "KALERU Apps", price: "2.500 €", from: true, note: "MVP web", text: "Portal de clientes, panel administrativo o herramienta interna. Apps móviles desde 3.500 €." },
    ],
  },
] as const;

export const steps = [
  { step: "01", title: "Descubrimiento", text: "Una llamada para entender tu negocio y qué te está frenando. Hablamos claro y sin tecnicismos.", out: "Alcance y presupuesto por escrito", time: "1 semana" },
  { step: "02", title: "Prototipo", text: "Antes de escribir código serio, ves el diseño o una demo con datos de prueba. Si algo no encaja, se cambia ahora.", out: "Diseño en Figma o demo navegable", time: "1–2 semanas" },
  { step: "03", title: "Desarrollo", text: "Construimos por partes y te enseñamos avances cada semana en una URL de prueba.", out: "Proyecto publicado y probado", time: "2–6 semanas" },
  { step: "04", title: "Evolución", text: "Lo que hoy es una web mañana puede tener reservas, un portal de clientes o una app. Crecemos contigo.", out: "Mantenimiento y mejoras", time: "Continuo" },
] as const;

export const demos = [
  { title: "Web inmersiva", kind: "Creative Web", text: "Experiencia interactiva para una marca ficticia." },
  { title: "Flujo IA con aprobación", kind: "AI & Automation", text: "n8n + IA que clasifica solicitudes y espera tu visto bueno." },
  { title: "App con login", kind: "Apps & Software", text: "Producto web con autenticación y operaciones reales." },
] as const;
