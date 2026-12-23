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

Un dato a `null` sale marcado como «Pendiente». Con claves reales de Stripe, la compra queda cerrada mientras falte alguno.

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

Falta por construir: las clases con vídeo protegido, el panel de administración y Turnstile.

## Decisiones de seguridad

- **Firma e idempotencia:** el webhook verifica la firma. Un aviso repetido no duplica la compra ni deshace un reembolso, y si un reembolso llega antes que su compra se pide a Stripe que lo reintente.
- **Contenido:** CSP estricta con un nonce por petición, sin scripts ni estilos externos. Por eso la portada se genera en cada visita.
- **Peticiones:** las rutas que usa el navegador solo aceptan JSON pequeño enviado desde la propia web.
- **Medición sin cookies:** cada carga de página usa un identificador aleatorio que vive en memoria. No se guardan IP ni datos personales en el embudo.
- **Contraseñas y secretos:** Argon2id para las contraseñas. De los tokens de sesión y los códigos solo se guarda el hash.
- **Códigos:** caducan en 10 minutos, admiten 5 intentos y solo valen en el navegador que los pidió. Así nadie puede colar su contraseña haciendo que otro escriba el código.
- **Correos sin compra:** el registro y la recuperación responden igual exista o no la compra, y el correo se envía después de responder.
- **Sesiones:** cookie `HttpOnly`, `Secure` y `SameSite=Lax`, 30 días como máximo. Cambiar la contraseña cierra las demás. `deviceLimit` limita cuántas puede haber abiertas.
- **Límites de intentos:** en el acceso, los códigos y el cambio de contraseña, por correo y por IP. `CLIENT_IP_HEADER` debe ser una cabecera que escriba el proxy, no el visitante.
- **Registro de actividad:** `audit_log` guarda accesos y cambios con IP y navegador durante un año. Hay que citarlo en la política de privacidad.
- **Pendiente en Cloudflare:** límite de peticiones en `/api/checkout` y `/api/events`, y bloqueo de rastreadores. `robots.txt` solo disuade.

## Consultar el embudo

```sql
select type, utm_source, count(*) from funnel_events group by 1, 2 order by 3 desc;
```
