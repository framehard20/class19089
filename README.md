# Plataforma de clases de Mario

Página de venta y zona privada de alumnos. Next.js, TypeScript, PostgreSQL y Stripe.

## Ponerla en marcha

```bash
npm install
cp .env.example .env.local   # rellena los valores
npm run db:migrate           # necesita DATABASE_URL en el entorno
npm run dev
```

Para probar pagos: usa una clave `sk_test_…` y reenvía los avisos con
`stripe listen --forward-to localhost:3000/api/stripe/webhook`.

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas de compra, reembolso, cuentas, sesiones y embudo |
| `npm run typecheck` / `npm run lint` | Tipos y estilo de código |
| `npm run check:launch` | Lista lo que falta antes de vender |

## Dónde se cambia cada cosa

- Precio, contacto, vídeo y políticas: `src/content/site.ts`
- Textos de las secciones y costes: `src/content/landing.ts`
- Textos legales: `src/content/legal.ts`

Un dato a `null` no sale en la web: `npm run check:launch` dice cuáles faltan. Mientras falte alguno, la compra con
claves reales queda cerrada y los buscadores no indexan la web.

## Cómo funciona la compra

1. `POST /api/checkout` abre Stripe Checkout.
2. Stripe avisa a `/api/stripe/webhook`. Ahí, y solo ahí, se guarda la compra, ligada al correo del pago.
3. `/gracias` informa, pero no concede acceso.

Avisos que hay que activar en Stripe: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
`charge.refunded`, `charge.dispute.created` y `charge.dispute.closed`.

## Cómo entra un alumno

1. Tras guardar la compra, el webhook envía un correo con el enlace a `/registro`. Si el envío falla, Stripe repite el aviso y se vuelve a intentar.
2. El alumno elige contraseña y recibe un código de 6 dígitos. Al escribirlo en `/verificar` se crea la cuenta.
3. `/clases` exige una sesión y una compra en estado `paid` con ese mismo correo. Un reembolso o una disputa cierran el acceso al momento.

Toda página o acción con contenido de pago tiene que llamar a `requireStudent()` (`src/lib/session.ts`).

Toda clase, y cualquier vídeo, texto o descarga suya, tiene que llamar a `requireLesson(slug)`. Durante los 14 días de
reembolso, la primera vez lleva a `/clases/empezar`: el alumno acepta que pierde el reembolso, recibe un correo que lo
confirma y entonces se abre la clase. La fecha y el texto aceptado quedan en la compra. Para saber quién conserva el
reembolso:

```sql
select email, created_at, refund_waived_at from purchases
where status = 'paid' and refund_waived_at is null and created_at > now() - interval '15 days';
```

`/desistir` es el botón de desistimiento obligatorio (art. 106 bis de la ley de consumidores). Funciona sin cuenta, envía
el acuse con fecha y hora y avisa a `contactEmail`. No devuelve el dinero solo: hay que hacerlo en Stripe en 14 días, y
al hacerlo se cierra el acceso. Las devoluciones pendientes:

```sql
select w.created_at, w.name, w.email, p.stripe_payment_intent_id, w.acknowledged_at
from withdrawals w join purchases p on p.id = w.purchase_id
where w.outcome = 'accepted' and w.cancelled_at is null and p.status = 'paid' order by 1;
```

Los correos salen por Resend (`RESEND_API_KEY` y `EMAIL_FROM`). En desarrollo, sin esos valores, aparecen en la consola.

Si alguien pagó con un correo equivocado, se corrige en la compra (en minúsculas) y ya puede registrarse:

```sql
update purchases set email = 'correcto@ejemplo.com' where email = 'equivocado@ejemplo.com';
```

Falta por construir: las clases con vídeo protegido, subirlas desde el panel y Turnstile.

## Aviso del lanzamiento

Con la venta cerrada, la portada pide el correo a quien quiera el aviso. Solo aparece si `site.ts` tiene `ownerName` y
`contactEmail`, porque la política de privacidad debe decir quién guarda los datos. Se guardan en la base de datos D1
`yiltec-avisos` de Cloudflare (Unión Europea; la tabla está en `cloudflare/launch-list.sql`) y se borran solos 29 días
después de avisar.

El aviso (`launchEmail` en `src/content/emails.ts`) sale solo, por orden de llegada y una vez a cada persona, cuando se
cumplen las dos condiciones: la venta está abierta y `LAUNCH_NOTICES_PER_DAY` (`wrangler.jsonc`) no es 0. Resend gratis
manda 100 correos al día y 3.000 al mes, y de ahí salen también los códigos de registro, así que con ese plan el tope es
40. Con Resend Pro se puede subir hasta el tamaño de la lista: van 100 por hora, de 8 a 19 h UTC.

Debajo del formulario hay un contador público (`GET /api/avisos`) con el número real de correos guardados. Con menos de 25
no enseña ninguna cifra. Nunca devuelve correos.

Mientras la venta esté cerrada, el correo se pide solo en la tarjeta del precio, y los botones de arriba llevan ahí. Al
abrirla vuelven solos los botones de compra.

Para saber qué vídeo trae correos, cada enlace lleva su nombre: `yiltec.es/?v=urus`. Se cuenta la visita y si acabó
apuntándose, sin unirlo al correo. Se ve en `/panel`, que solo existe para la cuenta de `OWNER_USER_ID`
(`wrangler.jsonc`): sin sesión pide entrar y a cualquier otra cuenta le responde 404. Si se borra esa cuenta, hay que
poner el identificador de la nueva.

