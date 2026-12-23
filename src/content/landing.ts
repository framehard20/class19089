/** Vídeos de ejemplo, en el orden en que se ven. `cost` es lo pagado a la IA que lo generó. */
export const examples: { name: string; cost: string; video: { src: string; poster: string } | null }[] = [
  { name: "Lamborghini Urus", cost: "4,10\u00a0$", video: null },
  { name: "El río y la gorra", cost: "3,80\u00a0$", video: null },
  { name: "El abrigo reflectante", cost: "4,30\u00a0$", video: null },
];

/** Materias de la formación. `image` es el nombre del fichero en public/3d. */
export const topics = [
  {
    image: "animados",
    title: "Vídeos animados con IA",
    text: "Como los tres de arriba, contigo de protagonista. De la idea al vídeo montado.",
    status: "La primera",
  },
  { image: "codigo", title: "Vídeos hechos con código", text: "Animaciones que se programan, no se graban.", status: "En camino" },
  { image: "edicion", title: "Editar con IA", text: "De lo que grabas a un vídeo listo para subir.", status: "En camino" },
  { image: "webs", title: "Crear webs", text: "Desde cero hasta tenerla en internet.", status: "En camino" },
  { image: "metricas", title: "Medir tu web", text: "Tu propio panel para ver de dónde viene cada visita.", status: "En camino" },
  {
    image: "carrera",
    title: "Lo útil de mi carrera",
    text: "Lo que he aprendido en Ingeniería del Software y he aplicado de verdad.",
    status: "En camino",
  },
];
