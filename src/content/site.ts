/** Datos que faltan se dejan en `null`: la web no los enseña y no se puede vender. */
export const site = {
  name: "YILTEC",
  title: "Te enseño todo lo que me ha funcionado. 20\u00a0€, para siempre.",
  description:
    "Mario, estudiante de 4º de Ingeniería del Software que lleva 2 años importando de China y vendiendo por redes sociales, enseña vídeos con IA, webs, edición y todo lo que va descubriendo con la IA. Un solo pago de 20 € y todo lo que añada después, incluido.",
  instagramUser: null as string | null,
  contactEmail: "hola@yiltec.es" as string | null,
  /** Nombre y apellidos de quien responde de los datos personales. Sale en la política de privacidad */
  ownerName: "Mario Sánchez" as string | null,
  refundPolicy:
    ("Tienes 14 días para pedir el reembolso, sin preguntas. " +
      "Lo pierdes al empezar tu primera clase, y te avisamos antes de que la abras.") as string | null,
  /** Sesiones abiertas a la vez por alumno. La siguiente cierra la que lleve más sin usarse. */
  deviceLimit: 2 as number | null,
  /** Vídeo de presentación: rutas dentro de /public. `captions` sobra si los subtítulos ya van en la imagen */
  introVideo: {
    src: "/video/presentacion.mp4",
    av1: "/video/presentacion-av1.mp4",
    poster: "/video/presentacion.webp",
  } as { src: string; av1?: string; poster: string; captions?: string } | null,
  /** Textos legales revisados por la gestoría o un abogado */
  legalReviewed: false,
  /** La primera clase está grabada y subida */
  firstLessonReady: false,
  /** Funcionan el correo tras el pago, el registro y el acceso */
  accountFlowReady: false,
};

export type Site = typeof site;

/** Quién guarda los datos y cómo escribirle. Sin esto no se pueden pedir correos. */
export const dataController = (s: Site = site) =>
  s.ownerName && s.contactEmail ? { name: s.ownerName, email: s.contactEmail } : null;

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