## Panel de administrador

`/panel` enseña la gente que trae cada enlace, los alumnos y compras, y los últimos movimientos de la cuenta. Hacen falta
dos cosas: ser la cuenta de `OWNER_USER_ID` y un código de Authy (o de cualquier aplicación de códigos TOTP), que se pide
cada 4 horas en cada sesión. Toda página o acción del panel tiene que llamar a `requireAdmin()` (`src/lib/session.ts`).

La primera visita obliga a configurar Authy y da 8 códigos de recuperación de un solo uso. Recuperar la contraseña por
correo no quita el doble factor. Cada cambio avisa por correo al dueño.

`TWO_FACTOR_KEY` (32 bytes en base64) cifra la clave de Authy y se guarda como secreto del Worker. Si se pierde o se
cambia, hay que configurar Authy otra vez con los pasos de abajo.

**Sin móvil y sin códigos de recuperación**, en el editor SQL de Neon, y después abre `/panel` enseguida para configurarlo:

```sql
begin;
delete from recovery_codes where user_id = 'OWNER_USER_ID';
delete from two_factor where user_id = 'OWNER_USER_ID';
delete from sessions where user_id = 'OWNER_USER_ID';
commit;
```

La cuenta del dueño no necesita compra. Se crea insertando la fila en `users` con una contraseña aleatoria que nadie
conoce, y el dueño pone la suya desde `/recuperar`.

## Publicarla (Cloudflare)

`npm run preview` compila la web y la abre en local con el mismo motor que usa Cloudflare.

| Pieza | Dónde | Coste |
| --- | --- | --- |
| Portada, textos legales, imágenes | Archivos estáticos de Workers | Gratis, sin límite de visitas |
| Compra, acceso y aviso de Stripe | Worker `yiltec` | Gratis hasta 10 ms de CPU por petición. Cifrar una contraseña gasta unos 150 ms: **antes de vender hay que activar Workers Paid (5 $ al mes)** |
| Vídeos | Partidos en archivos estáticos; el Worker los sirve por trozos en `/video/*.mp4` | Gratis |
| Base de datos | Neon (PostgreSQL), a través de Hyperdrive | Gratis |

Cada cambio en `main` se publica solo (Workers Builds): compila con `npm run build:cloudflare` y publica con
`npx wrangler deploy`. **Las migraciones van aparte y antes de unir el cambio:**
`npm run db:migrate` con `DATABASE_URL`.

La conexión de Hyperdrive usa la dirección **directa** de Neon (sin `-pooler`) y tiene la caché desactivada. Con caché,
una sesión cerrada o una compra devuelta seguirían valiendo un rato.

- **`SITE_URL`** hace falta al compilar y también en el Worker, con el mismo valor. `CLIENT_IP_HEADER` es `cf-connecting-ip`.
- **Claves:** las de Stripe se guardan con `wrangler secret put`, nunca en el repositorio.
- **Claves de prueba de Stripe:** solo con `ALLOW_TEST_PAYMENTS=true`, en un Worker aparte con su propia base de datos.
  La web pública las rechaza, porque cualquiera podría «comprar» con una tarjeta de prueba.

## Decisiones de seguridad

- **Firma e idempotencia:** el webhook verifica la firma. Un aviso repetido no duplica la compra ni deshace un reembolso, y si un reembolso llega antes que su compra se pide a Stripe que lo reintente.
- **Contenido:** CSP estricta, sin scripts ni estilos externos. La portada y los textos legales son estáticos y permiten sus scripts por hash (`scripts/cloudflare-assets.mts`); el resto lleva un nonce por petición. Con `next start` las estáticas salen sin CSP: en producción hay que publicar con `build:cloudflare`.
- **Peticiones:** las rutas que usa el navegador solo aceptan JSON pequeño enviado desde la propia web.
- **Medición sin cookies:** cada carga de página usa un identificador aleatorio que vive en memoria. No se guardan IP ni datos personales en el embudo.
- **Contraseñas y secretos:** scrypt para las contraseñas. De los tokens de sesión y los códigos solo se guarda el hash.
- **Códigos:** caducan en 10 minutos, admiten 5 intentos y solo valen en el navegador que los pidió. Así nadie puede colar su contraseña haciendo que otro escriba el código.
- **Correos sin compra:** el registro y la recuperación responden igual exista o no la compra, y el correo se envía después de responder.
- **Sesiones:** cookie `HttpOnly`, `Secure` y `SameSite=Lax`, 30 días como máximo. Cambiar la contraseña cierra las demás. `deviceLimit` limita cuántas puede haber abiertas.
- **Límites de intentos:** en el acceso, los códigos y el cambio de contraseña, por correo y por IP. `CLIENT_IP_HEADER` debe ser una cabecera que escriba el proxy, no el visitante.
- **Panel:** doble factor obligatorio. La clave va cifrada con AES-256-GCM, cada código vale una vez y hay 5 intentos cada 15 minutos.
- **Registro de actividad:** `audit_log` guarda accesos y cambios con IP y navegador durante un año. Hay que citarlo en la política de privacidad.
- **Pendiente en Cloudflare:** límite de peticiones en `/api/checkout` y `/api/events`, y bloqueo de rastreadores. `robots.txt` solo disuade.

## Consultar el embudo

```sql
select type, utm_source, count(*) from funnel_events group by 1, 2 order by 3 desc;
```
