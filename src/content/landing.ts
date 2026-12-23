export const sections = [
  {
    title: "Skits animados con IA",
    text: "Un vídeo de 20 a 30 segundos contigo de protagonista, por unos 4\u00a0$.",
    available: true,
  },
  {
    title: "Webs que convierten",
    text: "Qué cambios me han traído más clics.",
    available: false,
  },
  {
    title: "Analítica de webs",
    text: "De dónde viene cada visita y qué acaba en venta.",
    available: false,
  },
  {
    title: "Ventas, redes y viralidad",
    text: "Cómo he llegado a casi 10.000 seguidores.",
    available: false,
  },
];

/** Costes de la Clase 1, en dólares pagados a fal.ai */
export const costs = [
  { name: "Mi primer vídeo, sin método", usd: 40, label: "≈\u00a040\u00a0$" },
  { name: "Los tres de abajo, de media", usd: 4.2, label: "≈\u00a04,20\u00a0$" },
];

export const examples: { name: string; cost: string; video: { src: string; poster: string } | null }[] = [
  { name: "Abrigo que brilla", cost: "≈\u00a04,30\u00a0$", video: null },
  { name: "Lamborghini Urus", cost: "≈\u00a04,10\u00a0$", video: null },
  { name: "Reto del millón, versión buena", cost: "≈\u00a04,20\u00a0$", video: null },
];

export const steps = [
  "Pagas en Stripe con tu propio correo.",
  "Creas tu cuenta con ese mismo correo y un código de 6 dígitos.",
  "Entras a todas las clases.",
];
