/** Datos que faltan se dejan en `null`: la web los marca como pendientes y no se puede vender. */
export const site = {
  name: "Mario",
  title: "Te enseño todo lo que me ha funcionado. 20\u00a0€, para siempre.",
  description:
    "Mario, estudiante de 4º de Ingeniería del Software, enseña vídeos con IA, webs, edición y lo que ha aplicado de su carrera. Un solo pago de 20 € y todo lo que añada después, incluido.",
  instagramUser: null as string | null,
  contactEmail: null as string | null,
<<<<<<< HEAD
  refundPolicy: "Tienes 14 días para pedir el reembolso, sin preguntas." as string | null,
  /** Sesiones abiertas a la vez por alumno. La siguiente cierra la que lleve más sin usarse. */
  deviceLimit: 2 as number | null,
=======
  refundPolicy:
    ("Tienes 14 días para pedir el reembolso, sin preguntas. " +
      "Lo pierdes al empezar tu primera clase, y te avisamos antes de que la abras.") as string | null,
  deviceLimit: null as number | null,
>>>>>>> origin/main
  /** Vídeo de presentación: rutas dentro de /public */
  introVideo: null as { src: string; poster: string; captions: string } | null,
  metricsImage: null as { src: string; alt: string } | null,
  /** Textos legales revisados por la gestoría o un abogado */
  legalReviewed: false,
  /** La primera clase está grabada y subida */
  firstLessonReady: false,
  /** Funcionan el correo tras el pago, el registro y el acceso */
  accountFlowReady: false,
};

export type Site = typeof site;

/** Precio en céntimos, IVA incluido. Es el único sitio donde se define. */
export const PRICE_CENTS = 2000;
export const PRICE_LABEL = "20\u00a0€";

export function launchBlockers(s: Site = site): string[] {
  const missing: [boolean, string][] = [
    [!s.instagramUser, "Usuario de Instagram"],
    [!s.contactEmail, "Correo de contacto"],
    [!s.refundPolicy, "Política de reembolso"],
    [!s.deviceLimit, "Número de dispositivos por alumno"],
    [!s.introVideo, "Vídeo de presentación"],
    [!s.legalReviewed, "Textos legales revisados"],
    [!s.firstLessonReady, "Primera clase subida"],
    [!s.accountFlowReady, "Correo tras el pago, registro y acceso"],
  ];
  return missing.filter(([isMissing]) => isMissing).map(([, label]) => label);
}
