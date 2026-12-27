import { dataController } from "@/content/site";

/** Información del RGPD sobre la lista de correos del lanzamiento. */
export function LaunchPrivacy() {
  const controller = dataController();
  if (!controller) return null;
  return (
    <>
      <h2>Si dejas tu correo para el aviso del lanzamiento</h2>
      <p>
        <strong>Quién lo guarda:</strong> {controller.name}, responsable de YILTEC. Puedes escribirme a {controller.email}.
      </p>
      <p>
        <strong>Para qué:</strong> solo para avisarte por correo de que se ha abierto la venta. Lo guardo porque tú me das
        permiso, y puedes retirarlo cuando quieras.
      </p>
      <p>
        <strong>Qué guardo:</strong> tu correo, la fecha y el texto que aceptaste.
      </p>
      <p>
        <strong>Cuánto tiempo:</strong> lo borro como mucho 30 días después de avisarte. Si no llego a abrir la venta, al
        cumplirse un año.
      </p>
      <p>
        <strong>Dónde:</strong> en Cloudflare, que aloja esta web, en servidores de la Unión Europea. El día del aviso lo usa
        también Resend, la empresa de Estados Unidos que envía los correos de esta web. No se lo doy ni se lo vendo a nadie
        más.
      </p>
      <p>
        <strong>Tus derechos:</strong> puedes pedirme ver, corregir, borrar o llevarte tus datos, o que limite su uso. Si
        crees que no lo hago bien, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).
      </p>
    </>
  );
}
