/** Vídeos de ejemplo, en el orden en que se ven. `cost` es lo pagado a la IA que lo generó. */
export const examples: { name: string; cost: string; video: { src: string; poster: string } }[] = [
  { name: "Lamborghini Urus", cost: "4,10\u00a0$", video: { src: "/reels/urus.mp4", poster: "/reels/urus.webp" } },
  { name: "El río y la gorra", cost: "3,80\u00a0$", video: { src: "/reels/rio-gorra.mp4", poster: "/reels/rio-gorra.webp" } },
  { name: "El abrigo reflectante", cost: "4,30\u00a0$", video: { src: "/reels/abrigo.mp4", poster: "/reels/abrigo.webp" } },
];

/** Retención de un vídeo en Instagram: [segundo, % que sigue viéndolo], leída de la captura del 23-12-2026. */
export const retention = {
  seconds: 19,
  mark: { second: 17, percent: 51 },
  points: [
    [0, 100], [1, 96], [2, 85.3], [3, 78.9], [4, 72.2], [5, 66.3], [6, 62.9], [7, 60.7], [8, 59], [9, 57.8],
    [10, 56.9], [11, 56.1], [12, 55.6], [13, 54.8], [14, 53.6], [15, 52.7], [16, 51.7], [17, 51], [18, 49.8], [19, 46.4],
  ],
};

/** Materias de la formación. `image` es el nombre del fichero en public/3d. */
export const topics: { image: string; title: string; text: string; status: string; key?: boolean }[] = [
  {
    image: "animados",
    title: "Vídeos animados con IA",
    text: "Como los tres de arriba, contigo de protagonista. De la idea al vídeo montado.",
    status: "La primera",
  },
  { image: "codigo", title: "Vídeos hechos con código", text: "Animaciones que se programan, no se graban.", status: "En camino" },
  { image: "edicion", title: "Editar con IA", text: "De lo que grabas a un vídeo listo para subir.", status: "En camino" },
  { image: "webs", title: "Crear webs", text: "Desde cero hasta tenerla en internet.", status: "En camino" },
  {
    image: "metricas",
    title: "Medir tu web",
    text: "Tu propio panel para ver de dónde viene cada visita. En un negocio no puede faltar: si no mides, no sabes qué te trae ventas.",
    status: "En camino",
    key: true,
  },
  {
    image: "carrera",
    title: "Lo útil de mi carrera",
    text: "Lo que he aprendido en Ingeniería del Software y he aplicado de verdad.",
    status: "En camino",
  },
];

/** Por qué merece la pena, justo antes del precio. */
export const reasons: { title: string; text: string }[] = [
  {
    title: "Vídeos con IA sin intermediarios",
    text: "Muchas plataformas usan la IA de otros y te cobran bastante más por cada vídeo. Yo te enseño a ir directo a la IA que lo hace.",
  },
  {
    title: "En vídeo, no en un PDF",
    text: "Hay quien te vende un PDF y ahí te quedas. Aquí me ves hacerlo, paso a paso y explicado para que lo entienda cualquiera.",
  },
  {
    title: "Todo, y para siempre",
    text: "No son solo vídeos. También te enseño en qué se fija la gente al comprar y todo lo que voy descubriendo con la IA. Lo que añada ya lo tienes pagado.",
  },
];
