# Plataforma de clases de Mario

Página de venta y, más adelante, área privada de alumnos. Next.js, TypeScript, PostgreSQL y Stripe.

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
| `npm test` | Pruebas de compra, reembolso, disputas y embudo |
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

Falta por construir: el correo tras el pago, el registro con código y el área de alumnos.

## Publicarla (Cloudflare)

`npm run preview` compila la web y la abre en local con el mismo motor que usa Cloudflare.

| Pieza | Dónde | Coste |
| --- | --- | --- |
| Portada, textos legales, imágenes | Archivos estáticos de Workers | Gratis, sin límite de visitas |
| Compra, acceso y aviso de Stripe | Worker `yiltec` | Gratis hasta 10 ms de CPU por petición. Cifrar una contraseña gasta unos 150 ms: **antes de vender hay que activar Workers Paid (5 $ al mes)** |
| Vídeos de más de 25 MB | R2, bucket `yiltec-videos`, servidos en `/video/*.mp4` | Gratis hasta 10 GB |
| Base de datos | Neon (PostgreSQL), a través de Hyperdrive | Gratis |

Primera vez:

1. Crea el bucket y sube cada vídeo: `wrangler r2 object put yiltec-videos/presentacion.mp4 --file public/video/presentacion.mp4 --remote`.
2. Crea la conexión con la dirección **directa** de Neon (sin `-pooler`) y pon su `id` en `wrangler.jsonc`:
   `wrangler hyperdrive create yiltec --connection-string="…" --caching-disabled`. La caché tiene que estar desactivada:
   si no, una sesión cerrada o una compra devuelta seguirían valiendo un rato.

Cada publicación: `npm run db:migrate` (con `DATABASE_URL`), `npm run build:cloudflare` y `npx wrangler deploy`.

- **`SITE_URL`** hace falta al compilar y también en el Worker, con el mismo valor. `CLIENT_IP_HEADER` es `cf-connecting-ip`.
- **Claves:** las de Stripe se guardan con `wrangler secret put`, nunca en el repositorio.
- **Claves de prueba de Stripe:** solo con `ALLOW_TEST_PAYMENTS=true`, en un Worker aparte con su propia base de datos.
  La web pública las rechaza, porque cualquiera podría «comprar» con una tarjeta de prueba.

## Decisiones de seguridad

- **Firma e idempotencia:** el webhook verifica la firma. Un aviso repetido no duplica la compra ni deshace un reembolso, y si un reembolso llega antes que su compra se pide a Stripe que lo reintente.
- **Contenido:** CSP estricta, sin scripts ni estilos externos. La portada y los textos legales son estáticos y permiten sus scripts por hash (`scripts/cloudflare-assets.mts`); el resto lleva un nonce por petición. Con `next start` las estáticas salen sin CSP: en producción hay que publicar con `build:cloudflare`.
- **Peticiones:** las rutas que usa el navegador solo aceptan JSON pequeño enviado desde la propia web.
- **Medición sin cookies:** cada carga de página usa un identificador aleatorio que vive en memoria. No se guardan IP ni datos personales en el embudo.
- **Pendiente en Cloudflare:** límite de peticiones en `/api/checkout` y `/api/events`, y bloqueo de rastreadores. `robots.txt` solo disuade.

## Consultar el embudo

```sql
select type, utm_source, count(*) from funnel_events group by 1, 2 order by 3 desc;
```
